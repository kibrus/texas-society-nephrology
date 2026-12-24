import { redirect } from "next/navigation";
import Link from "next/link";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import {
  JOURNEY_STEPS,
  JourneyPanel,
  JourneyShell,
  Steps,
} from "@/components/symposium/Journey";
import { getMemberCheck } from "@/lib/symposium-verify";
import { CodeForm } from "./CodeForm";

export const metadata = {
  title: "Verify your email · TSN Annual Symposium",
  robots: { index: false },
};

export const dynamic = "force-dynamic";

// Step between the registration form and payment for "I'm already a TSN
// member" when the person is not signed in as that member.
export default async function SymposiumVerifyPage({
  searchParams,
}: {
  searchParams: { request?: string | string[] };
}) {
  const request = await getMemberCheck([searchParams.request].flat()[0]);
  if (!request) redirect("/annual-symposium/register");

  return (
    <JourneyShell
      title="Verify your email"
      intro="One quick step to confirm this TSN membership is yours. Then you will finish your registration."
      steps={<Steps steps={JOURNEY_STEPS} current={1} />}
    >
      <ScrollToTop />
      <JourneyPanel single>
        <CodeForm request={request.id} email={request.email} />
        <p className="mt-6 border-t border-line pt-5 text-[15px] text-slate">
          Wrong email?{" "}
          <Link
            href="/annual-symposium/register"
            className="font-semibold text-navy underline underline-offset-4"
          >
            Start over
          </Link>
        </p>
      </JourneyPanel>
    </JourneyShell>
  );
}
