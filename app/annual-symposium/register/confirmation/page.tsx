import { redirect } from "next/navigation";
import { Button, Icon } from "@/components/ui";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import { HotelSummary } from "@/components/symposium/HotelBooking";
import {
  GUEST_STEPS,
  JOURNEY_STEPS,
  JourneyGrid,
  JourneyPanel,
  JourneyShell,
  Steps,
  Summary,
  VENUE_NAME,
  journeyStyles as j,
} from "@/components/symposium/Journey";
import { archiveLater } from "@/lib/archive";
import { stripe } from "@/lib/stripe/server";
import { annualSymposium } from "@/lib/site";
import { guestLabel, roleLabel, usd } from "@/lib/symposium";
import { completeTicketPayment, getRegistration } from "@/lib/symposium-registrations";

export const metadata = {
  title: "Symposium registration · TSN",
  robots: { index: false },
};

// Checks the payment with Stripe per request; never cached.
export const dynamic = "force-dynamic";

// "8:45 AM – 5:00 PM" on isoDate, as Google Calendar wants it: local times
// plus the time zone, so it stays right whatever the visitor's own zone is.
function calendarUrl(): string {
  const stamp = (t: string) => {
    const m = t.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!m) return null;
    const h = (Number(m[1]) % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0);
    return `${annualSymposium.isoDate.replace(/-/g, "")}T${String(h).padStart(2, "0")}${m[2]}00`;
  };
  const [start, end] = annualSymposium.timeLabel.split("–").map((t) => stamp(t));
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: annualSymposium.fullTitle.replace(" – ", " "),
    location: annualSymposium.location,
    ctz: "America/Chicago",
  });
  if (start && end) params.set("dates", `${start}/${end}`);
  return `https://calendar.google.com/calendar/render?${params}`;
}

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
  const guest = guestLabel(reg.registration_type, reg.guest_of);
  const free = reg.ticket_cents === 0;
  const steps = guest ? GUEST_STEPS : JOURNEY_STEPS;

  const summary = (
    <Summary
      ticket={roleLabel(reg)}
      note={guest || (reg.membership_choice === "non_member" ? "Non-member rate" : "TSN member rate")}
      total={usd(reg.ticket_cents)}
      foot={
        !registered
          ? undefined
          : guest
            ? "Complimentary registration. No payment required."
            : free
              ? "No payment required."
              : "Payment received."
      }
    />
  );

  if (!registered) {
    return (
      <JourneyShell
        title={processing ? "Your payment is processing" : "Payment not completed"}
        intro={
          processing
            ? "We will email your confirmation as soon as it goes through."
            : "You were not charged. You can try again to finish your registration."
        }
        steps={<Steps steps={steps} current={steps.length - 2} />}
      >
        <ScrollToTop />
        <JourneyGrid>
          <JourneyPanel>
            <div role="status" className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-navy">
                <Icon name="clock" size={24} />
              </span>
              <p className="text-[17px] leading-relaxed text-ink">
                {processing
                  ? "Your bank is still confirming the payment. You can close this page; nothing more is needed from you."
                  : "Your registration is saved. It is complete once the ticket is paid."}
              </p>
            </div>
            <div className="mt-7">
              {processing ? (
                <Button href="/annual-symposium">Back to the symposium</Button>
              ) : (
                <Button
                  href={`/annual-symposium/register/payment?registration=${reg.id}`}
                  variant="red"
                  arrow
                >
                  Return to payment
                </Button>
              )}
            </div>
          </JourneyPanel>
          {summary}
        </JourneyGrid>
      </JourneyShell>
    );
  }

  return (
    <JourneyShell
      title={guest ? "Thank you for your support" : "Thank you for registering"}
      intro={`We look forward to welcoming you to ${VENUE_NAME}.`}
      steps={<Steps steps={steps} current={steps.length} />}
    >
      <ScrollToTop />
      <JourneyGrid>
        <JourneyPanel>
          <div role="status" className={j.done}>
            <span className={j.doneIcon}>
              <Icon name="check" size={26} />
            </span>
            <div>
              <h2 className="font-serif text-[1.5rem] font-bold leading-snug text-navy">
                You are registered, {reg.first_name}.
              </h2>
              <p className="mt-1 text-[15.5px] text-slate">
                Confirmation number {reg.id.slice(0, 8).toUpperCase()}
              </p>
            </div>
          </div>

          <dl className="mt-8 grid gap-5 border-t border-line pt-7 text-[16px] sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <Icon name="calendar" size={20} className="mt-[2px] shrink-0 text-navy" />
              <div>
                <dt className="text-[14px] font-semibold text-muted">When</dt>
                <dd className="mt-0.5 font-semibold text-ink">{annualSymposium.dateLabel}</dd>
                <dd className="text-slate">{annualSymposium.timeLabel} Central</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Icon name="pin" size={20} className="mt-[2px] shrink-0 text-navy" />
              <div>
                <dt className="text-[14px] font-semibold text-muted">Where</dt>
                <dd className="mt-0.5 font-semibold text-ink">{VENUE_NAME}</dd>
                <dd className="text-slate">
                  {annualSymposium.location.split(",").slice(1).join(",").trim()}
                </dd>
              </div>
            </div>
          </dl>

          <div className="mt-7 rounded-[14px] border border-line bg-surface-2 p-5">
            <p className="flex items-start gap-3 text-[15.5px] leading-relaxed text-ink">
              <Icon name="mail" size={19} className="mt-[3px] shrink-0 text-navy" />
              <span>
                We sent your confirmation{free ? "" : " and receipt"} to{" "}
                <span className="break-words font-semibold">{reg.email}</span>. More details will be
                shared soon.
              </span>
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/annual-symposium" variant="outline" arrow>
              Back to the symposium
            </Button>
            <Button href={calendarUrl()} variant="outline">
              <Icon name="calendar" size={17} /> Add to Google Calendar
            </Button>
          </div>

          <div className="mt-9 border-t border-line pt-8">
            <HotelSummary />
          </div>
        </JourneyPanel>
        {summary}
      </JourneyGrid>
    </JourneyShell>
  );
}
