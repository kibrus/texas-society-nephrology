"use client";

import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { publicEnv } from "@/lib/env/public";
import { elementsAppearance } from "@/app/membership/payment/PaymentForm";

const stripePromise = loadStripe(publicEnv.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);

function Form({ returnUrl }: { returnUrl: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    setError(undefined);

    // Verifies and saves the card; no charge. Cards that need a bank check are
    // redirected by Stripe to returnUrl; others finish here and we go there
    // ourselves, so the same page puts the new card on the membership.
    const { error, setupIntent } = await stripe.confirmSetup({
      elements,
      confirmParams: { return_url: returnUrl },
      redirect: "if_required",
    });

    if (error) {
      setError(error.message ?? "Your card could not be saved. Please try again.");
      setSubmitting(false);
      return;
    }
    window.location.assign(
      `${returnUrl}?setup_intent=${encodeURIComponent(setupIntent.id)}`,
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <PaymentElement
        options={{
          layout: { type: "tabs", defaultCollapsed: false },
          wallets: { applePay: "never", googlePay: "never", link: "never" },
        }}
      />
      {error && (
        <p
          role="alert"
          className="flex items-start gap-2.5 rounded-[10px] border border-[#fecdca] bg-[#fef3f2] px-4 py-3 text-[15px] leading-snug text-[#b42318]"
        >
          <span
            aria-hidden
            className="mt-[7px] h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#b42318]"
          />
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={!stripe || submitting}
        aria-disabled={!stripe || submitting}
        className="btn btn-navy w-full"
      >
        {submitting ? "Saving..." : "Save new card"}
      </button>
    </form>
  );
}

export function CardForm({
  clientSecret,
  returnUrl,
}: {
  clientSecret: string;
  returnUrl: string;
}) {
  return (
    <Elements
      stripe={stripePromise}
      options={{ clientSecret, appearance: elementsAppearance }}
    >
      <Form returnUrl={returnUrl} />
    </Elements>
  );
}
