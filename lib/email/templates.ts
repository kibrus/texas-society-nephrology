import "server-only";
import { publicEnv } from "@/lib/env/public";
import { TIER_LABELS, TIER_OPTIONS, PROFESSION_LABELS } from "@/lib/membership";
import { annualSymposium } from "@/lib/site";

// Plain, inline-styled transactional emails. Kept intentionally simple (no
// external template engine) — these render reliably across mail clients.
// [PROD] Legal/footer copy is placeholder and should be finalized before launch.

const SITE = publicEnv.NEXT_PUBLIC_SITE_URL;

export type Email = { subject: string; html: string; text: string };

function formatUsd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function formatDate(date: string | null): string {
  if (!date) return "—";
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Shared shell: a heading, body paragraphs/blocks, an optional button.
function layout(opts: {
  heading: string;
  bodyHtml: string;
  button?: { label: string; url: string };
  footer?: string;
}): string {
  const button = opts.button
    ? `<p style="margin:24px 0;">
         <a href="${opts.button.url}" style="background:#1A56A0;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:6px;display:inline-block;">${escapeHtml(
           opts.button.label,
         )}</a>
       </p>`
    : "";
  return `<!doctype html>
<html>
  <body style="margin:0;background:#F0F6FC;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#0D1F3C;">
    <div style="max-width:520px;margin:0 auto;padding:24px 10px;">
      <div style="font-size:13px;letter-spacing:0.08em;color:#5A6B7B;text-transform:uppercase;margin-bottom:8px;">Texas Society of Nephrology</div>
      <div style="background:#ffffff;border-radius:12px;padding:24px 16px;">
        <h1 style="font-size:19px;margin:0 0 12px;color:#0D1F3C;">${escapeHtml(opts.heading)}</h1>
        ${opts.bodyHtml}
        ${button}
      </div>
      <p style="font-size:12px;color:#8a9797;margin-top:20px;">
        ${escapeHtml(opts.footer ?? "You received this email because you have a TSN membership account.")}
      </p>
    </div>
  </body>
</html>`;
}

// Label/value table used by the detail emails.
function rowsHtml(rows: [string, string][]): string {
  return `<table style="width:100%;font-size:14px;border-collapse:collapse;margin:16px 0;">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#5b6b6b;vertical-align:top;">${escapeHtml(k)}</td><td style="padding:6px 0;text-align:right;font-weight:600;">${escapeHtml(v)}</td></tr>`,
    )
    .join("")}</table>`;
}

// Splits a combined dues + symposium ticket payment into separate rows.
function paymentRows(amountCents: number, ticketCents: number): [string, string][] {
  if (ticketCents <= 0) return [["Amount paid", formatUsd(amountCents)]];
  return [
    ["Membership dues", formatUsd(amountCents - ticketCents)],
    ["2027 Symposium ticket", formatUsd(ticketCents)],
    ["Total paid", formatUsd(amountCents)],
  ];
}

// Sent on invoice.paid — first activation and every yearly renewal.
export function receiptEmail(args: {
  firstName: string;
  tier: string;
  amountCents: number; // everything paid on the invoice
  ticketCents: number; // the part that was a symposium ticket (usually 0)
  periodEnd: string | null;
}): Email {
  const tierLabel = TIER_LABELS[args.tier] ?? args.tier;
  const rows: [string, string][] = [
    ["Tier", tierLabel],
    ...paymentRows(args.amountCents, args.ticketCents),
    ["Active through", formatDate(args.periodEnd)],
  ];
  const subject = "Your TSN membership is active — payment receipt";

  const bodyHtml = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Hi ${escapeHtml(args.firstName)},</p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Thank you for your payment. Your TSN membership is active.</p>
    ${rowsHtml(rows)}`;

  const html = layout({
    heading: "Payment received",
    bodyHtml,
    // Not a Stripe link: those expire. Billing history opens a fresh one.
    button: { label: "View invoices and receipts", url: `${SITE}/member/invoices` },
  });

  const text = [
    `Hi ${args.firstName},`,
    "",
    "Thank you for your payment. Your TSN membership is active.",
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    `Invoices and receipts: ${SITE}/member/invoices`,
  ].join("\n");

  return { subject, html, text };
}

