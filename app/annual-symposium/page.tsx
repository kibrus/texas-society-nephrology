import Image from "next/image";
import Link from "next/link";
import { ArrowLink, Button, Container, Icon, Status } from "@/components/ui";
import { agendaParts } from "@/components/events/Agenda";
import { HotelSummary } from "@/components/symposium/HotelBooking";
import { VENUE_NAME } from "@/components/symposium/Journey";
import { VenueGallery, type VenuePhoto } from "@/components/symposium/VenueGallery";
import { annualSymposium, callForAbstracts } from "@/lib/site";
import { isPastDate } from "@/lib/content";
import styles from "./am.module.css";

export const metadata = { title: "Annual Symposium · TSN" };

// Resort photo album. Only add photos of the venue itself that TSN has
// permission to use (e.g. supplied by the resort). Captions say only what the
// photo shows.
const R = "/images/site/annual-meeting/resort";
const PHOTOS: VenuePhoto[] = [
  { src: `${R}/courtyard-dusk.webp`, alt: "The resort courtyard and fountains lit up at dusk", caption: "Courtyard at dusk" },
  { src: `${R}/facade.webp`, alt: "The front of the resort above its gardens on a clear day", caption: "The resort", wide: true },
  { src: `${R}/entrance-sunset.webp`, alt: "The resort entrance drive with the hotel on the hill at sunset", caption: "Entrance at sunset" },
  { src: `${R}/pool-aerial.webp`, alt: "The resort pools seen from above, with hill country beyond", caption: "Pools and hill country" },
  { src: `${R}/pool-cabana.webp`, alt: "Loungers and a shaded bar beside a pool", caption: "Poolside" },
  { src: `${R}/lobby.webp`, alt: "A lobby lounge with a fireplace and armchairs", caption: "Lobby lounge" },
  { src: `${R}/meeting-room.webp`, alt: "A meeting room set with rows of tables facing two screens", caption: "Meeting room" },
  { src: `${R}/ballroom.webp`, alt: "An empty ballroom with chandeliers", caption: "Ballroom" },
  { src: `${R}/dining-room.webp`, alt: "A bright room set with round tables for a meal", caption: "Event room" },
  { src: `${R}/terrace-firepit.webp`, alt: "A covered terrace with a fire pit and a view at dusk", caption: "Terrace with fire pit" },
  { src: `${R}/patio-fireplace.webp`, alt: "An outdoor patio with a fireplace and a table set for dinner", caption: "Fireplace patio" },
  { src: `${R}/bar.webp`, alt: "A wood-panelled bar with leather chairs", caption: "Bar" },
  { src: `${R}/golf.webp`, alt: "A group of golfers on a green among oak trees", caption: "Golf course" },
  { src: `${R}/guest-room.webp`, alt: "A guest room with a king bed and a balcony", caption: "Guest room" },
  { src: `${R}/guest-room-twin.webp`, alt: "A guest room with two beds and a dining table", caption: "Guest room" },
  { src: `${R}/fitness.webp`, alt: "A fitness center with weight machines", caption: "Fitness center" },
  { src: `${R}/pavilion-dusk.webp`, alt: "A stone and glass pavilion beside a pond at dusk", caption: "Garden pavilion" },
];
// Mosaic tiles, largest first: courtyard, poolside, lobby, pools from above, entrance.
const FEATURED: [number, number, number, number, number] = [0, 4, 5, 3, 2];

