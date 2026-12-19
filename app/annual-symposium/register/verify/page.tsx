import { redirect } from "next/navigation";
import Link from "next/link";
import { AuthShell, authLink } from "@/components/auth/AuthShell";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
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
    <AuthShell
      eyebrow="Annual Symposium · Member registration"
      title="Verify your email"
      subtitle="One quick step to confirm this TSN membership is yours. Then you will finish your registration."
      footer={
        <p className="text-center text-[15px] text-slate">
          Wrong email?{" "}
          <Link href="/annual-symposium/register" className={authLink}>
            Start over
          </Link>
        </p>
      }
    >
      <ScrollToTop />
      <CodeForm request={request.id} email={request.email} />
    </AuthShell>
  );
}
