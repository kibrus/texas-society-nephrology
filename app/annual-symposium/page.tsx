import Image from "next/image";
import Link from "next/link";
import { ArrowLink, Button, Container, Icon, Status } from "@/components/ui";
import { Agenda } from "@/components/events/Agenda";
import { annualSymposium, callForAbstracts } from "@/lib/site";
import { isPastDate } from "@/lib/content";
import { programHighlights, splitSession, startTime } from "./program";
import styles from "./am.module.css";

export const metadata = { title: "Annual Symposium · TSN" };

// Resort photos for the "Bring your spouse" section. Only add photos of the
// venue itself that TSN has permission to use (e.g. supplied by the resort);
// the photo grid appears once there is at least one.
const PHOTOS: { src: string; alt: string; caption: string; area: "a" | "b" | "c" | "d" | "e"; sizes: string }[] = [];

export default function AnnualSymposiumPage() {
  const past = isPastDate(annualSymposium.isoDate);
  const hasSchedule = annualSymposium.schedule.length > 0;
  const highlights = programHighlights();

  return (
    <>
      {/* Photo hero with frosted program panel */}
      <section className={`${styles.hero} on-dark`} data-hero>
        <Image
          src="/images/site/annual-meeting/hero.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          data-parallax
        />
        <Container className={styles.inner}>
          <div className="fade-up">
            <p className={styles.crumb}>
              <Link href="/events" className="hover:text-white hover:underline">
                Events
              </Link>
            </p>
            <div className="mt-4">
              {past ? (
                <Status tone="past" className="!text-white/80">
                  Past event
                </Status>
              ) : (
                <Status tone="live" className="!text-white">
                  Upcoming
                </Status>
              )}
            </div>
            <h1 className="mt-3">{annualSymposium.fullTitle}</h1>
            <div className={styles.facts}>
              <span>
                <Icon name="calendar" size={17} className="mt-[3px] shrink-0" />
                {annualSymposium.dateLabel} · {annualSymposium.timeLabel}
              </span>
              <span>
                <Icon name="pin" size={17} className="mt-[3px] shrink-0" />
                <span>
                  {"Venue: "}
                  {annualSymposium.location}
                </span>
              </span>
            </div>
            <p className={styles.lede}>{annualSymposium.summary}</p>
            <div className={styles.ctas}>
              {!past && (
                <Button href="/annual-symposium/register" variant="white" arrow>
                  Register
                </Button>
              )}
              {hasSchedule && (
                <Button href="#agenda" variant="glass">
                  See the agenda
                </Button>
              )}
              <Button href="/annual-symposium/abstracts" variant="glass">
                Call for abstracts
              </Button>
            </div>
          </div>

          {highlights.length > 0 && (
            <div className="glass-panel fade-up" style={{ animationDelay: ".15s" }}>
              <h2 className={styles.panelTitle}>Program highlights</h2>
              {highlights.map((slot) => {
                const { title, speaker } = splitSession(slot.session);
                return (
                  <div key={slot.time} className={styles.talk}>
                    <time>{startTime(slot.time)}</time>
                    <div>
                      <b>{title}</b>
                      {speaker && <span>{speaker}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Container>
      </section>

      {/* Agenda */}
      {hasSchedule && (
        <section className="pad" id="agenda">
          <Container>
            <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
              <div className="lg:sticky lg:top-[calc(var(--header-h)+32px)]">
                <h2 className="h-display rv">Agenda</h2>
                <p className="rv mt-4 text-[17.5px] leading-relaxed text-slate">
                  {annualSymposium.dateLabel}, {annualSymposium.timeLabel}.
                </p>
                <dl className="rv mt-7 grid gap-5 text-[16px]">
                  <div>
                    <dt className="text-[14px] font-semibold text-muted">Conference chairman</dt>
                    <dd className="mt-1 font-semibold text-ink">{annualSymposium.chair}</dd>
                  </div>
                  <div>
                    <dt className="text-[14px] font-semibold text-muted">Focused agenda</dt>
                    <dd className="mt-2 flex flex-wrap gap-2">
                      {annualSymposium.focus.map((f) => (
                        <span key={f} className={styles.chip}>
                          {f}
                        </span>
                      ))}
                    </dd>
                  </div>
                </dl>
                {!past && (
                  <div className="rv mt-8">
                    <Button href="/annual-symposium/register" arrow>
                      Register
                    </Button>
                  </div>
                )}
              </div>
              <Agenda schedule={annualSymposium.schedule} />
            </div>
          </Container>
        </section>
      )}

      {/* Bring your spouse + photo mosaic */}
      <section className={`${styles.stay} on-dark`} aria-labelledby="stay-title">
        <Container>
          <div className={PHOTOS.length ? undefined : styles.stayRow}>
            <div className={styles.stayHead}>
              <p className={`${styles.kicker} rv`}>Spouses and partners welcome</p>
              <h2 id="stay-title" className="rv">
                Bring your spouse
              </h2>
              <p className="rv">
                Make a weekend of it. Spouses and partners are welcome to join us for the breakfast
                and the cocktail hour, and to enjoy the resort while you attend the sessions.
              </p>
            </div>

            <div className={PHOTOS.length ? styles.mosaic : undefined}>
              {PHOTOS.map((p, i) => (
                <figure
                  key={p.src}
                  className={`${styles.tile} ${styles[p.area]} rv`}
                  style={{ transitionDelay: `${i * 0.06}s` }}
                >
                  <Image src={p.src} alt={p.alt} fill sizes={p.sizes} />
                  <figcaption>{p.caption}</figcaption>
                </figure>
              ))}
              <div className={`${styles.welcome} rv`} style={{ transitionDelay: ".15s" }}>
                <ul>
                  <li>
                    <Icon name="check" size={18} className="mt-[3px] shrink-0" />
                    Welcome at the breakfast
                  </li>
                  <li>
                    <Icon name="check" size={18} className="mt-[3px] shrink-0" />
                    Welcome at the cocktail hour
                  </li>
                  <li>
                    <Icon name="check" size={18} className="mt-[3px] shrink-0" />
                    Free to enjoy the resort during sessions
                  </li>
                </ul>
                {!past && (
                  <Button href="/annual-symposium/register" variant="white" arrow>
                    Register
                  </Button>
                )}
              </div>
            </div>
          </div>
          <p className={`${styles.venueLine} rv`}>
            <Icon name="pin" size={16} className="mt-[3px] shrink-0" />
            {annualSymposium.location}
          </p>
        </Container>
      </section>

      {/* Planning committee, sponsors, abstracts */}
      <section className="pad">
        <Container>
          <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
            <div>
              <h2 className="h-display rv">Planning committee</h2>
              <ul className="rv mt-6 grid gap-2.5 sm:grid-cols-2">
                {annualSymposium.planningCommittee.map((name) => (
                  <li key={name} className="card-line px-5 py-3.5 text-[16px] font-semibold text-ink">
                    {name}
                  </li>
                ))}
              </ul>
              {!hasSchedule && (
                <p className="rv mt-6 text-[17.5px] leading-relaxed text-slate">
                  Program and details coming soon.
                </p>
              )}
              <div className="card-line rv mt-10 p-6 sm:p-7">
                <h2 className="font-serif text-[1.35rem] font-bold leading-snug text-navy">
                  Exhibit or sponsor
                </h2>
                <p className="mt-2 text-[16px] leading-relaxed text-slate">
                  If you would like to exhibit or sponsor the Texas Society of Nephrology Annual
                  Symposium, please contact us at{" "}
                  <a
                    href="mailto:contact@txsocietyofnephrology.org"
                    className="break-words font-semibold text-navy underline underline-offset-4"
                  >
                    contact@txsocietyofnephrology.org
                  </a>
                  .
                </p>
              </div>
            </div>

            <article className="card card-hover rv" style={{ transitionDelay: ".1s" }}>
              <div className="zoom-img settle relative aspect-[4/3]">
                <Image
                  src="/images/site/annual-meeting/posters.webp"
                  alt="A researcher explaining her poster to colleagues"
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
              <div className="p-7">
                <p className="text-[14px] font-semibold text-muted">{callForAbstracts.subtitle}</p>
                <h2 className="mt-2 font-serif text-[1.5rem] font-bold leading-snug text-navy">
                  {callForAbstracts.title}
                </h2>
                <p className="mt-3 text-[16px] text-slate">
                  {callForAbstracts.open
                    ? `Deadline: ${callForAbstracts.deadlineLabel}`
                    : "Submissions and details are not open yet."}
                </p>
                <div className="mt-6">
                  <ArrowLink href="/annual-symposium/abstracts">
                    {callForAbstracts.open ? "Submission guidelines" : "Questions about abstracts"}
                  </ArrowLink>
                </div>
              </div>
            </article>
          </div>
        </Container>
      </section>
    </>
  );
}
