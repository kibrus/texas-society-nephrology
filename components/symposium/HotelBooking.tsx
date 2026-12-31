import Image from "next/image";
import Link from "next/link";
import { Button, Icon } from "@/components/ui";
import { annualSymposium } from "@/lib/site";

const { hotel } = annualSymposium;

export const HOTEL_PAGE = "/annual-symposium/hotel";

// The resort's own photos (same album as the symposium page).
const R = "/images/site/annual-meeting/resort";
const PHOTOS = [
  { src: `${R}/courtyard-dusk.webp`, alt: "The resort courtyard and fountains lit up at dusk" },
  { src: `${R}/guest-room-twin.webp`, alt: "A guest room with two beds and a dining table" },
  { src: `${R}/pool-cabana.webp`, alt: "Loungers and a shaded bar beside a pool" },
];

function Photos() {
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {PHOTOS.map((p) => (
        <div key={p.src} className="relative aspect-[7/5] overflow-hidden rounded-[14px] bg-surface-2">
          <Image
            src={p.src}
            alt={p.alt}
            fill
            sizes="(max-width: 640px) 33vw, 270px"
            className="object-cover"
          />
        </div>
      ))}
    </div>
  );
}

// The block is small: say so wherever the rate is shown.
function Limited() {
  return (
    <p className="mt-4 flex items-start gap-2.5 rounded-[12px] border border-[#e6c36a] bg-[#fff8e6] px-4 py-3 text-[15.5px] font-semibold leading-relaxed text-ink">
      <Icon name="clock" size={18} className="mt-[3px] shrink-0" />
      {hotel.limited}
    </p>
  );
}

// The two ways to reserve: online, or by phone with the group code.
function Options() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="rounded-[14px] border border-line bg-surface-2 p-5">
        <p className="text-[14px] font-semibold text-muted">Option 1</p>
        <p className="mt-1 text-[17px] font-bold text-navy">Book online</p>
        <div className="mt-4">
          <Button href={hotel.bookingUrl} variant="red" external>
            Book your room <Icon name="external" size={16} />
          </Button>
        </div>
      </div>
      <div className="rounded-[14px] border border-line bg-surface-2 p-5">
        <p className="text-[14px] font-semibold text-muted">Option 2</p>
        <p className="mt-1 text-[17px] font-bold text-navy">Book by phone</p>
        <p className="mt-3 text-[16px] leading-relaxed text-slate">
          Call{" "}
          <a href={hotel.phoneHref} className="whitespace-nowrap font-bold text-ink underline">
            {hotel.phone}
          </a>{" "}
          and give the group code <strong className="font-bold text-ink">{hotel.groupCode}</strong>.
        </p>
      </div>
    </div>
  );
}

function Rates() {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {hotel.rooms.map((r) => (
        <li
          key={r.type}
          className="flex items-baseline justify-between gap-4 rounded-[12px] border border-line px-4 py-3 text-[15.5px]"
        >
          <span className="font-semibold text-ink">{r.type}</span>
          <span className="shrink-0 font-bold text-navy">{r.rate}</span>
        </li>
      ))}
    </ul>
  );
}

// Short version for the overview and confirmation pages: the offer, the link,
// the phone, the group code and the price. Everything else is on the hotel page.
export function HotelSummary({ headingId = "hotel-title" }: { headingId?: string }) {
  return (
    <div>
      <Photos />
      <h2 id={headingId} className="mt-7 font-serif text-[1.5rem] font-bold leading-snug text-navy">
        {hotel.offerTitle}
      </h2>
      <p className="mt-3 text-[16.5px] leading-relaxed text-slate">{hotel.offer}</p>
      <Limited />
      <div className="mt-5">
        <Rates />
      </div>
      <div className="mt-4">
        <Options />
      </div>
      <p className="mt-5 text-[15.5px] text-slate">
        Book by <strong className="font-semibold text-ink">{hotel.deadlineLabel}</strong> for the
        group rate.{" "}
        <Link href={HOTEL_PAGE} className="font-semibold text-navy underline">
          Hotel details and reservation policies
        </Link>
      </p>
    </div>
  );
}

// Everything the resort sent, in its own words. Used on the hotel page.
export function HotelDetails() {
  const h3 = "mt-10 font-serif text-[1.3rem] font-bold text-navy";
  const body = "mt-3 text-[16.5px] leading-relaxed text-slate";
  return (
    <div>
      <Photos />
      <p className="mt-7 text-[17.5px] leading-relaxed text-ink">{hotel.offer}</p>
      <Limited />

      <h2 className={h3}>How to reserve</h2>
      <p className={body}>{hotel.intro}</p>
      <p className={body}>
        Guests who prefer to book by phone may contact the resort&apos;s in-house Reservations Team
        at{" "}
        <a href={hotel.phoneHref} className="whitespace-nowrap font-bold text-ink underline">
          {hotel.phone}
        </a>
        . When calling, guests should reference the{" "}
        <strong className="font-bold text-ink">{hotel.groupName}</strong> and provide the group code{" "}
        <strong className="font-bold text-ink">{hotel.groupCode}</strong>.
      </p>
      <div className="mt-5">
        <Options />
      </div>
      <p className={body}>{hotel.card}</p>

      <h2 className={h3}>Room rates</h2>
      <div className="mt-4">
        <Rates />
      </div>
      <p className={body}>{hotel.nights}</p>

      <h2 className={h3}>Reservation Policies</h2>
      <dl className="mt-4 grid gap-5">
        {hotel.policies.map((p) => (
          <div key={p.title}>
            <dt className="text-[16.5px] font-bold text-ink">{p.title}</dt>
            <dd className="mt-1 text-[16.5px] leading-relaxed text-slate">{p.text}</dd>
          </div>
        ))}
      </dl>

      <h2 className={h3}>Room Block Information</h2>
      <p className={body}>{hotel.roomBlock}</p>

      <h2 className={h3}>Billing Information</h2>
      <p className={body}>{hotel.billing}</p>

      <div className="mt-10">
        <Button href={hotel.bookingUrl} variant="red" external>
          Book your room <Icon name="external" size={16} />
        </Button>
      </div>
    </div>
  );
}
