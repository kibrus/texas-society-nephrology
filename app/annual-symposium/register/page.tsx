import { Status } from "@/components/ui";
import {
  GUEST_STEPS,
  JOURNEY_STEPS,
  JourneyPanel,
  JourneyShell,
  Steps,
} from "@/components/symposium/Journey";
import { annualSymposium } from "@/lib/site";
import { isPastDate } from "@/lib/content";
import { CODE_TICKETS, PAID_TICKETS, type TicketCard } from "@/lib/symposium";
import { RegistrationForm } from "./RegistrationForm";
import { TicketCards } from "./TicketCards";

export const metadata = { title: "Register · TSN Annual Symposium" };

const TICKETS = [...PAID_TICKETS, ...CODE_TICKETS].map((t) => t.id as TicketCard);

// Step 1 (no ticket yet): the ticket cards. Step 2 (?ticket=...): the form.
export default function RegisterPage({
  searchParams,
}: {
  searchParams: { ticket?: string | string[] };
}) {
  const past = isPastDate(annualSymposium.isoDate);
  const asked = [searchParams.ticket].flat()[0];
  const ticket = TICKETS.find((t) => t === asked);

  if (past) {
    return (
      <JourneyShell title="Register for the symposium" facts>
        <JourneyPanel single>
          <Status tone="past">Past event</Status>
          <p className="mt-3 text-[17px] text-slate">
            Registration is closed. This event took place on {annualSymposium.dateLabel}.
          </p>
        </JourneyPanel>
      </JourneyShell>
    );
  }

  if (!ticket) {
    return (
      <JourneyShell
        title="Register for the symposium"
        intro="Choose the ticket that fits you."
        facts
        steps={<Steps steps={JOURNEY_STEPS} current={0} />}
      >
        <TicketCards />
      </JourneyShell>
    );
  }

  const code = CODE_TICKETS.some((t) => t.id === ticket);
  return (
    <JourneyShell
      title="Your details"
      intro={
        code
          ? "Enter your registration code, then tell us who is attending."
          : "Tell us who is attending. Payment comes next."
      }
      steps={<Steps steps={code ? GUEST_STEPS : JOURNEY_STEPS} current={1} />}
    >
      {/* key: a different ticket starts the form fresh */}
      <RegistrationForm key={ticket} initialTicket={ticket} />
    </JourneyShell>
  );
}
