import { redirect } from "next/navigation";
import { Button, Container, Icon } from "@/components/ui";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import { TicketPrice } from "@/components/events/TicketPrice";
import { PaymentForm } from "@/app/membership/payment/PaymentForm";
import { publicEnv } from "@/lib/env/public";
import { annualSymposium } from "@/lib/site";
import { ensureTicketPayment } from "@/lib/stripe/ticket";
import type { Profession } from "@/lib/membership";
import { ROLE_LABELS, quote, usd } from "@/lib/symposium";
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
    <Container className="py-14 lg:py-20">
      <ScrollToTop />
      <div className="mx-auto max-w-lg">
        <div className="mb-8 text-center">
          <h1 className="font-serif text-[clamp(1.9rem,3vw,2.4rem)] font-bold leading-tight tracking-[-0.015em] text-navy">
            Pay for your ticket
          </h1>
          <p className="mx-auto mt-3 text-[16px] leading-relaxed text-slate">
            {annualSymposium.title}, {annualSymposium.dateLabel}
          </p>
        </div>

        {!intent?.client_secret ? (
          <div className="card p-7 text-center">
            <p className="text-[16px] text-ink">This email is already registered for the symposium.</p>
            <div className="mt-5">
              <Button href="/annual-symposium">Back to the symposium</Button>
            </div>
          </div>
        ) : (
          <>
            <div className="card flex items-center justify-between gap-4 px-6 py-5 sm:px-7">
              <div>
                <div className="text-[16px] font-semibold text-navy">
                  Symposium ticket{reg.membership_choice === "member" && " (member discount)"}
                </div>
                <div className="mt-0.5 text-[14px] text-slate">{ROLE_LABELS[reg.role]}</div>
              </div>
              <div className="text-right text-[22px] font-bold text-navy">
                <TicketPrice
                  regularCents={quote(reg.role as Profession, "non_member").ticketCents}
                  cents={reg.ticket_cents}
                />
              </div>
            </div>

            <div className="card mt-6 p-6 sm:p-7">
              <PaymentForm
                clientSecret={intent.client_secret}
                returnUrl={`${publicEnv.NEXT_PUBLIC_SITE_URL}${confirmation}`}
                label={`Pay ${usd(reg.ticket_cents)}`}
              />
              <p className="mt-5 text-[14px] leading-relaxed text-slate">
                This is a one-time charge. Your card will not be charged again.
              </p>
            </div>

            <div className="mt-6 flex items-center justify-center gap-2 text-[14px] text-slate">
              <Icon name="lock" size={15} className="text-navy" />
              <span>Secured by Stripe</span>
            </div>
          </>
        )}
      </div>
    </Container>
  );
}
