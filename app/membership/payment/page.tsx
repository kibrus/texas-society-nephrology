import { redirect } from "next/navigation";
import { Container, Icon } from "@/components/ui";
import { TicketPrice } from "@/components/events/TicketPrice";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import { getSessionContext } from "@/lib/auth";
import { ensurePaymentClientSecret } from "@/lib/stripe/subscription";
import { publicEnv } from "@/lib/env/public";
import { TIER_OPTIONS, type Profession, type Tier } from "@/lib/membership";
import { DUES_CENTS, quote, usd } from "@/lib/symposium";
import { getPendingJoinRegistration } from "@/lib/symposium-registrations";
import { PaymentForm } from "./PaymentForm";
import { removeTicket } from "./actions";

export const metadata = { title: "Complete payment · TSN" };

// Creates/reads a Stripe subscription per request; must never be cached.
export const dynamic = "force-dynamic";

export default async function PaymentPage() {
  const { user, profile } = await getSessionContext();
  if (!user) redirect("/sign-in");
  if (!profile) redirect("/join");
  if (profile.membership_status === "active") redirect("/member");

  // Set when they chose "Join TSN" on the symposium form: pay both at once.
  const registration = await getPendingJoinRegistration({ userId: profile.id });
  const result = await ensurePaymentClientSecret(profile, registration);
  if ("alreadyActive" in result) redirect("/member");

  const tier = TIER_OPTIONS.find((t) => t.value === profile.tier);
  const duesCents = DUES_CENTS[profile.tier as Tier];
  const returnUrl = `${publicEnv.NEXT_PUBLIC_SITE_URL}/membership/payment/return`;

  return (
    <div>
      <ScrollToTop />
      <Container className="py-14 lg:py-20">
        <div className="mx-auto max-w-lg">
          {/* Heading */}
          <div className="mb-8 text-center">
            <div className="mb-3 text-[14px] font-semibold text-navy">
              Membership · Step 3 of 3
            </div>
            <h1 className="font-serif text-[clamp(1.9rem,3vw,2.4rem)] font-bold leading-tight tracking-[-0.015em] text-navy">
              Complete your payment
            </h1>
            <p className="mx-auto mt-3 max-w-sm text-[16px] leading-relaxed text-slate">
              {registration
                ? "Enter your card details to activate your TSN membership and register for the 2027 Annual Symposium."
                : "Enter your card details to activate your TSN membership."}
            </p>
          </div>

          {/* Order summary */}
          <div className="card">
            <div className="flex items-center justify-between gap-4 px-6 py-5 sm:px-7">
              <div>
                <div className="text-[14px] text-slate">Membership tier</div>
                <div className="mt-0.5 font-serif text-[20px] font-bold text-navy">
                  {tier?.label ?? profile.tier}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[22px] font-bold text-navy">
                  {tier?.priceLabel}
                </div>
                <div className="text-[14px] text-slate">per year</div>
              </div>
            </div>
            {registration && (
              <>
                <div className="flex items-center justify-between gap-4 border-t border-line px-6 py-5 sm:px-7">
                  <div>
                    <div className="text-[16px] font-semibold text-navy">2027 Annual Symposium ticket</div>
                    <div className="text-[14px] text-slate">Member discount, one-time</div>
                  </div>
                  <div className="text-right text-[22px] font-bold text-navy">
                    <TicketPrice
                      regularCents={quote(registration.role as Profession, "non_member").ticketCents}
                      cents={registration.ticket_cents}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-line px-6 py-5 sm:px-7">
                  <div className="text-[16px] font-semibold text-navy">Total today</div>
                  <div className="text-[24px] font-bold text-navy">
                    {usd(duesCents + registration.ticket_cents)}
                  </div>
                </div>
                <form
                  action={removeTicket}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-6 py-3.5 text-[14px] text-slate sm:px-7"
                >
                  <span>Not coming to the symposium?</span>
                  <button
                    type="submit"
                    className="font-semibold text-navy underline decoration-navy/30 underline-offset-4 hover:decoration-navy"
                  >
                    Pay for membership only ({usd(duesCents)})
                  </button>
                </form>
              </>
            )}
            <div className="flex items-start gap-2.5 border-t border-line bg-surface-2 px-6 py-3.5 sm:px-7">
              <Icon name="clock" size={16} className="mt-0.5 flex-shrink-0 text-navy" />
              <span className="text-[14px] text-slate">
                {registration ? `Membership renews automatically each year at ${usd(duesCents)}.` : "Renews automatically each year."} Cancel anytime from your account.
              </span>
            </div>
          </div>

          {/* Payment */}
          <div className="card mt-6 p-6 sm:p-7">
            {"error" in result ? (
              <div
                role="alert"
                className="rounded-[10px] border border-[#fecdca] bg-[#fef3f2] p-5"
              >
                <p className="text-[15px] text-[#b42318]">
                  {result.error} If this keeps happening, please contact us.
                </p>
              </div>
            ) : (
              <>
                <PaymentForm
                  clientSecret={result.clientSecret}
                  returnUrl={returnUrl}
                  label={registration ? `Pay ${usd(duesCents + registration.ticket_cents)}` : undefined}
                />
                <p className="mt-5 text-[14px] leading-relaxed text-slate">
                  By providing your card information, you allow Texas Society of
                  Nephrology to charge your card for the amount above and
                  to automatically renew your membership each year until you
                  cancel. You can cancel automatic renewal anytime from your
                  account.
                </p>
              </>
            )}
          </div>

          {/* Trust footer */}
          <div className="mt-6 flex items-center justify-center gap-2 text-[14px] text-slate">
            <Icon name="lock" size={15} className="text-navy" />
            <span>
              Secured by{" "}
              <a
                href="https://stripe.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-navy underline decoration-navy/30 underline-offset-4 hover:decoration-navy"
              >
                Stripe
              </a>
            </span>
          </div>
        </div>
      </Container>
    </div>
  );
}
