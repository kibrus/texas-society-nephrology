import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button, Icon } from "@/components/ui";
import { annualSymposium } from "@/lib/site";

const { hotel } = annualSymposium;

export const HOTEL_PAGE = "/annual-symposium/hotel";

// The resort's own photos (same album as the symposium page).
const R = "/images/site/annual-meeting/resort";
const COURTYARD = { src: `${R}/courtyard-dusk.webp`, alt: "The resort courtyard and fountains lit up at dusk" };
const ROOM = { src: `${R}/guest-room-twin.webp`, alt: "A guest room with two beds and a dining table" };
const POOL = { src: `${R}/pool-cabana.webp`, alt: "Loungers and a shaded bar beside a pool" };

function Photo({ photo, sizes, className }: { photo: typeof ROOM; sizes: string; className: string }) {
  return (
    <div className={`relative overflow-hidden rounded-[18px] bg-surface-2 ${className}`}>
      <Image src={photo.src} alt={photo.alt} fill sizes={sizes} className="object-cover" />
    </div>
  );
}

// The block is small: say so wherever the rate is shown.
function Limited({ dark = false }: { dark?: boolean }) {
  return (
    <p
      className={`flex items-start gap-2.5 text-[15.5px] font-semibold leading-relaxed ${
        dark ? "text-white" : "text-navy"
      }`}
    >
      <Icon name="clock" size={18} className="mt-[3px] shrink-0" />
      {hotel.limited}
    </p>
  );
}

function Phone({ dark = false }: { dark?: boolean }) {
  return (
    <a
      href={hotel.phoneHref}
      className={`whitespace-nowrap font-bold underline underline-offset-2 ${dark ? "text-white" : "text-ink"}`}
    >
      {hotel.phone}
    </a>
  );
}

// Room types and the nightly rate, as plain rows.
function Rates() {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {hotel.rooms.map((r) => (
        <li key={r.type} className="flex items-baseline justify-between gap-4 py-3.5 text-[16.5px]">
          <span className="font-semibold text-ink">{r.type}</span>
          <span className="shrink-0 font-bold text-navy">{r.rate}</span>
        </li>
      ))}
    </ul>
  );
}

// Short version for the overview and confirmation pages: the offer, the link,
// the phone, the group code and the price. Everything else is on the hotel page.
// `wide` puts the photos beside the text on large screens.
export function HotelSummary({
  headingId = "hotel-title",
  wide = false,
}: {
  headingId?: string;
  wide?: boolean;
}) {
  return (
    <div className={wide ? "grid items-center gap-10 lg:grid-cols-2 lg:gap-16" : "grid gap-7"}>
      <div className="grid grid-cols-2 gap-3">
        <Photo photo={COURTYARD} sizes="(max-width: 1024px) 100vw, 46vw" className="col-span-2 aspect-[16/9]" />
        <Photo photo={ROOM} sizes="(max-width: 1024px) 50vw, 23vw" className="aspect-[7/5]" />
        <Photo photo={POOL} sizes="(max-width: 1024px) 50vw, 23vw" className="aspect-[7/5]" />
      </div>

      <div>
        <h2 id={headingId} className={wide ? "h-display" : "font-serif text-[1.5rem] font-bold leading-snug text-navy"}>
          {hotel.offerTitle}
        </h2>
        <p className="mt-4 text-[17px] leading-relaxed text-slate">{hotel.offer}</p>
        <div className="mt-4">
          <Limited />
        </div>
        <div className="mt-6">
          <Rates />
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Button href={hotel.bookingUrl} variant="red" external>
            Book your room <Icon name="external" size={16} />
          </Button>
          <p className="text-[16px] leading-relaxed text-slate">
            Or call <Phone /> with group code{" "}
            <strong className="font-bold text-ink">{hotel.groupCode}</strong>
          </p>
        </div>

        <p className="mt-6 text-[15.5px] text-slate">
          Book by <strong className="font-semibold text-ink">{hotel.deadlineLabel}</strong>.{" "}
          <Link href={HOTEL_PAGE} className="font-semibold text-navy underline underline-offset-2">
            Hotel details and reservation policies
          </Link>
        </p>
      </div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-9 first:border-t-0 first:pt-0">
      <h2 className="font-serif text-[1.45rem] font-bold text-navy">{title}</h2>
      <div className="mt-4 grid gap-4 text-[17px] leading-relaxed text-slate">{children}</div>
    </section>
  );
}