// Internal admin alert — sent to staff when a NEW member activates (first paid
// invoice only, not renewals). Contains the applicant's registration details so
// the board can follow up. No payment-card data is ever included.
export function adminNewMemberEmail(args: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  profession: string;
  tier: string;
  amountCents: number;
  ticketCents: number;
  activeUntil: string | null;
}): Email {
  const fullName = `${args.firstName} ${args.lastName}`.trim();
  const tierLabel = TIER_LABELS[args.tier] ?? args.tier;
  const professionLabel = PROFESSION_LABELS[args.profession] ?? args.profession;
  const rows: [string, string][] = [
    ["Name", fullName],
    ["Email", args.email],
    ["Phone", args.phone || "—"],
    ["Profession", professionLabel],
    ["Membership tier", tierLabel],
    ...paymentRows(args.amountCents, args.ticketCents),
    ["Active through", formatDate(args.activeUntil)],
  ];
  const subject = `New TSN member: ${fullName}`;
  const bodyHtml = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">A new member has completed payment and been activated. Their receipt is attached. Their registration details:</p>
    ${rowsHtml(rows)}`;
  const html = layout({ heading: "New member activated", bodyHtml });
  const text = [
    "A new member has completed payment and been activated. Their receipt is attached.",
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
  ].join("\n");
  return { subject, html, text };
}

// Sent on invoice.payment_failed — dues charge (usually a renewal) didn't go through.
export function paymentFailedEmail(args: { firstName: string }): Email {
  // Our own renew page, not Stripe's hosted invoice (which shows a postal address).
  const renewUrl = `${SITE}/member/renew`;
  const subject = "Action needed: your TSN dues payment failed";
  const bodyHtml = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Hi ${escapeHtml(args.firstName)},</p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">We weren't able to process your TSN membership dues. We'll retry automatically, but you can sign in and renew with a different card now to avoid any interruption to your membership.</p>`;
  const html = layout({
    heading: "We couldn't process your payment",
    bodyHtml,
    button: { label: "Renew with a different card", url: renewUrl },
  });
  const text = [
    `Hi ${args.firstName},`,
    "",
    "We weren't able to process your TSN membership dues. We'll retry automatically, but you can sign in and renew with a different card now to avoid any interruption.",
    "",
    `Renew: ${renewUrl}`,
  ].join("\n");
  return { subject, html, text };
}

