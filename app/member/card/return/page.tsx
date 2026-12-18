import { redirect } from "next/navigation";
import { Button, Container } from "@/components/ui";
import { getSessionContext } from "@/lib/auth";
import { applyCardFromSetupIntent } from "@/lib/stripe/card";

export const metadata = { title: "Payment card · TSN" };

// Reads the SetupIntent per request; never cached.
export const dynamic = "force-dynamic";

type Search = { [key: string]: string | string[] | undefined };

export default async function CardReturnPage({ searchParams }: { searchParams: Search }) {
  const { user, profile } = await getSessionContext();
  if (!user) redirect("/sign-in");
  if (!profile) redirect("/join");

  const param = searchParams.setup_intent;
  const setupIntentId = Array.isArray(param) ? param[0] : param;

  // The new card only counts once it is on the subscription, so that happens
  // here (server-side, checked against this member) before we say it's saved.
  let card = null;
  if (setupIntentId) {
    try {
      card = await applyCardFromSetupIntent(profile, setupIntentId);
    } catch (e) {
      console.error("[card] could not apply new card:", (e as Error).message);
    }
  }

  return (
    <div>
      <Container className="py-16 lg:py-24">
        <div className="mx-auto max-w-md">
          {card ? (
            <div role="status" className="card p-8 text-center sm:p-10">
              <h1 className="font-serif text-[26px] font-bold leading-tight text-navy">
                Your card is updated
              </h1>
              <p className="mt-3 text-[16px] leading-[1.65] text-slate">
                {card.brand} ending in {card.last4} will be used for your next
                membership renewal. You were not charged today.
              </p>
              <div className="mt-7">
                <Button href="/member" arrow>
                  Back to my account
                </Button>
              </div>
            </div>
          ) : (
            <div role="alert" className="card p-8 text-center sm:p-10">
              <h1 className="font-serif text-[26px] font-bold leading-tight text-navy">
                Your card was not updated
              </h1>
              <p className="mt-3 text-[16px] leading-[1.65] text-slate">
                We could not save the new card, so your previous card is still
                on file. Please try again.
              </p>
              <div className="mt-7">
                <Button href="/member/card" arrow>
                  Try again
                </Button>
              </div>
            </div>
          )}
        </div>
      </Container>
    </div>
  );
}
