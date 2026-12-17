import "server-only";
import type Stripe from "stripe";
import { stripe } from "./server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Registration } from "@/lib/symposium-registrations";

// One-time symposium ticket payment (no subscription, no membership change).
// Returns the registration's PaymentIntent, creating it on first use. The
// idempotency key means a refresh or second tab gets the same one.
export async function ensureTicketPayment(reg: Registration): Promise<Stripe.PaymentIntent> {
  if (reg.stripe_payment_intent_id) {
    return stripe.paymentIntents.retrieve(reg.stripe_payment_intent_id);
  }

  const intent = await stripe.paymentIntents.create(
    {
      amount: reg.ticket_cents,
      currency: "usd",
      payment_method_types: ["card"],
      description: "TSN 2027 Second Annual Symposium ticket",
      metadata: {
        registration_id: reg.id,
        attendee: `${reg.first_name} ${reg.last_name}`,
        email: reg.email,
      },
    },
    { idempotencyKey: `symposium-ticket-${reg.id}` },
  );

  const { error } = await createSupabaseAdminClient()
    .from("symposium_registrations")
    .update({ stripe_payment_intent_id: intent.id })
    .eq("id", reg.id);
  // Without the saved id a payment could not be matched, so don't offer one.
  if (error) throw new Error(error.message);
  return intent;
}
