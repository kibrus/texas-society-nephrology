import "server-only";
import { publicEnv } from "@/lib/env/public";
import { TIER_LABELS, PROFESSION_LABELS } from "@/lib/membership";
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
    <div style="max-width:520px;margin:0 auto;padding:32px 24px;">
      <div style="font-size:13px;letter-spacing:0.08em;color:#5A6B7B;text-transform:uppercase;margin-bottom:8px;">Texas Society of Nephrology</div>
      <div style="background:#ffffff;border-radius:12px;padding:28px;">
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
  invoiceUrl: string | null;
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
    button: args.invoiceUrl
      ? { label: "View invoice", url: args.invoiceUrl }
      : { label: "Go to my account", url: `${SITE}/member` },
  });

  const text = [
    `Hi ${args.firstName},`,
    "",
    "Thank you for your payment. Your TSN membership is active.",
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    args.invoiceUrl ? `View invoice: ${args.invoiceUrl}` : `Account: ${SITE}/member`,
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
  invoiceUrl: string | null; // Stripe hosted invoice/receipt (same as the member's)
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
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">A new member has completed payment and been activated. Their registration details:</p>
    ${rowsHtml(rows)}`;
  const html = layout({
    heading: "New member activated",
    bodyHtml,
    button: args.invoiceUrl
      ? { label: "View invoice / receipt", url: args.invoiceUrl }
      : undefined,
  });
  const text = [
    "A new member has completed payment and been activated.",
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    args.invoiceUrl ? `Invoice / receipt: ${args.invoiceUrl}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return { subject, html, text };
}

// Sent on invoice.payment_failed — dues charge (usually a renewal) didn't go through.
export function paymentFailedEmail(args: {
  firstName: string;
  updateUrl: string;
}): Email {
  const subject = "Action needed: your TSN dues payment failed";
  const bodyHtml = `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Hi ${escapeHtml(args.firstName)},</p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">We weren't able to process your TSN membership dues. We'll retry automatically, but you can update your payment method now to avoid any interruption to your membership.</p>`;
  const html = layout({
    heading: "We couldn't process your payment",
    bodyHtml,
    button: { label: "Update payment", url: args.updateUrl },
  });
  const text = [
    `Hi ${args.firstName},`,
    "",
    "We weren't able to process your TSN membership dues. We'll retry automatically, but you can update your payment method now to avoid any interruption.",
    "",
    `Update payment: ${args.updateUrl}`,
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
      <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">This is a courtesy reminder that your TSN membership will renew automatically on <strong>${date}</strong>. No action is needed. If your card has changed, you can update it from your account.</p>`;
    const html = layout({
      heading: "Membership renewing soon",
      bodyHtml,
      button: { label: "Manage membership", url: `${SITE}/member` },
    });
    const text = [
      `Hi ${args.firstName},`,
      "",
      `Your TSN membership will renew automatically on ${date}. No action is needed — update your card from your account if it has changed.`,
      "",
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
};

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
      : [["Amount paid", formatUsd(args.ticketCents)]];
  const rows: [string, string][] = [
    ["Name", `${args.firstName} ${args.lastName}`],
    ["Role", args.roleLabel],
    ...payment,
    ["Date", annualSymposium.dateLabel],
    [annualSymposium.venueAnticipated ? "Anticipated venue" : "Venue", annualSymposium.location],
  ];
  const html = layout({
    heading: "You are registered",
    bodyHtml: `
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">Hi ${escapeHtml(args.firstName)},</p>
    <p style="font-size:14px;line-height:1.6;margin:0 0 12px;">${escapeHtml(message)}</p>
    ${rowsHtml(rows)}`,
    button: { label: "View the symposium page", url: `${SITE}/annual-symposium` },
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
    ["Phone", args.phone],
    ["Role", args.roleLabel],
    ["Membership", args.membership],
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
