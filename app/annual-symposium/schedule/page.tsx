import Link from "next/link";
import { ArrowLink, Container, PageHeader, Status } from "@/components/ui";
import { annualSymposium } from "@/lib/site";
import { isPastDate } from "@/lib/content";
import { Agenda } from "@/components/events/Agenda";

export const metadata = { title: "Schedule · TSN Annual Symposium" };

export default function SchedulePage() {
  const past = isPastDate(annualSymposium.isoDate);

  return (
    <>
      <PageHeader
        eyebrow={<Link href="/annual-symposium">Annual Symposium</Link>}
        title="Schedule"
        intro={`${annualSymposium.dateLabel} · ${annualSymposium.timeLabel} · ${annualSymposium.location}`}
        image="/images/site/annual-meeting/hero.webp"
      >
        {past && (
          <div className="fade-up mt-6" style={{ animationDelay: ".24s" }}>
            <Status tone="past" className="!text-white/80">
              Past event
            </Status>
          </div>
        )}
      </PageHeader>

      <section className="pad">
        <Container>
          <div>
            <h2 className="h-display rv">{annualSymposium.title}</h2>

            {annualSymposium.schedule.length === 0 ? (
              <p className="rv mt-6 text-[17.5px] leading-relaxed text-slate">
                Program and details coming soon.
              </p>
            ) : (
            <div className="mt-10 max-w-4xl">
              <Agenda schedule={annualSymposium.schedule} />
            </div>
            )}

            <div className="rv mt-10 flex flex-wrap gap-x-8 gap-y-3">
              <ArrowLink href="/annual-symposium">Annual Symposium overview</ArrowLink>
              <ArrowLink href="/annual-symposium/abstracts">Call for abstracts</ArrowLink>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
