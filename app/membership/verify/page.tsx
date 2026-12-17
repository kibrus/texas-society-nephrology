import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { AuthShell, authLink } from "@/components/auth/AuthShell";
import { getPendingJoinRegistration } from "@/lib/symposium-registrations";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import { SIGNUP_EMAIL_COOKIE } from "../signup-shared";
import { VerifyForm } from "./VerifyForm";

export const metadata = { title: "Verify your email · TSN" };

// Depends on the signup cookie set by /join.
export const dynamic = "force-dynamic";

export default async function VerifyPage() {
  const email = cookies().get(SIGNUP_EMAIL_COOKIE)?.value;
  if (!email) redirect("/join");
  const registration = await getPendingJoinRegistration({ email });

  return (
    <AuthShell
      eyebrow="Membership · Step 2 of 3"
      title="Verify your email"
      subtitle={
        registration
          ? "One quick step to confirm it's really you, then you'll pay for your membership and symposium ticket together."
          : "One quick step to confirm it's really you, then you'll complete payment."
      }
      footer={
        <p className="text-center text-[15px] text-slate">
          Wrong email?{" "}
          <Link href={registration ? "/annual-symposium/register" : "/join"} className={authLink}>
            Start over
          </Link>
        </p>
      }
    >
      <ScrollToTop />
      <VerifyForm email={email} />
    </AuthShell>
  );
}