// Sent by the daily cron ahead of a member's renewal date. Copy differs by
// whether auto-renewal is on (courtesy heads-up) or off (renew to keep access).
export function renewalReminderEmail(args: {
  firstName: string;
  renewsOn: string | null;
  autoRenew: boolean;
}): Email {
  const date = formatDate(args.renewsOn);
  if (args.autoRenew) {
    const subject = "Your TSN membership renews soon";
    const bodyHtml = `
      <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Hi ${escapeHtml(args.firstName)},</p>
      <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">This is a courtesy reminder that your TSN membership will renew automatically on <strong>${date}</strong>. No action is needed. If your card has changed, you can <a href="${SITE}/member/card" style="color:#002855;font-weight:600;">update your card</a> from your account before then.</p>`;
    const html = layout({
      heading: "Membership renewing soon",
      bodyHtml,
      button: { label: "Manage membership", url: `${SITE}/member` },
    });
    const text = [
      `Hi ${args.firstName},`,
      "",
      `Your TSN membership will renew automatically on ${date}. No action is needed. If your card has changed, update it before then.`,
      "",
      `Update card: ${SITE}/member/card`,
      `Account: ${SITE}/member`,
    ].join("\n");
    return { subject, html, text };
  }

  const subject = "Your TSN membership expires soon — renew to keep access";
  const bodyHtml = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Hi ${escapeHtml(args.firstName)},</p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Your TSN membership expires on <strong>${date}</strong>. Automatic renewal is off, so renew now to keep uninterrupted access to member benefits.</p>`;
  const html = layout({
    heading: "Renew your membership",
    bodyHtml,
    button: { label: "Renew membership", url: `${SITE}/member/renew` },
  });
  const text = [
    `Hi ${args.firstName},`,
    "",
    `Your TSN membership expires on ${date}. Automatic renewal is off, so renew now to keep uninterrupted access.`,
    "",
    `Renew: ${SITE}/member/renew`,
  ].join("\n");
  return { subject, html, text };
}

// Sent weekly by the daily cron to someone who signed up but never paid.
export function unpaidDuesReminderEmail(args: { firstName: string; tier: string }): Email {
  const tierLabel = TIER_LABELS[args.tier] ?? args.tier;
  const price = TIER_OPTIONS.find((o) => o.value === args.tier)?.priceLabel.replace(" / ", " per ");
  const dues = price ? `${price} (${tierLabel} membership)` : `for a ${tierLabel} membership`;
  const payUrl = `${SITE}/membership/payment`;
  const subject = "Your TSN membership dues are waiting for payment";
  const bodyHtml = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Hi ${escapeHtml(args.firstName)},</p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">You started a Texas Society of Nephrology membership, and your dues have not been paid yet. Your dues are <strong>${escapeHtml(dues)}</strong>.</p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Please sign in and pay your dues to become a member of TSN.</p>`;
  const html = layout({
    heading: "Your membership dues",
    bodyHtml,
    button: { label: "Pay membership dues", url: payUrl },
  });
  const text = [
    `Hi ${args.firstName},`,
    "",
    `You started a Texas Society of Nephrology membership, and your dues have not been paid yet. Your dues are ${dues}.`,
    "",
    "Please sign in and pay your dues to become a member of TSN.",
    "",
    `Pay membership dues: ${payUrl}`,
  ].join("\n");
  return { subject, html, text };
}

// Sent when a member turns off automatic renewal.
export function cancellationEmail(args: {
  firstName: string;
  activeUntil: string | null;
}): Email {
  const until = formatDate(args.activeUntil);
  const subject = "Your TSN automatic renewal is off";
  const bodyHtml = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Hi ${escapeHtml(args.firstName)},</p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Automatic renewal has been turned off. Your membership stays active until <strong>${until}</strong>, and it won't renew after that. You can re-enable renewal anytime from your account.</p>`;
  const html = layout({
    heading: "Automatic renewal turned off",
    bodyHtml,
    button: { label: "Go to my account", url: `${SITE}/member` },
  });
  const text = [
    `Hi ${args.firstName},`,
    "",
    `Automatic renewal has been turned off. Your membership stays active until ${until}, and it won't renew after that.`,
    "",
    `Account: ${SITE}/member`,
  ].join("\n");
  return { subject, html, text };
}

type SymposiumDetails = {
  firstName: string;
  lastName: string;
  roleLabel: string;
  ticketCents: number;
  duesCents: number;
  // "Sponsor guest: Acme" when a registration code made the ticket free.
  guest?: string;
};

// "Change my email": the code goes to the NEW address.
export function emailChangeCodeEmail(args: { code: string; minutes: number }): Email {
  const subject = `${args.code} is your TSN verification code`;
  const html = layout({
    heading: "Confirm your new email",
    bodyHtml: `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Enter this code on the TSN website to use this address for your TSN account.</p>
    <p style="font-size:30px;font-weight:700;letter-spacing:0.25em;margin:20px 0;color:#0D1F3C;">${escapeHtml(args.code)}</p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">The code works for ${args.minutes} minutes. If you did not ask for this, you can ignore this email. Nothing changes without the code.</p>`,
    footer: "You received this email because someone asked to use this address for a TSN account.",
  });
  const text = [
    `Your TSN verification code is ${args.code}`,
    "",
    `Enter it on the TSN website to use this address for your TSN account. The code works for ${args.minutes} minutes.`,
    "",
    "If you did not ask for this, you can ignore this email. Nothing changes without the code.",
  ].join("\n");
  return { subject, html, text };
}

