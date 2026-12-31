import Image from "next/image";
import Link from "next/link";
import { Button, Container, Icon } from "@/components/ui";
import { HotelDetails } from "@/components/symposium/HotelBooking";
import { VENUE_NAME } from "@/components/symposium/Journey";
import { annualSymposium } from "@/lib/site";
import { isPastDate } from "@/lib/content";
import styles from "../am.module.css";

export const metadata = { title: "Hotel · TSN Annual Symposium" };

const { hotel } = annualSymposium;

export default function HotelPage() {
  const past = isPastDate(annualSymposium.isoDate);

  return (
    <>
      <section className={`${styles.hero} ${styles.subhero} on-dark`} data-hero>
        <Image
          src="/images/site/annual-meeting/resort/courtyard-dusk.webp"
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
          <h1 className="mt-3">Hotel reservation</h1>
          <div className={styles.facts}>
            <span>
              <Icon name="pin" size={17} className="mt-[3px] shrink-0" />
              {VENUE_NAME}, San Antonio
            </span>
            <span>
              <Icon name="calendar" size={17} className="mt-[3px] shrink-0" />
              Group rate ends {hotel.deadlineLabel}
            </span>
          </div>
          <div className={styles.ctas}>
            <Button href={hotel.bookingUrl} variant="red" external>
              Book your room <Icon name="external" size={16} />
            </Button>
            {!past && (
              <Button href="/annual-symposium/register" variant="glass">
                Register for the symposium
              </Button>
            )}
          </div>
        </Container>
      </section>

      {/* #details: where links from other pages land, past the photo */}
      <section id="details" className="pt-10 pb-24 md:pt-14">
        <Container>
          <div className="mx-auto max-w-[820px]">
            <HotelDetails />
          </div>
        </Container>
      </section>
    </>
  );
}
