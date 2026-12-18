import type { SymposiumSlot } from "@/lib/site";
import { Button } from "@/components/ui";
import s from "./agenda.module.css";

// The symposium agenda: an overview panel (date, chairman, focus topics, jump
// links) followed by the programme, one card per session. Every talk is styled
// the same; lunch and breaks are set apart. Used on the symposium overview
// (with the overview panel) and on the schedule page (list only).

type Overview = {
  dateLabel: string;
  timeLabel: string;
  chair: string;
  focus: string[];
  registerHref?: string;
};

// Which focus topic a session belongs to, matched on its title.
const TOPIC_MATCH: Record<string, RegExp> = {
  IgAN: /\bIgA\b/i,
  AMKD: /\bAPOL1\b/i,
  Complement: /^Complement\b/i,
  CKDu: /\bCKDu\b/i,
};

function minutes(clock: string): number {
  const m = clock.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return 0;
  return ((Number(m[1]) % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0)) * 60 + Number(m[2]);
}

function initials(name: string): string {
  const words = name.split(",")[0].trim().split(/\s+/);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}

function slug(text: string) {
  return "agenda-" + text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function parse(slot: SymposiumSlot, focus: string[]) {
  const [from, to = from] = slot.time.split(" – ");
  const [clock, meridiem = ""] = from.split(" ");
  const length = minutes(to) - minutes(from);

  const i = slot.session.lastIndexOf(" – ");
  const heading = i === -1 ? slot.session : slot.session.slice(0, i);
  const speakers = i === -1 ? [] : slot.session.slice(i + 3).split(" · ");

  const isKeynote = /^keynote:/i.test(heading);
  // "IgA Nephropathy Update: KDIGO 2025 ..." → title + supporting line.
  const colon = heading.indexOf(": ");
  const title = colon === -1 ? heading : isKeynote ? heading.slice(colon + 2) : heading.slice(0, colon);
  const detail = colon === -1 || isKeynote ? "" : heading.slice(colon + 2);

  const topicIndex = focus.findIndex((f) => TOPIC_MATCH[f]?.test(title));

  return {
    from,
    to,
    clock,
    meridiem,
    length: length > 0 ? `${length} min` : "",
    title,
    detail,
    speakers,
    moderators: slot.moderators ? slot.moderators.split(" · ") : [],
    isKeynote,
    topic: topicIndex === -1 ? null : focus[topicIndex],
    // Not a talk and not a break: the exhibit / poster lunch.
    isInterlude: !slot.isBreak && speakers.length === 0 && /lunch|exhibit|poster|reception|breakfast/i.test(heading),
  };
}

export function Agenda({ schedule, overview }: { schedule: SymposiumSlot[]; overview?: Overview }) {
  const focus = overview?.focus ?? Object.keys(TOPIC_MATCH);

  const groups: { track: string; id: string; slots: SymposiumSlot[] }[] = [];
  for (const slot of schedule) {
    const last = groups[groups.length - 1];
    if (last && last.track === slot.track) last.slots.push(slot);
    else groups.push({ track: slot.track, id: slug(slot.track), slots: [slot] });
  }
  const range = (slots: SymposiumSlot[]) =>
    `${slots[0].time.split(" – ")[0]} – ${slots[slots.length - 1].time.split(" – ").pop()}`;
  const talks = schedule.filter((x) => !x.isBreak && x.session.includes(" – ")).length;

  return (
    <div className={s.agenda}>
      {overview && (
        <header className={s.overview}>
          <svg className={s.rings} viewBox="0 0 400 400" aria-hidden="true">
            {[60, 105, 150, 195].map((r) => (
              <circle key={r} cx="200" cy="200" r={r} fill="none" stroke="currentColor" strokeWidth="1" />
            ))}
            <path d="M200 5v390M5 200h390" stroke="currentColor" strokeWidth="1" />
          </svg>

          <div className={s.overviewTop}>
            <div>
              <h2 className={s.heading}>Agenda</h2>
              <p className={s.date}>{overview.dateLabel}</p>
            </div>
            {overview.registerHref && (
              <Button href={overview.registerHref} variant="white" arrow>
                Register
              </Button>
            )}
          </div>

          <dl className={s.facts}>
            <div className={s.fact}>
              <dt>Time</dt>
              <dd>{overview.timeLabel}</dd>
            </div>
            <div className={s.fact}>
              <dt>Program</dt>
              <dd>{talks} sessions</dd>
            </div>
            <div className={s.fact}>
              <dt>Conference chairman</dt>
              <dd className={s.chair}>
                <span className={s.avatar} aria-hidden="true">
                  {initials(overview.chair)}
                </span>
                {overview.chair}
              </dd>
            </div>
            <div className={`${s.fact} ${s.factWide}`}>
              <dt>Focused agenda</dt>
              <dd className={s.topics}>
                {overview.focus.join(", ")}
              </dd>
            </div>
          </dl>

          <nav className={s.jump} aria-label="Jump to part of the day">
            {groups.map((g) => (
              <a key={g.id} href={`#${g.id}`}>
                {g.track}
                <span>{g.slots[0].time.split(" – ")[0]}</span>
              </a>
            ))}
          </nav>
        </header>
      )}

      {groups.map((g) => (
        <section key={g.id} id={g.id} className={s.part} aria-labelledby={`${g.id}-title`}>
          <div className={s.partHead}>
            <h3 id={`${g.id}-title`}>{g.track}</h3>
            <p>{range(g.slots)}</p>
          </div>
          <ol className={s.list}>
            {g.slots.map((slot) => {
              const t = parse(slot, focus);
              if (slot.isBreak) {
                return (
                  <li key={slot.time} className={s.pause}>
                    <span>
                      {t.from}
                      <b>{t.title}</b>
                      {t.length}
                    </span>
                  </li>
                );
              }
              return (
                <li key={slot.time} className={`${s.card} ${t.isInterlude ? s.interlude : ""}`}>
                  <div className={s.when}>
                    <span className="sr">Starts at </span>
                    <span className={s.clock}>
                      {t.clock}
                      <small>{t.meridiem}</small>
                    </span>
                    {t.length && <span className={s.length}>{t.length}</span>}
                  </div>

                  <div className={s.what}>
                    {(t.isKeynote || t.topic) && (
                      <p className={s.tags}>
                        {t.isKeynote && <span>Keynote</span>}
                        {t.topic && <span>{t.topic}</span>}
                      </p>
                    )}
                    <h4 className={s.title}>{t.title}</h4>
                    {t.detail && <p className={s.detail}>{t.detail}</p>}
                  </div>

                  {!t.isInterlude && (
                    <div className={s.who}>
                      {t.speakers.length > 0 ? (
                        <ul className={s.speakers} aria-label={t.speakers.length > 1 ? "Speakers" : "Speaker"}>
                          {t.speakers.map((n) => (
                            <li key={n}>
                              <span className={s.avatar} aria-hidden="true">
                                {initials(n)}
                              </span>
                              {n}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className={s.tba}>Speaker to be announced</p>
                      )}
                      {t.moderators.length > 0 && (
                        <p className={s.moderators}>
                          <span>Moderated by</span>{" "}
                          {t.moderators.map((n, k) => (
                            <span key={n}>
                              {k > 0 && " and "}
                              <b>{n}</b>
                            </span>
                          ))}
                        </p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
