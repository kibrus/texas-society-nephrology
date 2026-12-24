import { redirect } from "next/navigation";
import { Button, Icon } from "@/components/ui";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import {
  JOURNEY_STEPS,
  JourneyGrid,
  JourneyPanel,
  JourneyShell,
  Steps,
  Summary,
} from "@/components/symposium/Journey";
import { PaymentForm } from "@/app/membership/payment/PaymentForm";
import { publicEnv } from "@/lib/env/public";
import { ensureTicketPayment } from "@/lib/stripe/ticket";
import { ROLE_LABELS, usd } from "@/lib/symposium";
import { getRegistration, hasPaidRegistration } from "@/lib/symposium-registrations";

export const metadata = {
  title: "Symposium payment · TSN",
  robots: { index: false },
};

// Creates/reads a Stripe PaymentIntent per request; must never be cached.
export const dynamic = "force-dynamic";

export default async function SymposiumPaymentPage({
  searchParams,
}: {
  searchParams: { registration?: string | string[] };
}) {
  const id = [searchParams.registration].flat()[0];
  const reg = await getRegistration(id);
  if (!reg) redirect("/annual-symposium/register");
  // "Join TSN" pays ticket and dues together on the membership payment page.
  if (reg.membership_choice === "join") redirect("/membership/payment");

  const confirmation = `/annual-symposium/register/confirmation?registration=${reg.id}`;
  if (reg.status !== "pending") redirect(confirmation);

  const alreadyRegistered = await hasPaidRegistration(reg.email);
  const intent = alreadyRegistered ? null : await ensureTicketPayment(reg);
  if (intent && ["succeeded", "processing"].includes(intent.status)) redirect(confirmation);

  return (
    <JourneyShell
      title="Pay for your ticket"
      intro="Check your registration, then pay by card."
      steps={<Steps steps={JOURNEY_STEPS} current={2} />}
    >
      <ScrollToTop />
      {!intent?.client_secret ? (
        <JourneyPanel single>
          <p className="text-[17px] text-ink">This email is already registered for the symposium.</p>
          <div className="mt-6">
            <Button href="/annual-symposium">Back to the symposium</Button>
          </div>
        </JourneyPanel>
      ) : (
        <JourneyGrid>
          <JourneyPanel>
            <h2 className="font-serif text-[1.35rem] font-bold leading-snug text-navy">Card details</h2>
            <p className="mb-6 mt-2 text-[15.5px] text-slate">
              Registering as {reg.first_name} {reg.last_name}, {reg.email}.
            </p>
            <PaymentForm
              clientSecret={intent.client_secret}
              returnUrl={`${publicEnv.NEXT_PUBLIC_SITE_URL}${confirmation}`}
              label={`Pay ${usd(reg.ticket_cents)}`}
            />
            <p className="mt-5 text-[14px] leading-relaxed text-slate">
              This is a one-time charge. Your card will not be charged again.
            </p>
            <div className="mt-5 flex items-center gap-2 border-t border-line pt-5 text-[14px] text-slate">
              <Icon name="lock" size={15} className="text-navy" />
              <span>Secured by Stripe</span>
            </div>
          </JourneyPanel>
          <Summary
            ticket={ROLE_LABELS[reg.role] ?? reg.role}
            note={reg.membership_choice === "member" ? "TSN member rate" : "Non-member rate"}
            total={usd(reg.ticket_cents)}
            foot="One-time payment."
          />
        </JourneyGrid>
      )}
    </JourneyShell>
  );
}
