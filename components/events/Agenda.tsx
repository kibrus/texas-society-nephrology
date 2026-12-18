import type { SymposiumSlot } from "@/lib/site";

// The symposium agenda, grouped by part of the day. Used on the symposium
// overview and on the full schedule page.
function split(session: string) {
  const i = session.lastIndexOf(" – ");
  return i === -1
    ? { title: session, speakers: "" }
    : { title: session.slice(0, i), speakers: session.slice(i + 3) };
}

export function Agenda({ schedule }: { schedule: SymposiumSlot[] }) {
  const groups: { track: string; slots: SymposiumSlot[] }[] = [];
  for (const slot of schedule) {
    const last = groups[groups.length - 1];
    if (last && last.track === slot.track) last.slots.push(slot);
    else groups.push({ track: slot.track, slots: [slot] });
  }

  return (
    <div className="grid gap-10">
      {groups.map((g) => (
        <section key={g.track} aria-label={g.track}>
          <h3 className="rv flex items-center gap-4 text-[14px] font-semibold uppercase tracking-[0.08em] text-muted">
            {g.track}
            <span aria-hidden className="h-px flex-1 bg-line" />
          </h3>
          <ol className="mt-4 grid gap-2.5">
            {g.slots.map((slot, i) => {
              const { title, speakers } = split(slot.session);
              if (slot.isBreak) {
                return (
                  <li
                    key={slot.time}
                    className="rv grid gap-1 px-5 py-1.5 text-[14.5px] text-muted sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5"
                  >
                    <span className="tabular-nums">{slot.time}</span>
                    <span>{title}</span>
                  </li>
                );
              }
              return (
                <li
                  key={slot.time}
                  className="card-line rv grid gap-1.5 px-5 py-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5"
                  style={{ transitionDelay: `${Math.min(i, 6) * 0.04}s` }}
                >
                  <span className="text-[14px] font-semibold tabular-nums text-navy">
                    <span className="sr">Time: </span>
                    {slot.time}
                  </span>
                  <span>
                    <span className="block text-[17px] font-semibold leading-snug text-ink">{title}</span>
                    {speakers && (
                      <span className="mt-1 block text-[15px] text-slate">{speakers}</span>
                    )}
                    {slot.moderators && (
                      <span className="mt-0.5 block text-[14px] text-muted">
                        {slot.moderators.includes(" · ") ? "Moderators" : "Moderator"}: {slot.moderators}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
