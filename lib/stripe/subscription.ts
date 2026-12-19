import "server-only";
import type Stripe from "stripe";
import { stripe, STRIPE_LIVEMODE, TIER_PRICE_IDS } from "./server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/lib/auth";
import type { Tier } from "@/lib/membership";
import type { Registration } from "@/lib/symposium-registrations";

const TICKET_PRODUCT_ID = "tsn_symposium_2027_ticket";

// Stripe needs a product behind the one-time ticket line. Created on first use
// with a fixed id, so sandbox and live each get one without manual setup.
async function ensureTicketProduct(): Promise<string> {
  try {
    await stripe.products.create({
      id: TICKET_PRODUCT_ID,
      name: "TSN 2027 Second Annual Symposium ticket (member rate)",
    });
  } catch (e) {
    if ((e as { code?: string }).code !== "resource_already_exists") throw e;
  }
  return TICKET_PRODUCT_ID;
}

export type PaymentInitResult =
  | { clientSecret: string }
  | { alreadyActive: true }
  | { error: string };

// The Payment Element's client secret lives on the latest invoice's
// confirmation_secret (Stripe API >= 2025-06-30.basil). The Node types for this
// version don't yet surface it, so read it through a narrow cast.
type ConfirmationSecret = { client_secret: string | null; type: string };

function readClientSecret(sub: Stripe.Subscription): string | null {
  const invoice = sub.latest_invoice;
  if (!invoice || typeof invoice === "string") return null;
  const secret = (invoice as unknown as { confirmation_secret?: ConfirmationSecret })
    .confirmation_secret;
  return secret?.client_secret ?? null;
}

async function ensureCustomerId(profile: Profile): Promise<string> {
  if (profile.stripe_customer_id) return profile.stripe_customer_id;

  const customer = await stripe.customers.create({
    email: profile.email,
    name: `${profile.first_name} ${profile.last_name}`.trim(),
    metadata: { profile_id: profile.id },
  });

  const admin = createSupabaseAdminClient();
  await admin
    .from("profiles")
    .update({ stripe_customer_id: customer.id })
    .eq("id", profile.id);

  return customer.id;
}

// Idempotently prepares the first-invoice payment for a pending member and
// returns its client secret. Reuses an existing incomplete subscription so a
// page refresh doesn't spawn duplicates. Membership is NOT activated here — the
// verified Stripe webhook (next stage) flips status to active on invoice.paid.
//
// `registration` is a pending symposium registration to pay together with the
// dues: its ticket becomes a one-time line on the first invoice only.
export async function ensurePaymentClientSecret(
  profile: Profile,
  registration: Registration | null = null,
): Promise<PaymentInitResult> {
  if (profile.livemode !== STRIPE_LIVEMODE) {
    // The test site never changes a real membership.
    if (!STRIPE_LIVEMODE) {
      return {
        error: "This account has a real TSN membership, so it cannot be used on the test site.",
      };
    }
    // Live site, account that only ever existed as a sandbox test on staging:
    // start it over as a real, unpaid account. Its sandbox Stripe ids mean
    // nothing here and are dropped.
    const fresh = {
      livemode: true,
      membership_status: "pending_payment",
      dues_paid_until: null,
      stripe_customer_id: null,
      stripe_subscription_id: null,
      cancel_at_period_end: false,
    };
    const { error } = await createSupabaseAdminClient()
      .from("profiles")
      .update(fresh)
      .eq("id", profile.id)
      .eq("livemode", false);
    if (error) return { error: "Could not initialize payment. Please try again." };
    profile = { ...profile, ...fresh };
  }

  const priceId = TIER_PRICE_IDS[profile.tier as Tier];
  if (!priceId) return { error: "Unknown membership tier." };

  const customerId = await ensureCustomerId(profile);

  let replaced: string | null = null;
  if (profile.stripe_subscription_id) {
    const existing = await stripe.subscriptions.retrieve(
      profile.stripe_subscription_id,
      { expand: ["latest_invoice.confirmation_secret"] },
    );
    if (existing.status === "active" || existing.status === "trialing") {
      return { alreadyActive: true };
    }
    // Reuse only if it charges for exactly the same things.
    if (
      existing.status === "incomplete" &&
      existing.metadata.tier === profile.tier &&
      (existing.metadata.registration_id ?? "") === (registration?.id ?? "")
    ) {
      const secret = readClientSecret(existing);
      if (secret) return { clientSecret: secret };
    }
    // Anything else that is still live gets replaced: a lapsed subscription being
    // renewed, or an unpaid one for a different tier/ticket. It is cancelled
    // after the new one is saved (below), so the webhook can tell that the
    // cancelled subscription is no longer this member's current one.
    if (["incomplete", "past_due", "unpaid", "paused"].includes(existing.status)) {
      replaced = existing.id;
    }
  }

  const ticketCents = registration?.ticket_cents ?? 0;
  const created = await stripe.subscriptions.create({
    customer: customerId,
    items: [{ price: priceId }],
    ...(ticketCents > 0
      ? {
          add_invoice_items: [
            {
              price_data: {
                currency: "usd",
                product: await ensureTicketProduct(),
                unit_amount: ticketCents,
              },
            },
          ],
        }
      : {}),
    payment_behavior: "default_incomplete",
    payment_settings: {
      save_default_payment_method: "on_subscription",
      // Card only — no bank debits, wallets, or other rails. Authoritative:
      // the invoice PaymentIntent will only accept these method types.
      payment_method_types: ["card"],
    },
    billing_mode: { type: "flexible" },
    expand: ["latest_invoice.confirmation_secret"],
    metadata: {
      profile_id: profile.id,
      tier: profile.tier,
      ...(registration ? { registration_id: registration.id } : {}),
    },
  } as Stripe.SubscriptionCreateParams);

  const admin = createSupabaseAdminClient();
  await admin
    .from("profiles")
    .update({ stripe_subscription_id: created.id })
    .eq("id", profile.id);
  if (registration) {
    await admin
      .from("symposium_registrations")
      .update({ stripe_subscription_id: created.id })
      .eq("id", registration.id);
  }

  if (replaced) {
    try {
      await stripe.subscriptions.cancel(replaced);
    } catch {
      // Already gone / not cancelable — safe to proceed.
    }
  }

  const secret = readClientSecret(created);
  if (!secret) return { error: "Could not initialize payment. Please try again." };
  return { clientSecret: secret };
}
