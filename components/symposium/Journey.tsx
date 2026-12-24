import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Container, Icon } from "@/components/ui";
import { annualSymposium } from "@/lib/site";
import styles from "./journey.module.css";

// Shared frame for the symposium registration journey (form, emailed code,
// payment, confirmation): the resort behind a navy wash, the page title, and a
// step marker.

export const VENUE_NAME = annualSymposium.location.split(",")[0];

export const JOURNEY_STEPS = ["Ticket", "Your details", "Payment", "Confirmation"];
export const GUEST_STEPS = ["Ticket", "Your details", "Confirmation"];

export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className={styles.steps} aria-label="Registration steps">
      {steps.map((label, i) => {
        const state = i < current ? "done" : i === current ? "current" : "todo";
        return (
          <li
            key={label}
            className={styles.step}
            data-state={state}
            aria-current={state === "current" ? "step" : undefined}
          >
            <span className={styles.dot}>
              {state === "done" ? <Icon name="check" size={15} /> : i + 1}
            </span>
            <span className={styles.stepLabel}>{label}</span>
            {state === "done" && <span className="sr"> (done)</span>}
          </li>
        );
      })}
    </ol>
  );
}

export function JourneyShell({
  title,
  intro,
  steps,
  facts = false,
  children,
}: {
  title: string;
  intro?: ReactNode;
  // The step marker, e.g. <Steps steps={JOURNEY_STEPS} current={1} />.
  steps?: ReactNode;
  // Show the date and venue under the title.
  facts?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={`${styles.shell} on-dark`} data-hero>
      <div className={styles.bg} aria-hidden="true">
        <Image
          src="/images/site/annual-meeting/resort/facade.webp"
          alt=""
          fill
          priority
          sizes="100vw"
        />
      </div>
      <Container>
        <header className={styles.head}>
          <p className={styles.crumb}>
            <Link href="/annual-symposium">{annualSymposium.title}</Link>
          </p>
          <span className={styles.rule} aria-hidden="true" />
          <h1 className={styles.title}>{title}</h1>
          {intro && <p className={styles.intro}>{intro}</p>}
          {facts && (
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
          )}
          {steps}
        </header>
        {children}
      </Container>
    </section>
  );
}

export function JourneyGrid({ children }: { children: ReactNode }) {
  return <div className={styles.grid}>{children}</div>;
}

export function JourneyPanel({
  children,
  single = false,
}: {
  children: ReactNode;
  single?: boolean;
}) {
  return <div className={`${styles.panel} ${single ? styles.single : ""}`}>{children}</div>;
}

// The "Registration summary" card. Plain markup with no state, so the form can
// feed it live values and the server pages can feed it the saved registration.
export function Summary({
  ticket,
  note,
  lines = [],
  total,
  foot,
  hideOnPhone = false,
}: {
  ticket?: string; // "Physician (MD/DO)"
  note?: string; // "TSN member rate"
  lines?: [string, string][];
  total?: string; // "$100"; left out until a ticket is chosen
  foot?: ReactNode;
  hideOnPhone?: boolean;
}) {
  return (
    <aside
      className={`${styles.summary} ${hideOnPhone ? styles.hideOnPhone : ""}`}
      aria-label="Registration summary"
    >
      <div className={styles.summaryPhoto}>
        <Image
          src="/images/site/annual-meeting/resort/courtyard-dusk.webp"
          alt="The resort courtyard lit up at dusk"
          fill
          sizes="(max-width: 1023px) 100vw, 372px"
        />
      </div>
      <div className={styles.summaryBody} aria-live="polite">
        <h2 className={styles.summaryTitle}>{annualSymposium.title}</h2>
        <p className={styles.summaryMeta}>
          <span className={styles.summaryWhen}>
            {annualSymposium.dateLabel}, {annualSymposium.timeLabel}
          </span>
          <span>{VENUE_NAME}</span>
        </p>

        <div className={styles.summaryBlock}>
          <p className={styles.summaryLabel}>Your ticket</p>
          <p className={styles.summaryTicket}>{ticket ?? "Choose a ticket to see your total"}</p>
          {note && <p className={styles.summaryNote}>{note}</p>}
        </div>

        {total !== undefined && (
          <div className={styles.summaryBlock}>
            {lines.length > 1 && (
              <dl className={`${styles.lines} mb-4`}>
                {lines.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            <dl className={styles.total}>
              <dt>Total</dt>
              <dd>{total}</dd>
            </dl>
            {foot && <p className={styles.summaryFoot}>{foot}</p>}
          </div>
        )}
      </div>
    </aside>
  );
}

export { styles as journeyStyles };
