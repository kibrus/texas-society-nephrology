import "server-only";
import type Stripe from "stripe";
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { stripe } from "@/lib/stripe/server";
import { annualSymposium } from "@/lib/site";
import { guestLabel } from "@/lib/symposium";
import { RECEIPT_LOGO_PNG } from "@/lib/receipt-logo";
import type { Registration } from "@/lib/symposium-registrations";

// TSN's own invoice and receipt PDFs. Stripe's versions print the account's
// street address and phone number and cannot hide them, so every document
// members or staff get is made here, from Stripe's payment data.

type Line = { description: string; detail?: string; quantity: number; amountCents: number };
type Payment = { method: string; receiptNumber: string | null };
type Doc = {
  kind: "Invoice" | "Receipt" | "Registration confirmation";
  numbers: [string, string][]; // label/value rows under the title
  billTo: { name: string; email: string };
  date: Date;
  lines: Line[];
  totalCents: number;
  payment: Payment | null;
  note?: string;
  test: boolean;
};

const usd = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const longDate = (d: Date) =>
  d.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "America/Chicago" });
const shortDate = (unix: number) =>
  new Date(unix * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "America/Chicago",
  });

export function invoicePaidAt(invoice: Stripe.Invoice): Date {
  return new Date((invoice.status_transitions?.paid_at ?? invoice.created) * 1000);
}

function paymentOf(charge: Stripe.Charge | null | undefined): Payment | null {
  if (!charge) return null;
  const card = charge.payment_method_details?.card;
  const brand = card?.brand ? card.brand[0].toUpperCase() + card.brand.slice(1) : "Card";
  return {
    method: card?.last4 ? `${brand} ending in ${card.last4}` : brand,
    receiptNumber: charge.receipt_number,
  };
}

// How an invoice was paid. Only decorates the document, so a lookup failure
// leaves that section out rather than failing the receipt.
async function invoicePayment(invoice: Stripe.Invoice): Promise<Payment | null> {
  try {
    const payments = await stripe.invoicePayments.list({
      invoice: invoice.id,
      status: "paid",
      limit: 1,
      expand: ["data.payment.payment_intent.latest_charge"],
    });
    const intent = payments.data[0]?.payment.payment_intent as Stripe.PaymentIntent | undefined;
    return paymentOf(intent?.latest_charge as Stripe.Charge | null | undefined);
  } catch (e) {
    console.error(`[receipts] payment details unavailable for ${invoice.id}:`, (e as Error).message);
    return null;
  }
}

async function invoiceDoc(invoice: Stripe.Invoice, kind: "Invoice" | "Receipt"): Promise<Buffer> {
  const paidAt = invoicePaidAt(invoice);
  const payment = await invoicePayment(invoice);
  const numbers: [string, string][] = [["Invoice number", invoice.number ?? invoice.id ?? ""]];
  if (kind === "Receipt" && payment?.receiptNumber) numbers.push(["Receipt number", payment.receiptNumber]);
  if (kind === "Invoice") numbers.push(["Date of issue", longDate(new Date(invoice.created * 1000))]);
  numbers.push(["Date paid", longDate(paidAt)]);

  return render({
    kind,
    numbers,
    billTo: { name: invoice.customer_name ?? "", email: invoice.customer_email ?? "" },
    date: paidAt,
    // Membership first, then anything else paid on the same invoice.
    lines: [...invoice.lines.data].sort((a, b) => Number(isDues(b)) - Number(isDues(a))).map((l) => {
      const dues = isDues(l);
      return {
        // Stripe's API wording is "1 × Full Membership (at $75.00 / year)".
        description: (l.description ?? "TSN payment").replace(/^\d+ × /, "").replace(/ \(at [^)]*\)$/, ""),
        // Only dues cover a period; a ticket on the same invoice does not.
        detail: dues && l.period ? `${shortDate(l.period.start)} - ${shortDate(l.period.end)}` : undefined,
        quantity: l.quantity ?? 1,
        amountCents: l.amount,
      };
    }),
    totalCents: invoice.amount_paid,
    payment,
    test: !invoice.livemode,
  });
}

const isDues = (l: Stripe.InvoiceLineItem) => l.parent?.type === "subscription_item_details";

export const invoicePdf = (invoice: Stripe.Invoice) => invoiceDoc(invoice, "Invoice");
export const invoiceReceiptPdf = (invoice: Stripe.Invoice) => invoiceDoc(invoice, "Receipt");

