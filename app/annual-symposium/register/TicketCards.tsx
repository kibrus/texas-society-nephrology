import Link from "next/link";
import { Button, Icon } from "@/components/ui";
import { journeyStyles as j } from "@/components/symposium/Journey";
import { CODE_TICKETS, HIDDEN_TICKET_CARDS, PAID_TICKETS, usd } from "@/lib/symposium";

// Step 1 of registration: one tall card per ticket, like a pricing page. Each
// card's button opens the form for that ticket.

const INCLUDED = [
  "Full-day program with the keynote and all sessions",
  "Exhibit and poster session with sponsored lunch",
];

const formFor = (ticket: string) => `/annual-symposium/register?ticket=${ticket}`;

export function TicketCards() {
  const codeCards = CODE_TICKETS.filter((t) => !HIDDEN_TICKET_CARDS.includes(t.id));
  const count = PAID_TICKETS.length + codeCards.length;
  return (
    <>
      <ul className={j.plans} style={{ "--plan-count": count } as React.CSSProperties}>
        {PAID_TICKETS.map((t) => {
          const saving = t.nonMember - t.member;
          return (
            <li key={t.id} className={j.plan}>
              <h2 className={j.planName}>{t.title}</h2>
              <p className={j.planFor}>{t.detail}</p>
              <div className={j.planPrice}>
                <span className={j.planAmount}>{usd(t.nonMember)}</span>
                <span className={j.planUnit}>Non-member</span>
                <p className={j.planMember}>
                  <span>TSN member</span>
                  <b>{t.member === 0 ? "Free" : usd(t.member)}</b>
                </p>
              </div>
              <ul className={j.planList}>
                <li>
                  <Icon name="check" size={17} />
                  {t.member === 0
                    ? "Free for TSN members. You can join while you register."
                    : `Members save ${usd(saving)}. You can join while you register.`}
                </li>
                {INCLUDED.map((line) => (
                  <li key={line}>
                    <Icon name="check" size={17} />
                    {line}
                  </li>
                ))}
              </ul>
              <div className={j.planCta}>
                <Button href={formFor(t.id)} variant="red" arrow>
                  Continue<span className="sr"> as {t.title}</span>
                </Button>
              </div>
            </li>
          );
        })}

        {codeCards.map((t) => (
          <li
            key={t.id}
            className={`${j.plan} ${j.planCode} ${codeCards.length === 1 ? j.planWide : ""}`}
          >
            <h2 className={j.planName}>{t.title}</h2>
            <p className={j.planFor}>{t.detail}</p>
            <div className={j.planPrice}>
              <span className={j.planAmount}>Free</span>
              <span className={j.planUnit}>With your registration code</span>
              <p className={j.planMember}>
                <span>Payment</span>
                <b>None</b>
              </p>
            </div>
            <ul className={j.planList}>
              {INCLUDED.map((line) => (
                <li key={line}>
                  <Icon name="check" size={17} />
                  {line}
                </li>
              ))}
              <li>
                <Icon name="lock" size={17} />
                You enter your code on the next step.
              </li>
            </ul>
            <div className={j.planCta}>
              <Button href={formFor(t.id)} variant="white" arrow>
                Continue<span className="sr"> as {t.title}</span>
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <p className={j.plansNote}>
        Already a TSN member? Choose your ticket and you will get the member price on the next
        step. Questions? <Link href="/contact">Contact us</Link>.
      </p>
    </>
  );
}
