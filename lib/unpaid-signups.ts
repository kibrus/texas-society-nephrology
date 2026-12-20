import "server-only";
import { stripe, STRIPE_LIVEMODE } from "@/lib/stripe/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendTransactionalEmail } from "@/lib/email/send";
import { unpaidDuesReminderEmail } from "@/lib/email/templates";
import { cancelPendingJoinRegistrations } from "@/lib/symposium-registrations";

// People who signed up, verified their email and never paid. Run daily:
//   - one dues reminder a week, four in total (days 7, 14, 21, 28 for a new signup);
//   - the account is removed once it is 30 days old AND all four reminders have
//     gone out, so an account that was already old when this shipped still gets
//     its four weekly reminders first.
// Reminders are counted from the email_deliveries ledger, so a failed send
// (whose claim is released) is simply retried the next day.
const DAY = 86_400_000;
const FIRST_REMINDER_AFTER = 7 * DAY;
const REMINDER_GAP = 6.5 * DAY; // the job runs once a day; 6.5 keeps it weekly
const REMINDERS = 4;
const DELETE_AFTER = 30 * DAY;
const DELETE_GAP = 1.5 * DAY; // time to act on the last reminder

export async function processUnpaidSignups(): Promise<{ reminded: number; removed: number }> {
  const admin = createSupabaseAdminClient();
  const now = Date.now();

  const { data: unpaid } = await admin
    .from("profiles")
    .select("id, email, first_name, tier, created_at, stripe_subscription_id")
    .eq("livemode", STRIPE_LIVEMODE)
    .eq("membership_status", "pending_payment")
    .lt("created_at", new Date(now - FIRST_REMINDER_AFTER).toISOString());

  let reminded = 0;
  let removed = 0;
  for (const p of unpaid ?? []) {
    try {
      // Anyone with a payment on record is not an abandoned signup.
      const { count: payments } = await admin
        .from("payments")
        .select("id", { count: "exact", head: true })
        .eq("profile_id", p.id);
      if (payments === null || payments > 0) continue;

      const { data: sent, error } = await admin
        .from("email_deliveries")
        .select("sent_at")
        .like("dedupe_key", `unpaid_reminder:${p.id}:%`)
        .order("sent_at", { ascending: false });
      if (error) continue;
      const count = sent.length;
      const lastAt = count ? new Date(sent[0].sent_at).getTime() : 0;

      if (count < REMINDERS) {
        if (now - lastAt < REMINDER_GAP) continue;
        await sendTransactionalEmail({
          dedupeKey: `unpaid_reminder:${p.id}:${count + 1}`,
          type: "unpaid_reminder",
          to: p.email,
          ...unpaidDuesReminderEmail({ firstName: p.first_name, tier: p.tier }),
        });
        reminded += 1;
        continue;
      }

      const age = now - new Date(p.created_at).getTime();
      if (age < DELETE_AFTER || now - lastAt < DELETE_GAP) continue;

      await cancelPendingJoinRegistrations(p.id);
      if (p.stripe_subscription_id) {
        await stripe.subscriptions.cancel(p.stripe_subscription_id).catch(() => {});
      }
      // Removing the login removes the profile with it (cascade).
      const { error: delError } = await admin.auth.admin.deleteUser(p.id);
      if (delError) throw new Error(delError.message);
      removed += 1;
    } catch (e) {
      console.error("[unpaid] failed for", p.id, (e as Error).message);
    }
  }
  return { reminded, removed };
}
