import { redirect } from "next/navigation";
import { Button, Container, Icon } from "@/components/ui";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import { archiveLater } from "@/lib/archive";
import { stripe } from "@/lib/stripe/server";
import { annualSymposium } from "@/lib/site";
import { completeTicketPayment, getRegistration } from "@/lib/symposium-registrations";

export const metadata = {
  title: "Symposium registration · TSN",
  robots: { index: false },
};

// Checks the payment with Stripe per request; never cached.
export const dynamic = "force-dynamic";

export default async function ConfirmationPage({
  searchParams,
}: {
  searchParams: { registration?: string | string[] };
}) {
  let reg = await getRegistration([searchParams.registration].flat()[0]);
  if (!reg) redirect("/annual-symposium/register");

  // The webhook normally marks the ticket paid, but the visitor can get here
  // first. Ask Stripe directly; completing twice is harmless.
  let processing = false;
  if (reg.status === "pending" && reg.stripe_payment_intent_id) {
    const intent = await stripe.paymentIntents.retrieve(reg.stripe_payment_intent_id);
    const completed = await completeTicketPayment(intent);
    if (completed) {
      reg = completed;
      archiveLater({ registrationId: reg.id });
    }
    // "succeeded" only matters here if it could not be completed yet; never tell
    // someone who paid that they were not charged.
    processing = intent.status === "processing" || intent.status === "succeeded";
  }

  const registered = reg.status === "paid" || reg.status === "duplicate";

  return (
    <Container className="py-16 lg:py-24">
      <ScrollToTop />
      <div className="card mx-auto max-w-md p-8 text-center sm:p-10">
        {registered ? (
          <div role="status">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-navy text-white">
              <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true" className="success-check">
                <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h1 className="font-serif text-[clamp(1.6rem,2.4vw,2rem)] font-bold leading-tight text-navy">
              You are registered for the symposium.
            </h1>
            <p className="mt-3 text-[16px] leading-relaxed text-slate">More details will be shared soon.</p>
            <p className="mt-4 text-[15px] leading-relaxed text-slate">
              {annualSymposium.dateLabel}. We sent a confirmation to your email.
            </p>
          </div>
        ) : (
          <div role="status">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-line bg-surface-2 text-navy">
              <Icon name="clock" size={26} />
            </div>
            <h1 className="font-serif text-[clamp(1.6rem,2.4vw,2rem)] font-bold leading-tight text-navy">
              {processing ? "Your payment is processing" : "Payment not completed"}
            </h1>
            <p className="mt-3 text-[16px] leading-relaxed text-slate">
              {processing
                ? "We will email your confirmation as soon as it goes through."
                : "You were not charged. You can try again to finish your registration."}
            </p>
          </div>
        )}
        <div className="mt-7">
          {registered || processing ? (
            <Button href="/annual-symposium" className="w-full">
              Back to the symposium
            </Button>
          ) : (
            <Button href={`/annual-symposium/register/payment?registration=${reg.id}`} arrow className="w-full">
              Return to payment
            </Button>
          )}
        </div>
      </div>
    </Container>
  );
}