// "Signia by Hilton ..., 16641 La Cantera Parkway, ..." → the street address.
const ADDRESS = annualSymposium.location.replace(`${VENUE_NAME}, `, "");
const MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(annualSymposium.location)}`;

// "Title: detail – Speaker · Speaker" → "Title: detail".
function sessionTitle(session: string) {
  const i = session.lastIndexOf(" – ");
  return i === -1 ? session : session.slice(0, i);
}

export default function AnnualSymposiumPage() {
  const past = isPastDate(annualSymposium.isoDate);
  const hasSchedule = annualSymposium.schedule.length > 0;
  const parts = agendaParts(annualSymposium.schedule);

  return (
    <>
      {/* Photo hero with frosted program panel */}
      <section className={`${styles.hero} on-dark`} data-hero>
        <Image
          src={`${R}/facade.webp`}
          alt=""
          fill
          priority
          sizes="100vw"
        />
        <Container className={styles.inner}>
          <div className="fade-up">
            <div>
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
            <div className={`${styles.facts} ${styles.factsStack}`}>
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
                <Button href="/annual-symposium/agenda#schedule" variant="glass">
                  See the agenda
                </Button>
              )}
              <Button href="#venue" variant="glass">
                See the resort
              </Button>
            </div>
          </div>
        </Container>
      </section>

      {/* Exhibit or sponsor: a slim bar over the bottom edge of the hero */}
      <section className={styles.sponsorWrap} aria-labelledby="sponsor-title">
        <Container>
          <div className={`${styles.sponsor} rv`}>
            <span className={styles.sponsorIcon} aria-hidden="true">
              <Icon name="briefcase" size={19} />
            </span>
            <p className={styles.sponsorText}>
              <strong id="sponsor-title">Exhibit or sponsor.</strong> To exhibit at or sponsor the
              symposium, contact us at{" "}
              <a href="mailto:contact@txsocietyofnephrology.org">
                contact@txsocietyofnephrology.org
              </a>
              .
            </p>
            <Button href="mailto:contact@txsocietyofnephrology.org" variant="white" size="sm">
              <Icon name="mail" size={16} /> Email us
            </Button>
          </div>
        </Container>
      </section>

      {/* The day at a glance */}
      {hasSchedule && (
        <section className="pad" id="agenda" aria-labelledby="day-title">
          <Container>
            <div className={styles.dayHead}>
              <div>
                <h2 id="day-title" className="h-display rv">
                  The day at a glance
                </h2>
                <p className={`${styles.dayMeta} rv`}>
                  {annualSymposium.dateLabel}, {annualSymposium.timeLabel}. Conference chairman:{" "}
                  {annualSymposium.chair}. Focused agenda: {annualSymposium.focus.join(", ")}.
                </p>
              </div>
              <div className="rv shrink-0">
                <Button href="/annual-symposium/agenda#schedule" variant="navy" arrow>
                  See the full agenda
                </Button>
              </div>
            </div>

            <ol className={styles.day}>
              {parts.map((part, i) => (
                <li key={part.id} className="rv" style={{ transitionDelay: `${i * 0.08}s` }}>
                  <p className={styles.dayTime}>{part.range}</p>
                  <h3>{part.track}</h3>
                  <ul>
                    {part.slots
                      .filter((slot) => !slot.isBreak)
                      .map((slot) => (
                        <li key={slot.time}>
                          <Link href={`/annual-symposium/agenda#${part.id}`}>
                            {sessionTitle(slot.session)}
                          </Link>
                        </li>
                      ))}
                  </ul>
                </li>
              ))}
            </ol>
          </Container>
        </section>
      )}

      {/* The place + photo album */}
      <section className={`${styles.stay} on-dark`} id="venue" aria-labelledby="venue-title">
        <Container>
          <div className={styles.stayHead}>
            <p className={`${styles.stayKicker} rv`}>The place</p>
            <h2 id="venue-title" className="rv">
              {VENUE_NAME}
            </h2>
            <p className="rv">
              The symposium is held at the resort in San Antonio. Open any photo to browse the
              album.
            </p>
          </div>

          <VenueGallery photos={PHOTOS} featured={FEATURED}>
            <div className={`${styles.welcome} rv`} style={{ transitionDelay: ".15s" }}>
              <ul>
                <li>
                  <Icon name="pin" size={18} className="mt-[3px] shrink-0" />
                  <span>{ADDRESS}</span>
                </li>
                <li>
                  <Icon name="calendar" size={18} className="mt-[3px] shrink-0" />
                  <span>
                    {annualSymposium.dateLabel}
                    <br />
                    {annualSymposium.timeLabel}
                  </span>
                </li>
              </ul>
              <div className="flex flex-wrap gap-3">
                <Button href={MAP_URL} variant="white" external>
                  Get directions
                </Button>
                {!past && (
                  <Button href="#hotel" variant="glass">
                    Book your room
                  </Button>
                )}
              </div>
            </div>
          </VenueGallery>
        </Container>
      </section>

      {/* Room booking and the resort's reservation policies */}
      {!past && (
        <section className="pt-14 md:pt-20" id="hotel" aria-labelledby="hotel-title">
          <Container>
            <div className="rv">
              <HotelSummary wide />
            </div>
          </Container>
        </section>
      )}

      {/* Bring your spouse or partner */}
      <section className="pb-[68px] pt-14 md:pb-[104px] md:pt-20" aria-labelledby="stay-title">
        <Container>
          <div className={styles.guest}>
            <div className={`${styles.guestPhotos} rv`}>
              <div className={styles.guestMain}>
                <Image
                  src={`${R}/patio-fireplace.webp`}
                  alt="An outdoor patio with a fireplace and a table set for dinner"
                  fill
                  sizes="(max-width: 960px) 100vw, 46vw"
                />
              </div>
              <div className={styles.guestInset}>
                <Image
                  src={`${R}/pool-cabana.webp`}
                  alt="Loungers and a shaded bar beside a pool"
                  fill
                  sizes="(max-width: 960px) 45vw, 20vw"
                />
              </div>
            </div>
            <div>
              <h2 id="stay-title" className="h-display rv">
                Bring your spouse or partner
              </h2>
              <p className="rv mt-5 text-[18px] leading-relaxed text-slate">
                Make a weekend of it. Spouses and partners are welcome to join us for the breakfast
                and the cocktail hour, and to enjoy the resort while you attend the sessions.
              </p>
              <ul className={`${styles.guestList} rv`}>
                <li>
                  <Icon name="check" size={18} className="mt-[3px] shrink-0" />
                  Welcome at the breakfast
                </li>
                <li>
                  <Icon name="check" size={18} className="mt-[3px] shrink-0" />
                  Welcome at the cocktail hour
                </li>
              </ul>
              {!past && (
                <div className="rv mt-8">
                  <Button href="/annual-symposium/register" variant="red" arrow>
                    Register
                  </Button>
                </div>
              )}
            </div>
          </div>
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
