import Image from "next/image";
import Link from "next/link";
import { ArrowLink, Button, Container, Icon, Status } from "@/components/ui";
import { Agenda } from "@/components/events/Agenda";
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

export default function AnnualSymposiumPage() {
  const past = isPastDate(annualSymposium.isoDate);
  const hasSchedule = annualSymposium.schedule.length > 0;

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
        </Container>
      </section>

      {/* Exhibit or sponsor */}
      <section className="pt-12 md:pt-14">
        <Container>
          <div className="card-line rv flex flex-col gap-4 p-6 sm:p-7 md:flex-row md:items-center md:justify-between md:gap-10">
            <div>
              <h2 className="font-serif text-[1.35rem] font-bold leading-snug text-navy">
                Exhibit or sponsor
              </h2>
              <p className="mt-2 max-w-3xl text-[16px] leading-relaxed text-slate">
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
            <div className="shrink-0">
              <Button href="mailto:contact@txsocietyofnephrology.org" variant="outline">
                <Icon name="mail" size={17} /> Email us
              </Button>
            </div>
          </div>
        </Container>
      </section>

      {/* Agenda */}
      {hasSchedule && (
        <section className={`pad ${styles.agendaBand}`} id="agenda">
          <Container>
            <Agenda
              schedule={annualSymposium.schedule}
              overview={{
                dateLabel: annualSymposium.dateLabel,
                timeLabel: annualSymposium.timeLabel,
                chair: annualSymposium.chair,
                focus: annualSymposium.focus,
                registerHref: past ? undefined : "/annual-symposium/register",
              }}
            />
          </Container>
        </section>
      )}

      {/* Bring your spouse + photo mosaic */}
      <section className={`${styles.stay} on-dark`} aria-labelledby="stay-title">
        <Container>
          <div>
            <div className={styles.stayHead}>
              <h2 id="stay-title" className="rv">
                Bring your spouse
              </h2>
              <p className="rv">
                Make a weekend of it. Spouses and partners are welcome to join us for the breakfast
                and the cocktail hour, and to enjoy the resort while you attend the sessions.
              </p>
            </div>

            <VenueGallery photos={PHOTOS} featured={FEATURED}>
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
                </ul>
                {!past && (
                  <Button href="/annual-symposium/register" variant="white" arrow>
                    Register
                  </Button>
                )}
              </div>
            </VenueGallery>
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
