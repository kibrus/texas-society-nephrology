import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader, Container } from "@/components/ui";
import { getSessionContext } from "@/lib/auth";
import { ChangeEmailForm } from "./ChangeEmailForm";

export const metadata = { title: "Change email · TSN" };

// Reads auth state per request.
export const dynamic = "force-dynamic";

export default async function ChangeEmailPage() {
  const { user, profile } = await getSessionContext();
  if (!user) redirect("/sign-in");
  if (!profile) redirect("/join");

  return (
    <>
      <PageHeader
        eyebrow="Account security"
        title="Change email"
        intro="We will send a code to your new address to confirm it is yours. Nothing changes until you enter the code."
      />
      <section className="pt-14 pb-4 md:pt-16">
        <Container>
          <div className="mx-auto max-w-md">
            <Link href="/member" className="link mb-6">
              <span aria-hidden="true">←</span>
              Back to my account
            </Link>
            <div className="card p-7 md:p-8">
              <ChangeEmailForm currentEmail={profile.email} />
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
