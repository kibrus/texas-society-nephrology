import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader, Container } from "@/components/ui";
import { getSessionContext } from "@/lib/auth";
import { publicEnv } from "@/lib/env/public";
import { createCardSetupSecret, currentCard } from "@/lib/stripe/card";
import { CardForm } from "./CardForm";

export const metadata = { title: "Update payment card · TSN" };

// Creates a Stripe SetupIntent per request; must never be cached.
export const dynamic = "force-dynamic";

function formatDate(date: string | null) {
  if (!date) return null;
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default async function CardPage() {
  const { user, profile } = await getSessionContext();
  if (!user) redirect("/sign-in");
  if (!profile) redirect("/join");
  // A card only matters for a membership that renews. Lapsed members pay with a
  // card on the renew page instead.
  if (profile.membership_status === "pending_payment") redirect("/membership/payment");
  if (profile.membership_status !== "active") redirect("/member/renew");
  if (!profile.stripe_subscription_id || !profile.stripe_customer_id) redirect("/member");

  const [card, clientSecret] = await Promise.all([
    currentCard(profile).catch(() => null),
    createCardSetupSecret(profile).catch(() => null),
  ]);
  const renewsOn = formatDate(profile.dues_paid_until);

  return (
    <>
      <PageHeader eyebrow="My account" title="Update payment card" />
      <section className="pt-14 pb-4 md:pt-16">
        <Container>
          <div className="max-w-lg">
            <div className="card p-7 sm:p-8">
              <div className="text-[13.5px] font-semibold text-muted">Card on file</div>
              <div className="mt-1 text-[17px] font-semibold text-ink">
                {card
                  ? `${card.brand} ending in ${card.last4}, expires ${String(card.expMonth).padStart(2, "0")}/${card.expYear}`
                  : "No card on file"}
              </div>
              <p className="mt-4 text-[16px] leading-[1.65] text-slate">
                {profile.cancel_at_period_end
                  ? "Automatic renewal is off, so this card will not be charged."
                  : renewsOn
                    ? `Your membership renews automatically on ${renewsOn}. Enter a new card below and it will be used for that renewal and future ones. You will not be charged today.`
                    : "Enter a new card below and it will be used for future renewals. You will not be charged today."}
              </p>

              <div className="mt-7 border-t border-line pt-7">
                {clientSecret ? (
                  <CardForm
                    clientSecret={clientSecret}
                    returnUrl={`${publicEnv.NEXT_PUBLIC_SITE_URL}/member/card/return`}
                  />
                ) : (
                  <p role="alert" className="text-[16px] leading-[1.65] text-[#b42318]">
                    We could not open the card form. Please try again in a moment.
                  </p>
                )}
              </div>
            </div>
            <div className="mt-8">
              <Link href="/member" className="link">
                <span aria-hidden="true">←</span>
                Back to my account
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
