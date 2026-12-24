import { Status } from "@/components/ui";
import {
  JOURNEY_STEPS,
  JourneyPanel,
  JourneyShell,
  Steps,
} from "@/components/symposium/Journey";
import { annualSymposium } from "@/lib/site";
import { isPastDate } from "@/lib/content";
import { RegistrationForm } from "./RegistrationForm";

export const metadata = { title: "Register · TSN Annual Symposium" };

export default function RegisterPage() {
  const past = isPastDate(annualSymposium.isoDate);

  return (
    <JourneyShell
      title="Register for the symposium"
      facts
      steps={past ? undefined : <Steps steps={JOURNEY_STEPS} current={0} />}
    >
      {past ? (
        <JourneyPanel single>
          <Status tone="past">Past event</Status>
          <p className="mt-3 text-[17px] text-slate">
            Registration is closed. This event took place on {annualSymposium.dateLabel}.
          </p>
        </JourneyPanel>
      ) : (
        <RegistrationForm />
      )}
    </JourneyShell>
  );
}
