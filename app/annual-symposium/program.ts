import { annualSymposium, type SymposiumSlot } from "@/lib/site";

export type Slot = SymposiumSlot;

// "When the Kidneys Fail, the Brain Pays – Dr. Jochen Reiser" → title + speaker.
export function splitSession(session: string): { title: string; speaker?: string } {
  const i = session.lastIndexOf(" – ");
  if (i === -1) return { title: session };
  return { title: session.slice(0, i), speaker: session.slice(i + 3) };
}

// "11:15 AM – 11:45 AM" → "11:15 AM"
export function startTime(time: string): string {
  return time.split(" – ")[0];
}

// A few named talks for the hero panel (not the introduction or closing).
export function programHighlights(): Slot[] {
  return annualSymposium.schedule
    .filter((s) => {
      const { title, speaker } = splitSession(s.session);
      return Boolean(speaker) && !/^introduc/i.test(title);
    })
    .slice(0, 5);
}