// Sent to the OLD address after the email on an account was changed.
export function emailChangedEmail(args: { firstName: string; newEmail: string }): Email {
  const subject = "Your TSN account email was changed";
  const html = layout({
    heading: "Your email was changed",
    bodyHtml: `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Hi ${escapeHtml(args.firstName)},</p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">The email on your TSN account was changed to <strong>${escapeHtml(args.newEmail)}</strong>. Use that address to sign in from now on.</p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">If you did not make this change, reply to this email right away so we can help.</p>`,
  });
  const text = [
    `Hi ${args.firstName},`,
    "",
    `The email on your TSN account was changed to ${args.newEmail}. Use that address to sign in from now on.`,
    "",
    "If you did not make this change, reply to this email right away so we can help.",
  ].join("\n");
  return { subject, html, text };
}

// The code that proves someone owns a member email before the member ticket
// price is given. Sent only to addresses that are active members.
export function symposiumCodeEmail(args: { code: string; minutes: number }): Email {
  const subject = `${args.code} is your TSN verification code`;
  const html = layout({
    heading: "Your verification code",
    bodyHtml: `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Enter this code to finish registering for the ${escapeHtml(annualSymposium.title)} at the TSN member price.</p>
    <p style="font-size:30px;font-weight:700;letter-spacing:0.25em;margin:20px 0;color:#0D1F3C;">${escapeHtml(args.code)}</p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">The code works for ${args.minutes} minutes. If you did not start a symposium registration, you can ignore this email. Nothing happens without the code.</p>`,
    footer: "You received this email because someone used this address to register for the TSN Annual Symposium as a member.",
  });
  const text = [
    `Your TSN verification code is ${args.code}`,
    "",
    `Enter it to finish registering for the ${annualSymposium.title} at the TSN member price. The code works for ${args.minutes} minutes.`,
    "",
    "If you did not start a symposium registration, you can ignore this email. Nothing happens without the code.",
  ].join("\n");
  return { subject, html, text };
}

const { hotel } = annualSymposium;
const p = (s: string) =>
  `<p style="font-size:14px;line-height:1.6;margin:0 0 12px;">${escapeHtml(s)}</p>`;
// JPG copies of the resort's photos: some mail apps do not show WebP.
const HOTEL_PHOTOS = `${SITE}/images/site/annual-meeting/resort/email`;
const photo = (name: string, alt: string, width: number) =>
  `<a href="${hotel.bookingUrl}"><img src="${HOTEL_PHOTOS}/${name}.jpg" alt="${escapeHtml(alt)}" width="${width}" style="display:block;width:100%;max-width:${width}px;height:auto;border:0;border-radius:8px;" /></a>`;
const bookButton = `<p style="margin:16px 0;"><a href="${hotel.bookingUrl}" style="background:#1A56A0;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:6px;display:inline-block;">Book your room</a></p>`;

