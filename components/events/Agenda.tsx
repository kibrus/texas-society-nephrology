import type { SymposiumSlot } from "@/lib/site";
import s from "./agenda.module.css";

// The symposium programme as a plain table, one per part of the day:
// time, session, speaker, moderator. Laid out like the printed agenda so it is
// easy to scan. On a phone each row stacks.

function slug(text: string) {
  return "agenda-" + text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// "10:00 AM – 10:30 AM" → "10:00 – 10:30 AM"; keeps both when AM turns to PM.
function shortTime(time: string) {
  const [from, to = ""] = time.split(" – ");
  const [fromClock, fromHalf] = from.split(" ");
  return to.endsWith(fromHalf) ? `${fromClock} – ${to}` : time;
}

function parse(slot: SymposiumSlot) {
  const i = slot.session.lastIndexOf(" – ");
  const heading = i === -1 ? slot.session : slot.session.slice(0, i);
  const speakers = i === -1 ? [] : slot.session.slice(i + 3).split(" · ");
  // "IgA Nephropathy Update: KDIGO 2025 ..." → title + supporting line.
  // "Keynote: ..." stays whole.
  const colon = /^keynote:/i.test(heading) ? -1 : heading.indexOf(": ");
  return {
    title: colon === -1 ? heading : heading.slice(0, colon),
    detail: colon === -1 ? "" : heading.slice(colon + 2),
    speakers,
    moderators: slot.moderators ? slot.moderators.split(" · ") : [],
    // A meal or the exhibit hall: no speaker expected. A sponsored lecture
    // over a meal is still a talk.
    isInterlude:
      speakers.length === 0 &&
      /lunch|exhibit|poster|reception|breakfast/i.test(heading) &&
      !/lecture/i.test(heading),
  };
}

export type AgendaPart = { track: string; id: string; range: string; slots: SymposiumSlot[] };

// The schedule split into its parts of the day, in order.
export function agendaParts(schedule: SymposiumSlot[]): AgendaPart[] {
  const parts: AgendaPart[] = [];
  for (const slot of schedule) {
    const last = parts[parts.length - 1];
    if (last && last.track === slot.track) last.slots.push(slot);
    else parts.push({ track: slot.track, id: slug(slot.track), range: "", slots: [slot] });
  }
  for (const p of parts) {
    const from = p.slots[0].time.split(" – ")[0];
    const to = p.slots[p.slots.length - 1].time.split(" – ").pop();
    p.range = `${from} – ${to}`;
  }
  return parts;
}

function Names({ names }: { names: string[] }) {
  return (
    <>
      {names.map((n) => (
        <span key={n} className={s.name}>
          {n}
        </span>
      ))}
    </>
  );
}

export function Agenda({ schedule }: { schedule: SymposiumSlot[] }) {
  return (
    <div className={s.agenda}>
      {agendaParts(schedule).map((part) => (
        <section key={part.id} id={part.id} className={s.part} aria-labelledby={`${part.id}-title`}>
          <div className={s.partHead}>
            <h2 id={`${part.id}-title`}>{part.track}</h2>
            <p>{part.range}</p>
          </div>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Time</th>
                <th scope="col">Session</th>
                <th scope="col">Speaker</th>
                <th scope="col">Moderator</th>
              </tr>
            </thead>
            <tbody>
              {part.slots.map((slot) => {
                const t = parse(slot);
                if (slot.isBreak || t.isInterlude) {
                  return (
                    <tr key={slot.time} className={slot.isBreak ? s.break : s.interlude}>
                      <td className={s.time}>{shortTime(slot.time)}</td>
                      <td colSpan={3} className={s.session}>
                        {t.title}
                      </td>
                    </tr>
                  );
                }
                return (
                  <tr key={slot.time}>
                    <td className={s.time}>{shortTime(slot.time)}</td>
                    <th scope="row" className={s.session}>
                      {t.title}
                      {t.detail && <span className={s.detail}>{t.detail}</span>}
                    </th>
                    <td data-label="Speaker">
                      {t.speakers.length > 0 ? (
                        <Names names={t.speakers} />
                      ) : (
                        <span className={s.tba}>To be announced</span>
                      )}
                    </td>
                    <td data-label="Moderator" className={t.moderators.length ? undefined : s.empty}>
                      <Names names={t.moderators} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