// Everything the resort sent, in its own words. Used on the hotel page: the
// details on the left, a booking panel that stays in view on the right.
export function HotelDetails() {
  return (
    <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
      <div>
        <p className="text-[clamp(1.25rem,2vw,1.55rem)] font-semibold leading-snug text-ink">
          {hotel.offer}
        </p>
        <div className="mt-8 grid grid-cols-3 gap-3">
          <Photo photo={COURTYARD} sizes="(max-width: 1024px) 34vw, 24vw" className="aspect-[4/3]" />
          <Photo photo={ROOM} sizes="(max-width: 1024px) 34vw, 24vw" className="aspect-[4/3]" />
          <Photo photo={POOL} sizes="(max-width: 1024px) 34vw, 24vw" className="aspect-[4/3]" />
        </div>

        <div className="mt-12">
          <Block title="How to reserve">
            <p>{hotel.intro}</p>
            <p>
              <Button href={hotel.bookingUrl} variant="red" external>
                Book your room <Icon name="external" size={16} />
              </Button>
            </p>
            <p>
              Guests who prefer to book by phone may contact the resort&apos;s in-house Reservations
              Team at <Phone />. When calling, guests should reference the{" "}
              <strong className="font-bold text-ink">{hotel.groupName}</strong> and provide the
              group code <strong className="font-bold text-ink">{hotel.groupCode}</strong>.
            </p>
            <p>{hotel.card}</p>
          </Block>

          <Block title="Room rates">
            <Rates />
            <p>{hotel.nights}</p>
          </Block>

          <Block title="Reservation Policies">
            <dl className="grid gap-6">
              {hotel.policies.map((p) => (
                <div key={p.title}>
                  <dt className="font-bold text-ink">{p.title}</dt>
                  <dd className="mt-1">{p.text}</dd>
                </div>
              ))}
            </dl>
          </Block>

          <Block title="Room Block Information">
            <p>{hotel.roomBlock}</p>
          </Block>

          <Block title="Billing Information">
            <p>{hotel.billing}</p>
          </Block>
        </div>
      </div>

      <aside
        aria-label="Book your room"
        className="on-dark rounded-[24px] bg-navy p-8 text-white shadow-[0_40px_70px_-40px_rgba(4,22,44,0.6)] lg:sticky lg:top-28"
      >
        <p className="text-[15px] font-semibold text-white/75">{hotel.offerTitle}</p>
        <p className="mt-2 text-[2.6rem] font-bold leading-none">
          $189 <span className="text-[1rem] font-semibold text-white/75">per night</span>
        </p>
        <p className="mt-4 text-[15.5px] leading-relaxed text-white/85">
          Friday, March 26 and Saturday, March 27, 2027. Book by {hotel.deadlineLabel}.
        </p>
        <div className="mt-6">
          <Button href={hotel.bookingUrl} variant="white" external className="w-full justify-center">
            Book your room <Icon name="external" size={16} />
          </Button>
        </div>
        <dl className="mt-7 grid gap-4 border-t border-white/20 pt-6 text-[15.5px]">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-white/75">By phone</dt>
            <dd>
              <Phone dark />
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-white/75">Group code</dt>
            <dd className="font-bold">{hotel.groupCode}</dd>
          </div>
        </dl>
        <div className="mt-6 border-t border-white/20 pt-6">
          <Limited dark />
        </div>
      </aside>
    </div>
  );
}