// Room booking at the resort, in the resort's own words. Used in the ticket
// email and the hotel email.
function hotelHtml(): string {
  const h3 = (s: string) =>
    `<h3 style="font-size:14px;margin:20px 0 8px;color:#0D1F3C;">${escapeHtml(s)}</h3>`;
  return `
    <div style="background:#0D1F3C;border-radius:10px;padding:20px 22px;margin:0 0 12px;">
      <div style="font-size:14px;font-weight:600;color:#C9D8EA;">Special hotel rate for symposium guests</div>
      <div style="font-size:30px;line-height:1.2;font-weight:700;color:#ffffff;margin:4px 0 6px;">${hotel.rate}</div>
      <div style="font-size:13px;line-height:1.5;color:#C9D8EA;">${escapeHtml(annualSymposium.location.split(",")[0])}. Book by ${hotel.deadlineLabel}.</div>
    </div>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;background:#EEF4FB;border-left:3px solid #1A56A0;border-radius:6px;padding:10px 14px;font-weight:600;color:#0D1F3C;">${escapeHtml(hotel.limited)}</p>
    ${photo("courtyard-dusk", "The resort courtyard and fountains lit up at dusk", 464)}
    <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:8px 0 16px;"><tr>
      <td style="width:50%;padding-right:4px;">${photo("guest-room-twin", "A guest room with two beds and a dining table", 228)}</td>
      <td style="width:50%;padding-left:4px;">${photo("pool-cabana", "Loungers and a shaded bar beside a pool", 228)}</td>
    </tr></table>
    ${p(hotel.intro)}
    ${bookButton}
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Guests who prefer to book by phone may contact the resort's in-house Reservations Team at <a href="${hotel.phoneHref}" style="color:#0D1F3C;font-weight:700;">${hotel.phone}</a>. When calling, guests should reference the <strong>${escapeHtml(hotel.groupName)}</strong> and provide the group code <strong>${hotel.groupCode}</strong>.</p>
    ${p(hotel.card)}
    ${h3("Reservation Policies")}
    ${hotel.policies.map((x) => `<p style="font-size:14px;line-height:1.6;margin:0 0 12px;"><strong>${escapeHtml(x.title)}</strong><br />${escapeHtml(x.text)}</p>`).join("")}
    ${h3("Room Block Information")}
    ${p(hotel.roomBlock)}
    ${rowsHtml(hotel.rooms.map((r): [string, string] => [r.type, r.rate]))}
    ${p(hotel.nights)}
    ${h3("Billing Information")}
    ${p(hotel.billing)}
    ${bookButton}
    <p style="font-size:14px;line-height:1.6;margin:0;"><a href="${SITE}/annual-symposium/hotel" style="color:#1A56A0;font-weight:600;">See the hotel page on the TSN website</a></p>`;
}

// Short version for the ticket email: the rate, the link, the phone and the
// group code. The hotel email that follows has the rest.
const HOTEL_MORE = "You will get another email with the full hotel details.";
function hotelShortHtml(): string {
  return `
    <h2 style="font-size:16px;margin:0 0 8px;color:#0D1F3C;">Special hotel rate at the resort</h2>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Symposium guests can stay at the resort for <strong>${hotel.rate}</strong>. ${escapeHtml(hotel.limited)}</p>
    ${bookButton}
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Or book by phone: call <a href="${hotel.phoneHref}" style="color:#0D1F3C;font-weight:700;">${hotel.phone}</a> and give the group code <strong>${hotel.groupCode}</strong>.</p>
    ${p(HOTEL_MORE)}`;
}

function hotelShortText(): string[] {
  return [
    "Special hotel rate at the resort",
    `Symposium guests can stay at the resort for ${hotel.rate}. ${hotel.limited}`,
    `Booking link: ${hotel.bookingUrl}`,
    `Or book by phone: call ${hotel.phone} and give the group code ${hotel.groupCode}.`,
    HOTEL_MORE,
  ];
}

function hotelText(): string[] {
  return [
    `Special hotel rate for symposium guests: ${hotel.rate}`,
    hotel.limited,
    "",
    hotel.intro,
    `Booking link: ${hotel.bookingUrl}`,
    "",
    hotel.byPhone,
    "",
    hotel.card,
    "",
    "Reservation Policies",
    ...hotel.policies.flatMap((x) => ["", x.title, x.text]),
    "",
    "Room Block Information",
    hotel.roomBlock,
    ...hotel.rooms.map((r) => `${r.type}: ${r.rate}`),
    hotel.nights,
    "",
    "Billing Information",
    hotel.billing,
    "",
    `Hotel page: ${SITE}/annual-symposium/hotel`,
  ];
}

// Sent right after the ticket email: where and how to book a room.
export function symposiumHotelEmail(args: { firstName: string }): Email {
  const message = `Now that you are registered for the ${annualSymposium.title}, you can book your room at the resort at the special rate for symposium guests.`;
  const html = layout({
    heading: `Special hotel rate: ${hotel.rate}`,
    bodyHtml: `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Hi ${escapeHtml(args.firstName)},</p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 20px;">${escapeHtml(message)}</p>
    ${hotelHtml()}`,
    footer: "You received this email because you registered for the TSN Annual Symposium.",
  });
  const text = [`Hi ${args.firstName},`, "", message, "", ...hotelText()].join("\n");
  return { subject: `Special hotel rate, ${hotel.rate}: TSN ${annualSymposium.title}`, html, text };
}