// Receipt for a symposium-only ticket, or a confirmation for a free one.
export async function registrationReceiptPdf(reg: Registration): Promise<Buffer> {
  const free = reg.ticket_cents === 0;
  let payment: Payment | null = null;
  if (reg.stripe_payment_intent_id) {
    try {
      const intent = await stripe.paymentIntents.retrieve(reg.stripe_payment_intent_id, {
        expand: ["latest_charge"],
      });
      payment = paymentOf(intent.latest_charge as Stripe.Charge | null);
    } catch (e) {
      console.error(`[receipts] payment details unavailable for ${reg.id}:`, (e as Error).message);
    }
  }
  const date = new Date(reg.paid_at ?? reg.created_at);
  const number = reg.id.slice(0, 8).toUpperCase();
  return render({
    kind: free ? "Registration confirmation" : "Receipt",
    numbers: [
      free ? ["Confirmation number", number] : ["Receipt number", payment?.receiptNumber ?? number],
      [free ? "Date registered" : "Date paid", longDate(date)],
    ],
    billTo: { name: `${reg.first_name} ${reg.last_name}`, email: reg.email },
    date,
    lines: [
      {
        description: `TSN ${annualSymposium.title} ticket${
          reg.registration_type !== "standard"
            ? " (complimentary)"
            : reg.membership_choice === "member"
              ? " (member rate)"
              : ""
        }`,
        detail: [annualSymposium.dateLabel, guestLabel(reg.registration_type, reg.guest_of)]
          .filter(Boolean)
          .join(", "),
        quantity: 1,
        amountCents: reg.ticket_cents,
      },
    ],
    totalCents: reg.ticket_cents,
    payment: payment && { ...payment, receiptNumber: payment.receiptNumber ?? number },
    test: !reg.livemode,
  });
}

// The built-in PDF fonts cover Western European letters. Anything else loses its
// accent, or becomes "?" when there is no plain equivalent.
const PLAIN: Record<string, string> = { Đ: "D", đ: "d", Ł: "L", ł: "l", Ħ: "H", ħ: "h", ı: "i" };
function printable(text: string, font: PDFFont): string {
  const ok = new Set(font.getCharacterSet());
  return Array.from(text.normalize("NFC"))
    .map((c) => {
      if (ok.has(c.codePointAt(0) as number)) return c;
      const plain = (PLAIN[c] ?? c).normalize("NFD").replace(/[̀-ͯ]/g, "");
      return plain && Array.from(plain).every((p) => ok.has(p.codePointAt(0) as number)) ? plain : "?";
    })
    .join("");
}

