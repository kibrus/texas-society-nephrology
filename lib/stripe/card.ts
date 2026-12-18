import "server-only";
import type Stripe from "stripe";
import { stripe } from "./server";
import type { Profile } from "@/lib/auth";

// The card that yearly renewals are charged to lives on the member's Stripe
// subscription (default_payment_method). These helpers let a member replace it
// from their TSN account, so a new or reissued card never breaks auto-renewal.

export type SavedCard = {
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
};

const BRANDS: Record<string, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  diners: "Diners Club",
  jcb: "JCB",
  unionpay: "UnionPay",
};

function toSavedCard(pm: Stripe.PaymentMethod | string | null): SavedCard | null {
  if (!pm || typeof pm === "string" || !pm.card) return null;
  return {
    brand: BRANDS[pm.card.brand] ?? "Card",
    last4: pm.card.last4,
    expMonth: pm.card.exp_month,
    expYear: pm.card.exp_year,
  };
}

// The card the next renewal will be charged to, or null if none is on file.
export async function currentCard(profile: Profile): Promise<SavedCard | null> {
  if (!profile.stripe_subscription_id) return null;
  const sub = await stripe.subscriptions.retrieve(profile.stripe_subscription_id, {
    expand: ["default_payment_method"],
  });
  return toSavedCard(sub.default_payment_method);
}

// Starts saving a new card. Nothing is charged: a SetupIntent only verifies the
// card and authorizes TSN to charge it for future renewals.
export async function createCardSetupSecret(profile: Profile): Promise<string | null> {
  if (!profile.stripe_customer_id || !profile.stripe_subscription_id) return null;
  const intent = await stripe.setupIntents.create({
    customer: profile.stripe_customer_id,
    payment_method_types: ["card"],
    usage: "off_session",
    metadata: {
      profile_id: profile.id,
      subscription_id: profile.stripe_subscription_id,
    },
  });
  return intent.client_secret;
}

// Makes the card from a finished SetupIntent the one renewals are charged to.
// Safe to call twice. Only accepts an intent that belongs to this member.
export async function applyCardFromSetupIntent(
  profile: Profile,
  setupIntentId: string,
): Promise<SavedCard | null> {
  if (!profile.stripe_customer_id || !profile.stripe_subscription_id) return null;

  const intent = await stripe.setupIntents.retrieve(setupIntentId, {
    expand: ["payment_method"],
  });
  const customer =
    typeof intent.customer === "string" ? intent.customer : intent.customer?.id;
  if (customer !== profile.stripe_customer_id) return null;
  if (intent.status !== "succeeded") return null;

  const pm = intent.payment_method;
  if (!pm || typeof pm === "string") return null;

  await stripe.subscriptions.update(profile.stripe_subscription_id, {
    default_payment_method: pm.id,
  });
  await stripe.customers.update(profile.stripe_customer_id, {
    invoice_settings: { default_payment_method: pm.id },
  });
  return toSavedCard(pm);
}