// Ticket confirmation, sent to everyone who registers for the symposium.
export function symposiumTicketEmail(args: SymposiumDetails): Email {
  const message = `You are registered for the ${annualSymposium.fullTitle.replace(" – ", " ")} on ${annualSymposium.dateLabel}. More details will be shared soon.`;
  const payment: [string, string][] =
    args.duesCents > 0
      ? [
          ["Symposium ticket", formatUsd(args.ticketCents)],
          ["TSN membership dues", formatUsd(args.duesCents)],
          ["Total paid", formatUsd(args.ticketCents + args.duesCents)],
        ]
      : args.guest
        ? [
            ["Registration", args.guest],
            ["Ticket", "Complimentary"],
          ]
        : [["Amount paid", formatUsd(args.ticketCents)]];
  const rows: [string, string][] = [
    ["Name", `${args.firstName} ${args.lastName}`],
    ["Role", args.roleLabel],
    ...payment,
    ["Date", annualSymposium.dateLabel],
    ["Venue", annualSymposium.location],
  ];
  const html = layout({
    heading: "You are registered",
    bodyHtml: `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Hi ${escapeHtml(args.firstName)},</p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">${escapeHtml(message)}</p>
    ${rowsHtml(rows)}
    <p style="margin:20px 0 0;"><a href="${SITE}/annual-symposium" style="color:#1A56A0;font-weight:600;font-size:14px;">View the symposium page</a></p>
    <hr style="border:0;border-top:1px solid #E3EAF2;margin:24px 0;" />
    ${hotelShortHtml()}`,
    footer: "You received this email because you registered for the TSN Annual Symposium.",
  });
  const text = [
    `Hi ${args.firstName},`,
    "",
    message,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    `Symposium page: ${SITE}/annual-symposium`,
    "",
    ...hotelShortText(),
  ].join("\n");
  return { subject: `You are registered: TSN ${annualSymposium.title}`, html, text };
}

// Internal notice for each registration. The full list is attached as a CSV.
export function symposiumStaffEmail(
  args: SymposiumDetails & {
    email: string;
    phone: string;
    place: string;
    membership: string;
    duplicate: boolean;
    test: boolean;
    total: number;
  },
): Email {
  const name = `${args.firstName} ${args.lastName}`;
  const intro = args.duplicate
    ? "This person paid, but this email was already registered. Please check Stripe and decide whether to refund the second payment. This payment is not in the attached list."
    : `New symposium registration. Total registered so far: ${args.total}. The full list is attached and opens in Excel or Google Sheets.`;
  const dues: [string, string][] =
    args.duesCents > 0 ? [["Membership dues", formatUsd(args.duesCents)]] : [];
  const rows: [string, string][] = [
    ["Name", name],
    ["Email", args.email],
    ["Phone", args.phone || "—"],
    ["Role", args.roleLabel],
    ["Membership", args.membership],
    ["Registration type", args.guest || "Standard"],
    ["City / state / ZIP", args.place || "—"],
    ["Ticket", formatUsd(args.ticketCents)],
    ...dues,
    ["Total paid", formatUsd(args.ticketCents + args.duesCents)],
  ];
  const label = args.duplicate ? "Paid twice, please review" : "New symposium registration";
  return {
    subject: `${args.test ? "[TEST] " : ""}${label}: ${name}`,
    html: layout({
      heading: args.duplicate ? "Duplicate symposium payment" : "New symposium registration",
      bodyHtml: `<p style="font-size:14px;line-height:1.6;margin:0 0 12px;">${escapeHtml(intro)}</p>${rowsHtml(rows)}`,
      footer: "You received this email because you are on the TSN symposium staff list.",
    }),
    text: [intro, "", ...rows.map(([k, v]) => `${k}: ${v}`)].join("\n"),
  };
}
