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
  { value: "pharmacist", label: "Pharmacist (PharmD)", group: "clinician" },
  { value: "dietician", label: "Dietitian", group: "clinician" },
  { value: "social_worker", label: "Social worker", group: "clinician" },
  { value: "medical_trainee", label: "Fellow or resident", group: "trainee" },
  { value: "student", label: "Student", group: "trainee" },
];

// Code guests (sponsor guests, host institution) can also pick "Not listed"
// and type their own role. It has no price, so paid tickets never offer it.
export const OTHER_ROLE = "other";
export const OTHER_ROLE_LABEL = "Not listed";

export const ROLE_LABELS: Record<string, string> = {
  ...Object.fromEntries(ROLE_OPTIONS.map((r) => [r.value, r.label])),
  [OTHER_ROLE]: OTHER_ROLE_LABEL,
};

// The role to show for a registration: what the guest typed, or the list label.
export function roleLabel(r: { role: string; role_other?: string | null }): string {
  return (r.role === OTHER_ROLE && r.role_other?.trim()) || ROLE_LABELS[r.role] || r.role;
}

// Ticket price in cents: non-member / TSN member.
const TICKET_CENTS: Record<Group, { nonMember: number; member: number }> = {
  physician: { nonMember: 12_500, member: 10_000 },
  clinician: { nonMember: 7_500, member: 5_000 },
  trainee: { nonMember: 2_500, member: 0 },
};

// Yearly dues in cents. Must match STRIPE_PRICE_FULL / STRIPE_PRICE_TRAINEE,
// which are what Stripe actually charges.
export const DUES_CENTS: Record<Tier, number> = { full: 7_500, trainee: 2_500 };

export const PRICE_TABLE = [
  { label: "Physicians (MD/DO)", ...TICKET_CENTS.physician },
  { label: "APPs, PharmDs, nurses, dietitians and social workers", ...TICKET_CENTS.clinician },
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

// Registration codes (sponsors, host institution) make the ticket free.
export type GuestKind = "sponsor" | "host_institution";

export const REGISTRATION_TYPE_LABELS: Record<string, string> = {
  standard: "Standard",
  sponsor: "Sponsor guest",
  host_institution: "Host institution",
};

// "Sponsor guest: Acme" / "Host institution: UT/UH San Antonio"; "" for standard.
export function guestLabel(type: string, guestOf: string | null): string {
  if (type === "standard" || !guestOf) return "";
  return `${REGISTRATION_TYPE_LABELS[type] ?? type}: ${guestOf}`;
}

// The ticket cards on the registration form: three paid tickets and two that
// need a registration code. `group` ties a paid card to its roles and prices.
export const HOST_INSTITUTION_NAME = "UT/UH San Antonio";

export type TicketCard = "physician" | "clinician" | "trainee" | "sponsor" | "host_institution";

export const PAID_TICKETS: {
  id: Group;
  title: string;
  detail: string;
  nonMember: number;
  member: number;
}[] = [
  { id: "physician", title: "Physician", detail: "MD / DO", ...TICKET_CENTS.physician },
  {
    id: "clinician",
    title: "APP and allied professional",
    detail: "NP/PA, PharmD, nurse, dietitian, social worker",
    ...TICKET_CENTS.clinician,
  },
  {
    id: "trainee",
    title: "Fellow, resident or student",
    detail: "Trainees and students",
    ...TICKET_CENTS.trainee,
  },
];

// Code tickets left off the ticket cards page. They still work: the
// direct link (/annual-symposium/register?ticket=sponsor) still opens the form.
export const HIDDEN_TICKET_CARDS: GuestKind[] = ["sponsor", "host_institution"];

export const CODE_TICKETS: { id: GuestKind; title: string; detail: string }[] = [
  {
    id: "sponsor",
    title: "Sponsor or exhibitor guest",
    detail: "Complimentary with the code TSN gave your company",
  },
  {
    id: "host_institution",
    title: HOST_INSTITUTION_NAME,
    detail: "Complimentary for the host institution, with its code",
  },
];
