import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Unsubscribe",
  robots: { index: false, follow: false },
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Props = { searchParams: { t?: string; status?: string } };

// Landing page for the Unsubscribe link at the bottom of TSN emails. Opening
// the page does nothing on its own (link scanners open every link); the person
// confirms with the button, which POSTs to /api/unsubscribe.
export default function UnsubscribePage({ searchParams }: Props) {
  const token = searchParams.t ?? "";
  const status = searchParams.status;

  let title = "Unsubscribe from TSN emails";
  let body: React.ReactNode;

  if (status === "done") {
    title = "You're unsubscribed";
    body = (
      <>
        <p>You won&apos;t receive TSN announcement emails anymore.</p>
        <p className="mt-3">
          If you&apos;re a TSN member, your membership is not affected. You&apos;ll still get emails about your
          account, such as receipts and renewal notices. Changed your mind? Sign up again any time with the
          &ldquo;Stay Informed&rdquo; box at the bottom of our website.
        </p>
      </>
    );
  } else if (status === "invalid" || !UUID_RE.test(token)) {
    title = "This link isn't valid";
    body = (
      <p>
        We couldn&apos;t find that subscription. Please use the Unsubscribe link from a recent TSN email, or
        contact us at{" "}
        <a className="underline" href="mailto:contact@txsocietyofnephrology.org">
          contact@txsocietyofnephrology.org
        </a>
        .
      </p>
    );
  } else {
    body = (
      <>
        {status === "error" && (
          <p className="mb-4 font-semibold text-red-700">Something went wrong. Please try again.</p>
        )}
        <p>Click the button below and we&apos;ll stop sending you TSN announcement emails.</p>
        <form method="post" action={`/api/unsubscribe?t=${token}&from=page`} className="mt-6">
          <button type="submit" className="btn btn-navy">
            Unsubscribe
          </button>
        </form>
      </>
    );
  }

  return (
    <section className="py-20 sm:py-28">
      <div className="mx-auto max-w-xl px-4 sm:px-6">
        <div className="card p-8 sm:p-10">
          <h1 className="font-serif text-3xl text-navy">{title}</h1>
          <div className="mt-4 text-[17px] leading-relaxed text-ink">{body}</div>
          <p className="mt-8 text-sm">
            <Link href="/" className="underline">
              Back to the TSN website
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
