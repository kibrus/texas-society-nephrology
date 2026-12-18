import "server-only";
import type Stripe from "stripe";
import { waitUntil } from "@vercel/functions";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { stripe, STRIPE_LIVEMODE } from "@/lib/stripe/server";
import { driveEnabled, saveFile } from "@/lib/drive";
import {
  invoicePaidAt,
  invoicePdf,
  invoiceReceiptPdf,
  registrationReceiptPdf,
} from "@/lib/receipts";
import { getRegistration, registrationsCsv } from "@/lib/symposium-registrations";

// Copies invoices, receipts and the registration list to Google Drive. Always
// runs after the response and never blocks a payment or an email. Anything that
// fails keeps drive_saved_at = null and the daily cron tries again.

// Sandbox files are kept apart from real ones.
const ROOT = STRIPE_LIVEMODE ? [] : ["TEST (staging)"];
const MODE = STRIPE_LIVEMODE ? "live" : "test";
const PDF = "application/pdf";

function fileName(date: Date, name: string, kind: string): string {
  const day = date.toLocaleDateString("en-CA", { timeZone: "America/Chicago" }); // YYYY-MM-DD
  return `${day} - ${name.replace(/[\\/:*?"<>|\r\n]+/g, " ").trim()} - ${kind}.pdf`;
}

async function archivePayment(invoiceId: string): Promise<void> {
  const admin = createSupabaseAdminClient();
  const { data: payment, error } = await admin
    .from("payments")
    .select("id, drive_saved_at, profiles(first_name, last_name)")
    .eq("stripe_invoice_id", invoiceId)
    .eq("livemode", STRIPE_LIVEMODE)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!payment || payment.drive_saved_at) return;

  const invoice: Stripe.Invoice = await stripe.invoices.retrieve(invoiceId);
  const paidAt = invoicePaidAt(invoice);
  const year = paidAt.toLocaleDateString("en-US", { year: "numeric", timeZone: "America/Chicago" });
  const folder = [...ROOT, "Membership", year];
  const name = payment.profiles
    ? `${payment.profiles.last_name}, ${payment.profiles.first_name}`
    : (invoice.customer_name ?? "Member");

  await saveFile({
    key: `invoice:${invoiceId}`,
    folder,
    name: fileName(paidAt, name, "Invoice"),
    mimeType: PDF,
    content: await invoicePdf(invoice),
  });
  await saveFile({
    key: `receipt:${invoiceId}`,
    folder,
    name: fileName(paidAt, name, "Receipt"),
    mimeType: PDF,
    content: await invoiceReceiptPdf(invoice),
  });
  const { error: saveError } = await admin
    .from("payments")
    .update({ drive_saved_at: new Date().toISOString() })
    .eq("id", payment.id);
  if (saveError) throw new Error(saveError.message);
}

async function archiveRegistration(id: string): Promise<void> {
  const reg = await getRegistration(id);
  if (!reg || reg.drive_saved_at || !["paid", "duplicate"].includes(reg.status)) return;

  // People who joined with their ticket paid on the membership invoice, so
  // their receipt is already saved under Membership.
  if (reg.membership_choice !== "join") {
    const date = new Date(reg.paid_at ?? reg.created_at);
    const kind = reg.ticket_cents === 0 ? "Free registration" : "Receipt";
    await saveFile({
      key: `registration:${reg.id}`,
      folder: [...ROOT, "Symposium 2027", "Receipts"],
      name: fileName(date, `${reg.last_name}, ${reg.first_name}`, kind),
      mimeType: PDF,
      content: await registrationReceiptPdf(reg),
    });
  }
  await saveRegistrationList();
  const { error } = await createSupabaseAdminClient()
    .from("symposium_registrations")
    .update({ drive_saved_at: new Date().toISOString() })
    .eq("id", reg.id);
  if (error) throw new Error(error.message);
}

async function saveRegistrationList(): Promise<void> {
  await saveFile({
    key: `list:symposium-2027:${MODE}`,
    folder: [...ROOT, "Symposium 2027"],
    name: "Registration list.csv",
    mimeType: "text/csv",
    content: Buffer.from(await registrationsCsv(), "utf8"),
    replace: true,
  });
}

type Item = { invoiceId: string } | { registrationId: string };

async function archive(item: Item): Promise<boolean> {
  try {
    await ("invoiceId" in item
      ? archivePayment(item.invoiceId)
      : archiveRegistration(item.registrationId));
    return true;
  } catch (e) {
    console.error("[drive] not saved, will retry:", JSON.stringify(item), (e as Error).message);
    return false;
  }
}

// Save in the background, after the visitor (or Stripe) has been answered.
export function archiveLater(item: Item): void {
  if (driveEnabled) waitUntil(archive(item));
}

// Daily catch-up: retries failures and, the first time, adds past payments.
export async function archivePending(limit = 10): Promise<{ saved: number; failed: number } | null> {
  if (!driveEnabled) return null;
  const admin = createSupabaseAdminClient();
  const [payments, registrations] = await Promise.all([
    admin
      .from("payments")
      .select("stripe_invoice_id")
      .eq("livemode", STRIPE_LIVEMODE)
      .eq("status", "succeeded")
      .is("drive_saved_at", null)
      .not("stripe_invoice_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(limit),
    admin
      .from("symposium_registrations")
      .select("id")
      .eq("livemode", STRIPE_LIVEMODE)
      .in("status", ["paid", "duplicate"])
      .is("drive_saved_at", null)
      .order("created_at", { ascending: false })
      .limit(limit),
  ]);
  if (payments.error) throw new Error(payments.error.message);
  if (registrations.error) throw new Error(registrations.error.message);

  const items: Item[] = [
    ...payments.data.map((p) => ({ invoiceId: p.stripe_invoice_id as string })),
    ...registrations.data.map((r) => ({ registrationId: r.id })),
  ];
  let saved = 0;
  for (const item of items) if (await archive(item)) saved += 1;
  try {
    await saveRegistrationList();
  } catch (e) {
    console.error("[drive] registration list not updated:", (e as Error).message);
  }
  return { saved, failed: items.length - saved };
}
