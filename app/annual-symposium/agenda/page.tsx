import Image from "next/image";
import Link from "next/link";
import { Button, Container, Icon } from "@/components/ui";
import { Agenda, agendaParts } from "@/components/events/Agenda";
import { VENUE_NAME } from "@/components/symposium/Journey";
import { annualSymposium } from "@/lib/site";
import { isPastDate } from "@/lib/content";
import styles from "../am.module.css";

export const metadata = { title: "Agenda · TSN Annual Symposium" };

export default function AgendaPage() {
  const past = isPastDate(annualSymposium.isoDate);
  const parts = agendaParts(annualSymposium.schedule);

  return (
    <>
      <section className={`${styles.hero} ${styles.subhero} on-dark`} data-hero>
        <Image
          src="/images/site/annual-meeting/resort/facade.webp"
          alt=""
          fill
          priority
          sizes="100vw"
        />
        <Container className={styles.subInner}>
          <p className={styles.crumb}>
            <Link href="/annual-symposium" className="hover:text-white hover:underline">
              {annualSymposium.title}
            </Link>
          </p>
          <h1 className="mt-3">Agenda</h1>
          <div className={styles.facts}>
            <span>
              <Icon name="calendar" size={17} className="mt-[3px] shrink-0" />
              {annualSymposium.dateLabel}, {annualSymposium.timeLabel}
            </span>
            <span>
              <Icon name="pin" size={17} className="mt-[3px] shrink-0" />
              {VENUE_NAME}, San Antonio
            </span>
          </div>
          <dl className={styles.subFacts}>
            <div>
              <dt>Conference chairman</dt>
              <dd>{annualSymposium.chair}</dd>
            </div>
            <div>
              <dt>Focused agenda</dt>
              <dd>{annualSymposium.focus.join(", ")}</dd>
            </div>
          </dl>
          <div className={styles.ctas}>
            {!past && (
              <Button href="/annual-symposium/register" variant="red" arrow>
                Register
              </Button>
            )}
            <Button href="/annual-symposium" variant="glass">
              Symposium overview
            </Button>
          </div>
        </Container>
      </section>

      {/* #schedule: where "See the full agenda" lands, past the photo */}
      <section id="schedule" className="pt-10 pb-24 md:pt-12">
        <Container>
          <nav className={styles.jump} aria-label="Jump to part of the day">
            {parts.map((p) => (
              <a key={p.id} href={`#${p.id}`}>
                {p.track}
                <span>{p.range}</span>
              </a>
            ))}
          </nav>
          <div className="mt-12">
            <Agenda schedule={annualSymposium.schedule} />
          </div>
          <p className="mt-10 text-[15.5px] text-muted">
            The program may change. Speakers and moderators not shown yet will be added when they
            are confirmed.
          </p>
        </Container>
      </section>
    </>
  );
}
