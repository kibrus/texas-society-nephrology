import "server-only";
import type Stripe from "stripe";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";
import { serverEnv } from "@/lib/env/server";
import { STRIPE_LIVEMODE } from "@/lib/stripe/server";
import { sendTransactionalEmail } from "@/lib/email/send";
import {
  symposiumHotelEmail,
  symposiumStaffEmail,
  symposiumTicketEmail,
} from "@/lib/email/templates";
import { registrationReceiptPdf } from "@/lib/receipts";
import {
  REGISTRATION_TYPE_LABELS,
  roleLabel,
  SYMPOSIUM_EVENT_SLUG,
  guestLabel,
} from "@/lib/symposium";

type Table = Database["public"]["Tables"]["symposium_registrations"];
export type Registration = Table["Row"];
export type NewRegistration = Omit<Table["Insert"], "event_slug" | "livemode" | "status">;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Every lookup is scoped to this event and this Stripe mode, so sandbox tests on
// staging never mix with real registrations in the shared database.
function scoped() {
  return createSupabaseAdminClient()
    .from("symposium_registrations")
    .select("*")
    .eq("event_slug", SYMPOSIUM_EVENT_SLUG)
    .eq("livemode", STRIPE_LIVEMODE);
}

export async function getRegistration(id: string | undefined): Promise<Registration | null> {
  if (!id || !UUID.test(id)) return null;
  const { data, error } = await scoped().eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function hasPaidRegistration(email: string): Promise<boolean> {
  const { data, error } = await scoped().eq("email", email).eq("status", "paid").limit(1);
  if (error) throw new Error(error.message);
  return data.length > 0;
}

// Active = paid up today, not just flagged active, and a membership of this
// site's mode (a sandbox membership from staging is not one on the live site).
// Returns the member's profile id, or null.
export async function activeMemberId(email: string): Promise<string | null> {
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await createSupabaseAdminClient()
    .from("profiles")
    .select("id")
    // Case-insensitive exact match; escape LIKE wildcards in the address.
    .ilike("email", email.replace(/[\\%_]/g, "\\$&"))
    .eq("livemode", STRIPE_LIVEMODE)
    .eq("membership_status", "active")
    .gte("dues_paid_until", today)
    .limit(1);
  if (error) throw new Error(error.message);
  return data[0]?.id ?? null;
}

export async function isActiveMember(email: string): Promise<boolean> {
  return (await activeMemberId(email)) !== null;
}

// The newest unpaid "Join TSN" registration, i.e. the ticket that still has to
// be added to this person's first dues invoice.
export async function getPendingJoinRegistration(
  by: { userId: string } | { email: string },
): Promise<Registration | null> {
  const base = scoped().eq("status", "pending").eq("membership_choice", "join");
  const { data, error } = await ("userId" in by
    ? base.eq("user_id", by.userId)
    : base.eq("email", by.email)
  )
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) throw new Error(error.message);
  const reg = data[0];
  if (!reg || (await hasPaidRegistration(reg.email))) return null;
  return reg;
}

// Drops this person's unpaid "Join TSN" tickets, so their dues can be paid on
// their own. Paid registrations are never touched.
export async function cancelPendingJoinRegistrations(userId: string): Promise<void> {
  const { error } = await createSupabaseAdminClient()
    .from("symposium_registrations")
    .update({ status: "cancelled" })
    .eq("event_slug", SYMPOSIUM_EVENT_SLUG)
    .eq("livemode", STRIPE_LIVEMODE)
    .eq("user_id", userId)
    .eq("membership_choice", "join")
    .eq("status", "pending");
  if (error) throw new Error(error.message);
}

export async function getRegistrationBySubscription(
  subscriptionId: string | null,
): Promise<Registration | null> {
  if (!subscriptionId) return null;
  const { data } = await scoped()
    .eq("stripe_subscription_id", subscriptionId)
    .order("created_at", { ascending: false })
    .limit(1);
  return data?.[0] ?? null;
}

export async function createRegistration(row: NewRegistration): Promise<Registration> {
  const { data, error } = await createSupabaseAdminClient()
    .from("symposium_registrations")
    .insert({ ...row, event_slug: SYMPOSIUM_EVENT_SLUG, livemode: STRIPE_LIVEMODE })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

// Marks a registration paid and sends its emails. Call ONLY after the payment is
// confirmed with Stripe (or the ticket is $0). Safe to call repeatedly and
// concurrently: the status flips once and each email is sent once. Throws on
// database errors so the Stripe webhook retries.
export async function completeRegistration(id: string): Promise<Registration | null> {
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("symposium_registrations")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "pending");

  if (error?.code === "23505") {
    // Same email already has a paid registration (e.g. paid twice in two tabs).
    // Keep the record and tell staff, who decide about a refund.
    await admin.from("symposium_registrations").update({ status: "duplicate" }).eq("id", id);
  } else if (error) {
    throw new Error(error.message);
  }

  const reg = await getRegistration(id);
  if (reg?.status === "paid" || reg?.status === "duplicate") await sendEmails(reg);
  return reg;
}

