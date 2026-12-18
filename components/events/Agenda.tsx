import type { SymposiumSlot } from "@/lib/site";
import s from "./agenda.module.css";

// The symposium agenda as a day timeline: start times down a rail, the keynote
// as the one featured block, lunch and breaks set apart from the talks.
// Used on the symposium overview and on the full schedule page.

function minutes(clock: string): number {
  const m = clock.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return 0;
  const h = (Number(m[1]) % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0);
  return h * 60 + Number(m[2]);
}

function parse(slot: SymposiumSlot) {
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

  return {
    clock,
    meridiem,
    to,
    length: length > 0 ? `${length} min` : "",
    title,
    detail,
    speakers,
    moderators: slot.moderators ? slot.moderators.split(" · ") : [],
    isKeynote,
    // A slot that is not a talk and not a break: the exhibit / poster lunch.
    isInterlude: !slot.isBreak && speakers.length === 0 && /lunch|exhibit|poster|reception|breakfast/i.test(heading),
  };
}

function People({ names }: { names: string[] }) {
  return (
    <>
      {names.map((n, i) => (
        <span key={n} className={s.person}>
          {n}
          {i < names.length - 1 && <span className="sr">, </span>}
        </span>
      ))}
    </>
  );
}

export function Agenda({ schedule }: { schedule: SymposiumSlot[] }) {
  const groups: { track: string; slots: SymposiumSlot[] }[] = [];
  for (const slot of schedule) {
    const last = groups[groups.length - 1];
    if (last && last.track === slot.track) last.slots.push(slot);
    else groups.push({ track: slot.track, slots: [slot] });
  }

  return (
    <div className={s.agenda}>
      {groups.map((g) => (
        <section key={g.track} className={s.part} aria-label={g.track}>
          <h3 className={s.partTitle}>{g.track}</h3>
          <ol className={s.list}>
            {g.slots.map((slot) => {
              const t = parse(slot);
              const kind = slot.isBreak ? s.pause : t.isKeynote ? s.keynote : t.isInterlude ? s.interlude : "";
              return (
                <li key={slot.time} className={`${s.row} ${kind}`}>
                  <div className={s.when}>
                    <span className="sr">Starts at </span>
                    <span className={s.clock}>
                      {t.clock}
                      <small>{t.meridiem}</small>
                    </span>
                    {t.length && <span className={s.length}>{t.length}</span>}
                  </div>
                  <div className={s.rail} aria-hidden="true">
                    <i />
                  </div>
                  <div className={s.what}>
                    {slot.isBreak ? (
                      <p className={s.pauseText}>{t.title}</p>
                    ) : (
                      <div className={s.block}>
                        {t.isKeynote && <p className={s.tag}>Keynote</p>}
                        <h4 className={s.title}>{t.title}</h4>
                        {t.detail && <p className={s.detail}>{t.detail}</p>}
                        {t.speakers.length > 0 && (
                          <p className={s.speakers}>
                            <span className="sr">{t.speakers.length > 1 ? "Speakers: " : "Speaker: "}</span>
                            <People names={t.speakers} />
                          </p>
                        )}
                        {!t.isInterlude && t.speakers.length === 0 && (
                          <p className={s.tba}>Speaker to be announced</p>
                        )}
                        {t.moderators.length > 0 && (
                          <p className={s.moderators}>
                            <span className={s.modLabel}>Moderated by</span>
                            <People names={t.moderators} />
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