// One US Letter page, laid out like a Stripe receipt with TSN's branding and no
// postal address.
async function render(doc: Doc): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const page = pdf.addPage([612, 792]);
  const L = 44;
  const R = 568;
  const navy = rgb(0, 0.16, 0.33);
  const ink = rgb(0.1, 0.12, 0.16);
  const grey = rgb(0.4, 0.45, 0.52);
  const hair = rgb(0.88, 0.9, 0.93);
  const paid = doc.totalCents > 0;

  type Opt = { size?: number; font?: PDFFont; color?: ReturnType<typeof rgb>; max?: number };
  const fit = (text: string, o: Opt) => {
    const font = o.font ?? regular;
    const value = printable(text, font);
    let size = o.size ?? 10;
    while (o.max && size > 6 && font.widthOfTextAtSize(value, size) > o.max) size -= 0.5;
    return { font, value, size, width: font.widthOfTextAtSize(value, size) };
  };
  const left = (text: string, x: number, y: number, o: Opt = {}) => {
    const t = fit(text, o);
    page.drawText(t.value, { x, y, size: t.size, font: t.font, color: o.color ?? ink });
    return t.width;
  };
  const right = (text: string, x: number, y: number, o: Opt = {}) => {
    const t = fit(text, o);
    page.drawText(t.value, { x: x - t.width, y, size: t.size, font: t.font, color: o.color ?? ink });
  };
  const rule = (y: number, color = hair, thickness = 0.75, from = L) =>
    page.drawLine({ start: { x: from, y }, end: { x: R, y }, thickness, color });
  const pill = (text: string, x: number, y: number, fill: ReturnType<typeof rgb>, color: ReturnType<typeof rgb>) => {
    const w = bold.widthOfTextAtSize(text, 8) + 14;
    page.drawRectangle({ x, y: y - 4, width: w, height: 16, color: fill });
    page.drawText(text, { x: x + 7, y, size: 8, font: bold, color });
    return w + 6;
  };

  // Header: brand bar, title, status, logo.
  page.drawRectangle({ x: 0, y: 786, width: 612, height: 6, color: navy });
  let x = L + left(doc.kind, L, 736, { size: 22, font: bold, color: navy }) + 12;
  if (paid) x += pill("PAID", x, 739, rgb(0.86, 0.95, 0.89), rgb(0.05, 0.42, 0.22));
  if (doc.test) pill("TEST - NOT A REAL PAYMENT", x, 739, rgb(1, 0.93, 0.75), rgb(0.55, 0.33, 0));
  const logo = await pdf.embedPng(Buffer.from(RECEIPT_LOGO_PNG, "base64"));
  const logoHeight = 46;
  const logoWidth = (logo.width / logo.height) * logoHeight;
  page.drawImage(logo, { x: R - logoWidth, y: 716, width: logoWidth, height: logoHeight });

  let y = 704;
  for (const [label, value] of doc.numbers) {
    left(label, L, y, { font: bold });
    left(value, L + 118, y, { max: 250 });
    y -= 15;
  }

  // From / Bill to. No postal address by design.
  y -= 20;
  const mid = 306;
  left("Texas Society of Nephrology", L, y, { font: bold });
  left(doc.kind === "Registration confirmation" ? "Registered to" : "Bill to", mid, y, { font: bold });
  y -= 16;
  left("www.txsocietyofnephrology.org", L, y, { color: grey });
  left(doc.billTo.name, mid, y, { max: R - mid });
  y -= 14;
  left("contact@txsocietyofnephrology.org", L, y, { color: grey });
  left(doc.billTo.email, mid, y, { max: R - mid, color: grey });

  y -= 44;
  left(
    paid ? `${usd(doc.totalCents)} paid on ${longDate(doc.date)}` : `Registered on ${longDate(doc.date)}`,
    L,
    y,
    { size: 15, font: bold, color: navy },
  );

  // Line items.
  const cQty = 420;
  const cUnit = 494;
  y -= 38;
  left("Description", L, y, { size: 8.5, color: grey });
  right("Qty", cQty, y, { size: 8.5, color: grey });
  right("Unit price", cUnit, y, { size: 8.5, color: grey });
  right("Amount", R, y, { size: 8.5, color: grey });
  y -= 9;
  rule(y, navy, 1);
  for (const line of doc.lines) {
    y -= 20;
    left(line.description, L, y, { max: 330 });
    right(String(line.quantity), cQty, y);
    right(paid ? usd(line.amountCents / line.quantity) : "Free", cUnit, y);
    right(paid ? usd(line.amountCents) : "Free", R, y);
    if (line.detail) {
      y -= 14;
      left(line.detail, L, y, { size: 9, color: grey, max: 330 });
    }
    y -= 12;
    rule(y);
  }

  // Totals.
  const tx = 340;
  const totals: [string, string, boolean][] = paid
    ? [
        ["Subtotal", usd(doc.totalCents), false],
        ["Total", usd(doc.totalCents), false],
        ["Amount paid", usd(doc.totalCents), true],
      ]
    : [["Total", "Free", true]];
  if (doc.kind === "Invoice") totals.push(["Amount due", usd(0), false]);
  for (const [label, value, strong] of totals) {
    y -= 18;
    left(label, tx, y, { font: strong ? bold : regular });
    right(value, R, y, { font: strong ? bold : regular });
    y -= 7;
    rule(y, hair, 0.75, tx);
  }

  if (doc.payment) {
    y -= 44;
    left("Payment history", L, y, { size: 13, font: bold, color: navy });
    y -= 28;
    left("Payment method", L, y, { size: 8.5, color: grey });
    left("Date", 250, y, { size: 8.5, color: grey });
    right("Amount paid", 460, y, { size: 8.5, color: grey });
    if (doc.payment.receiptNumber) right("Receipt number", R, y, { size: 8.5, color: grey });
    y -= 9;
    rule(y, navy, 1);
    y -= 20;
    left(doc.payment.method, L, y);
    left(longDate(doc.date), 250, y);
    right(usd(doc.totalCents), 460, y);
    if (doc.payment.receiptNumber) right(doc.payment.receiptNumber, R, y);
  }

  rule(64);
  left("Questions? Email contact@txsocietyofnephrology.org", L, 46, { size: 8.5, color: grey });
  right("Page 1 of 1", R, 46, { size: 8.5, color: grey });

  pdf.setTitle(`TSN ${doc.kind}`);
  pdf.setAuthor("Texas Society of Nephrology");
  return Buffer.from(await pdf.save());
}