// Completes a one-time ticket payment from a PaymentIntent that came straight
// from Stripe (webhook payload or API read), never from the browser.
export async function completeTicketPayment(
  intent: Stripe.PaymentIntent,
): Promise<Registration | null> {
  const reg = await getRegistration(intent.metadata?.registration_id);
  if (
    !reg ||
    intent.status !== "succeeded" ||
    reg.stripe_payment_intent_id !== intent.id ||
    intent.amount_received < reg.ticket_cents
  ) {
    return null;
  }
  return completeRegistration(reg.id);
}

async function sendEmails(reg: Registration): Promise<void> {
  const details = {
    firstName: reg.first_name,
    lastName: reg.last_name,
    roleLabel: roleLabel(reg),
    ticketCents: reg.ticket_cents,
    duesCents: reg.dues_cents,
    // "Sponsor guest: Acme" for registration-code guests, "" for everyone else.
    guest: guestLabel(reg.registration_type, reg.guest_of),
  };

  if (reg.status === "paid") {
    // People who joined with their ticket get the receipt on the membership email.
    const pdf =
      reg.membership_choice === "join"
        ? null
        : await registrationReceiptPdf(reg).catch((e: Error) => {
            console.error("[symposium] receipt PDF not attached:", e.message);
            return null;
          });
    const pdfName = reg.ticket_cents === 0 ? "TSN-registration.pdf" : "TSN-receipt.pdf";
    await sendTransactionalEmail({
      dedupeKey: `symposium_ticket:${reg.id}`,
      type: "symposium_ticket",
      to: reg.email,
      ...symposiumTicketEmail(details),
      ...(pdf ? { attachments: [{ filename: pdfName, content: pdf }] } : {}),
    });
    // A second email, right away, about booking a room at the resort.
    await sendTransactionalEmail({
      dedupeKey: `symposium_hotel:${reg.id}`,
      type: "symposium_hotel",
      to: reg.email,
      ...symposiumHotelEmail({ firstName: reg.first_name }),
    });
  }

  const staff = (
    serverEnv.SYMPOSIUM_NOTIFICATION_EMAILS ||
    serverEnv.MEMBER_NOTIFICATION_EMAILS ||
    ""
  )
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
  if (staff.length === 0) return;

  const list = await paidRegistrations();

  await sendTransactionalEmail({
    dedupeKey: `symposium_staff:${reg.id}`,
    type: "symposium_staff",
    to: staff,
    ...symposiumStaffEmail({
      ...details,
      email: reg.email,
      phone: reg.phone,
      place: [reg.city, reg.state, reg.zip].filter(Boolean).join(", "),
      membership: membershipLabel(reg),
      duplicate: reg.status === "duplicate",
      test: !reg.livemode,
      total: list.length,
    }),
    attachments: [
      {
        filename: `symposium-2027-registrations${reg.livemode ? "" : "-TEST"}.csv`,
        content: Buffer.from(toCsv(list), "utf8"),
      },
    ],
  });
}

async function paidRegistrations(): Promise<Registration[]> {
  const { data, error } = await scoped()
    .eq("status", "paid")
    .order("paid_at", { ascending: true });
  if (error) throw new Error(error.message);
  return data;
}

// The current registration list as a spreadsheet (CSV).
export async function registrationsCsv(): Promise<string> {
  return toCsv(await paidRegistrations());
}

const CHOICE_LABELS: Record<string, string> = {
  non_member: "Non-member",
  member: "TSN member",
  join: "Joined TSN with registration",
};

// Code guests are not asked about membership.
function membershipLabel(r: Registration): string {
  if (r.registration_type !== "standard") return "Not asked (registration code)";
  return CHOICE_LABELS[r.membership_choice] ?? r.membership_choice;
}

function csvCell(value: string | null): string {
  let v = value ?? "";
  // Stop spreadsheet apps from running a typed-in value as a formula.
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  return `"${v.replace(/"/g, '""')}"`;
}

function toCsv(rows: Registration[]): string {
  const header = [
    "Registered (Central time)",
    "First name",
    "Last name",
    "Email",
    "Phone",
    "Role",
    "Membership",
    "Registration type",
    "Sponsor / institution",
    "Code used",
    "City",
    "State",
    "ZIP",
    "Ticket paid",
    "Dues paid",
    "Total paid",
  ];
  const lines = rows.map((r) => [
    new Date(r.paid_at ?? r.created_at).toLocaleString("en-US", { timeZone: "America/Chicago" }),
    r.first_name,
    r.last_name,
    r.email,
    r.phone.replace(/^\+/, ""), // a leading + would be read as a formula
    roleLabel(r),
    membershipLabel(r),
    REGISTRATION_TYPE_LABELS[r.registration_type] ?? r.registration_type,
    r.guest_of,
    r.guest_code,
    r.city,
    r.state,
    r.zip,
    (r.ticket_cents / 100).toFixed(2),
    (r.dues_cents / 100).toFixed(2),
    ((r.ticket_cents + r.dues_cents) / 100).toFixed(2),
  ]);
  // Leading BOM so Excel reads accented names correctly.
  return "﻿" + [header, ...lines].map((l) => l.map(csvCell).join(",")).join("\r\n");
}
