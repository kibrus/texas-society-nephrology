import Link from "next/link";
import { Container, Icon, PageHeader, Status } from "@/components/ui";
import { annualSymposium } from "@/lib/site";
import { isPastDate } from "@/lib/content";
import { PRICE_TABLE, usd } from "@/lib/symposium";
import { RegistrationForm } from "./RegistrationForm";

export const metadata = { title: "Register · TSN Annual Symposium" };

export default function RegisterPage() {
  const past = isPastDate(annualSymposium.isoDate);

  return (
    <>
      <PageHeader
        eyebrow={<Link href="/annual-symposium">Annual Symposium</Link>}
        title="Register"
        intro={annualSymposium.fullTitle}
        image="/images/site/annual-meeting/hero.webp"
      />

      <section className="pad">
        <Container>
          <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)] lg:gap-14">
            <div className="card min-w-0 p-6 sm:p-9">
              {past ? (
                <>
                  <Status tone="past">Past event</Status>
                  <p className="mt-3 text-[17px] text-slate">
                    Registration is closed. This event took place on {annualSymposium.dateLabel}.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="mb-6 font-serif text-[1.5rem] font-bold leading-snug text-navy">
                    Your details
                  </h2>
                  <RegistrationForm />
                </>
              )}
            </div>

            <aside className="grid gap-6" aria-label="Event information">
              <div className="card p-7">
                <h2 className="font-serif text-[1.25rem] font-bold leading-snug text-navy">
                  {annualSymposium.title}
                </h2>
                <ul className="mt-4 grid gap-2.5 text-[16px] text-ink">
                  <li className="flex items-start gap-2.5">
                    <Icon name="calendar" size={18} className="mt-[3px] shrink-0 text-muted" />
                    {annualSymposium.dateLabel}
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Icon name="clock" size={18} className="mt-[3px] shrink-0 text-muted" />
                    {annualSymposium.timeLabel}
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Icon name="pin" size={18} className="mt-[3px] shrink-0 text-muted" />
                    <span>
                      {annualSymposium.venueAnticipated && (
                        <span className="block text-[14px] text-muted">Anticipated venue</span>
                      )}
                      {annualSymposium.location}
                    </span>
                  </li>
                </ul>
              </div>

              <div className="card p-7">
                <h2 className="font-serif text-[1.25rem] font-bold leading-snug text-navy">Ticket prices</h2>
                <table className="mt-4 w-full text-left text-[15px]">
                  <thead className="text-[14px] text-muted">
                    <tr className="border-b border-line">
                      <th scope="col" className="py-2 pr-3 font-semibold">Role</th>
                      <th scope="col" className="py-2 pr-3 text-right font-semibold">Non-member</th>
                      <th scope="col" className="py-2 text-right font-semibold">TSN member</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PRICE_TABLE.map((p) => (
                      <tr key={p.label} className="border-b border-line last:border-0">
                        <th scope="row" className="py-3 pr-3 font-medium text-ink">{p.label}</th>
                        <td className="py-3 pr-3 text-right align-top text-slate">{usd(p.nonMember)}</td>
                        <td className="py-3 text-right align-top font-semibold text-navy">
                          {p.member === 0 ? "Free" : usd(p.member)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </aside>
          </div>
        </Container>
      </section>
    </>
  );
}
