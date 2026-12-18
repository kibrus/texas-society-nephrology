import type { Profession, Tier } from "@/lib/membership";

// Symposium registration prices and roles. Shared by the form (live total) and
// the server (the amount actually charged). The server always recomputes the
// price from the role + membership choice; it never reads one from the browser.

export const SYMPOSIUM_EVENT_SLUG = "annual-symposium-2027";

export const MEMBERSHIP_CHOICES = ["non_member", "member", "join"] as const;
export type MembershipChoice = (typeof MEMBERSHIP_CHOICES)[number];

type Group = "physician" | "clinician" | "trainee";

export const ROLE_OPTIONS: { value: Profession; label: string; group: Group }[] = [
  { value: "md_do", label: "Physician (MD/DO)", group: "physician" },
  { value: "app", label: "Advanced practice provider (NP/PA)", group: "clinician" },
  { value: "nurse", label: "Nurse", group: "clinician" },
  { value: "dietician", label: "Dietitian", group: "clinician" },
  { value: "social_worker", label: "Social worker", group: "clinician" },
  { value: "medical_trainee", label: "Fellow or resident", group: "trainee" },
  { value: "student", label: "Student", group: "trainee" },
];

export const ROLE_LABELS: Record<string, string> = Object.fromEntries(
  ROLE_OPTIONS.map((r) => [r.value, r.label]),
);

// Ticket price in cents: non-member / TSN member.
const TICKET_CENTS: Record<Group, { nonMember: number; member: number }> = {
  physician: { nonMember: 10_000, member: 5_000 },
  clinician: { nonMember: 5_000, member: 2_500 },
  trainee: { nonMember: 2_500, member: 0 },
};

// Yearly dues in cents. Must match STRIPE_PRICE_FULL / STRIPE_PRICE_TRAINEE,
// which are what Stripe actually charges.
export const DUES_CENTS: Record<Tier, number> = { full: 7_500, trainee: 2_500 };

export const PRICE_TABLE = [
  { label: "Physicians (MD/DO)", ...TICKET_CENTS.physician },
  { label: "APPs, nurses, dietitians and social workers", ...TICKET_CENTS.clinician },
  { label: "Fellows, residents and students", ...TICKET_CENTS.trainee },
];

function groupOf(role: Profession): Group {
  return ROLE_OPTIONS.find((r) => r.value === role)!.group;
}

export function tierForRole(role: Profession): Tier {
  return groupOf(role) === "trainee" ? "trainee" : "full";
}

export function quote(role: Profession, choice: MembershipChoice) {
  const prices = TICKET_CENTS[groupOf(role)];
  const ticketCents = choice === "non_member" ? prices.nonMember : prices.member;
  const duesCents = choice === "join" ? DUES_CENTS[tierForRole(role)] : 0;
  return {
    ticketCents,
    // Non-member price, for showing the member discount.
    regularCents: prices.nonMember,
    duesCents,
    totalCents: ticketCents + duesCents,
  };
}

export function usd(cents: number): string {
  return cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`;
}
