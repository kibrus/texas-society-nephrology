"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { FieldLabel, FormError, authField } from "@/components/auth/AuthUI";
import { Icon } from "@/components/ui";
import { Summary, journeyStyles as j } from "@/components/symposium/Journey";
import type { Profession } from "@/lib/membership";
import {
  CODE_TICKETS,
  PAID_TICKETS,
  OTHER_ROLE,
  OTHER_ROLE_LABEL,
  ROLE_LABELS,
  ROLE_OPTIONS,
  quote,
  usd,
  type MembershipChoice,
  type TicketCard,
} from "@/lib/symposium";
import { OUTSIDE_US, US_STATES } from "@/lib/us-states";
import { checkGuestCode, register, type RegisterState } from "./actions";

const initialState: RegisterState = {};

const CHOICES: { value: MembershipChoice; label: string }[] = [
  { value: "non_member", label: "I'm not a member" },
  { value: "member", label: "I'm already a TSN member" },
  { value: "join", label: "Join TSN" },
];

const RATE_NOTES: Record<MembershipChoice, string> = {
  non_member: "Non-member rate",
  member: "TSN member rate",
  join: "TSN member rate, with a new membership",
};

const isCodeTicket = (t: TicketCard | "") => t === "sponsor" || t === "host_institution";

function SectionTitle({ n, children }: { n: number; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 font-serif text-[1.35rem] font-bold leading-snug text-navy">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy font-sans text-[15px] font-bold text-white">
        {n}
      </span>
      {children}
    </h2>
  );
}

function Submit({ label, className = "" }: { label: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className={`btn btn-red ${className}`}
    >
      {pending ? "Please wait..." : label}
      {!pending && <Icon name="arrow" size={16} className="arrow" />}
    </button>
  );
}

export function RegistrationForm({ initialTicket }: { initialTicket: TicketCard }) {
  const [state, formAction] = useFormState(register, initialState);
  // The ticket was chosen on the cards page. It only changes here when a code
  // belongs to the other code ticket.
  const [ticket, setTicket] = useState<TicketCard | "">(initialTicket);
  const [role, setRole] = useState<Profession | typeof OTHER_ROLE | "">(
    initialTicket === "physician" ? "md_do" : "",
  );
  const [choice, setChoice] = useState<MembershipChoice>("non_member");
  // Registration code (sponsor guests, host institution): free ticket.
  const [code, setCode] = useState("");
  const [guestOf, setGuestOf] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const ticketRef = useRef<HTMLFieldSetElement>(null);
  const membershipRef = useRef<HTMLFieldSetElement>(null);

  const codeTicket = isCodeTicket(ticket);
  const guest = codeTicket && guestOf !== null;
  const paid = PAID_TICKETS.find((t) => t.id === ticket);
  const roles = paid ? ROLE_OPTIONS.filter((r) => r.group === paid.id) : ROLE_OPTIONS;

  async function applyCode() {
    if (checking) return;
    if (!code.trim()) {
      setCodeError("Enter your registration code.");
      return;
    }
    setChecking(true);
    setCodeError(null);
    const result = await checkGuestCode(code);
    setChecking(false);
    if ("error" in result) {
      setGuestOf(null);
      setCodeError(result.error);
    } else {
      setGuestOf(result.guestOf);
      // A sponsor code typed under the other card: move to the right card.
      setTicket(result.kind);
    }
  }

  // Bring a problem into view, next to the part of the form it is about.
  useEffect(() => {
    if (state.switchToMember) setChoice("member");
    if (state.codeError) {
      setGuestOf(null);
      setCodeError(state.codeError);
      ticketRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    if (state.membershipError) {
      membershipRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [state]);

  // Prices come from the same table the server charges from.
  const paidRole = role === OTHER_ROLE ? "" : role;
  const price = paid ? quote(paidRole || roles[0].value, choice) : null;
  const joinQuote = paid ? quote(paidRole || roles[0].value, "join") : null;
  const joinFree = joinQuote?.ticketCents === 0;
  const joinSaving = joinQuote ? usd(joinQuote.regularCents - joinQuote.ticketCents) : null;
  const joinLabel = joinFree
    ? "Join TSN and get your ticket free"
    : joinSaving
      ? `Join TSN and save ${joinSaving} on your ticket`
      : "Join TSN and get the member rate";

  const total = guest ? "$0" : price ? usd(price.totalCents) : undefined;
  const submitLabel = codeTicket
    ? "Complete registration"
    : choice === "join"
      ? "Continue to verification"
      : price?.totalCents === 0
        ? "Complete registration"
        : "Continue to payment";

  const codeCard = CODE_TICKETS.find((t) => t.id === ticket);
  const summaryTicket = codeCard
    ? codeCard.title
    : paid
      ? role
        ? ROLE_LABELS[role]
        : paid.title
      : undefined;
  const summaryNote = codeCard
    ? guest
      ? "Complimentary registration"
      : "Enter your code to continue"
    : paid
      ? RATE_NOTES[choice]
      : undefined;
  const summaryFoot = guest
    ? "No payment is required."
    : !price
      ? undefined
      : choice === "join"
        ? `Membership renews yearly at ${usd(price.duesCents)} until you cancel.`
        : choice === "member"
          ? "We confirm your membership before you pay."
          : price.totalCents === 0
            ? "No payment is required."
            : "You pay by card on the next step.";

  let n = 0;

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (codeTicket && !guest) {
          // Check the code first, so nobody is sent on without a valid one.
          e.preventDefault();
          ticketRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
          void applyCode();
        }
      }}
      className={j.grid}
    >
      <div className={`${j.panel} space-y-10`}>
        <fieldset ref={ticketRef}>
          <legend className="contents">
            <SectionTitle n={++n}>Your ticket</SectionTitle>
          </legend>
          <div className={`${j.chosen} mt-5`}>
            <div className="min-w-0">
              <p className="text-[18px] font-bold leading-snug text-navy">
                {(paid ?? codeCard)?.title}
              </p>
              <p className="mt-0.5 text-[14.5px] text-slate">
                {paid
                  ? `Non-member ${usd(paid.nonMember)}, TSN member ${paid.member === 0 ? "free" : usd(paid.member)}`
                  : "Free with a registration code"}
              </p>
            </div>
            <Link
              href="/annual-symposium/register"
              className="shrink-0 text-[15px] font-semibold text-navy underline underline-offset-4"
            >
              Change ticket
            </Link>
          </div>

          {codeTicket && (
            <div className="mt-4 rounded-[14px] border border-line bg-surface-2 p-5">
              <FieldLabel htmlFor="guest_code">Registration code</FieldLabel>
              <div className="flex gap-3">
                <input
                  id="guest_code"
                  name="guest_code"
                  maxLength={40}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    setGuestOf(null);
                    setCodeError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void applyCode();
                    }
                  }}
                  aria-describedby="guest-code-status"
                  className={`${authField} min-w-0 flex-1 uppercase`}
                />
                <button
                  type="button"
                  onClick={() => void applyCode()}
                  disabled={checking || guest}
                  className="btn btn-navy shrink-0 !px-6"
                >
                  {checking ? "Checking..." : guest ? "Applied" : "Apply"}
                </button>
              </div>
              <div id="guest-code-status" aria-live="polite">
                {guest ? (
                  <p className="mt-3 flex items-start gap-2 rounded-[10px] bg-[#e7f6ec] px-3.5 py-2.5 text-[15px] font-semibold text-[#0a6b34]">
                    <Icon name="check" size={17} className="mt-[2px] shrink-0" />
                    Code applied. {guestOf}. Your ticket is free.
                  </p>
                ) : codeError ? (
                  <div className="mt-3">
                    <FormError message={codeError} />
                  </div>
                ) : (
                  <p className="mt-2 text-[14px] text-slate">
                    Enter the code you were given, then choose Apply.
                  </p>
                )}
              </div>
            </div>
          )}

          {ticket &&
            (roles.length === 1 ? (
              <input type="hidden" name="role" value={roles[0].value} />
            ) : (
              <div className="mt-5 max-w-md">
                <FieldLabel htmlFor="role">Your role</FieldLabel>
                <select
                  id="role"
                  name="role"
                  required
                  value={role}
                  onChange={(e) => setRole(e.target.value as Profession | typeof OTHER_ROLE)}
                  className={authField}
                >
                  <option value="" disabled>
                    Select your role
                  </option>
                  {roles.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                  {codeTicket && <option value={OTHER_ROLE}>{OTHER_ROLE_LABEL}</option>}
                </select>
                {codeTicket && role === OTHER_ROLE && (
                  <div className="mt-4">
                    <FieldLabel htmlFor="role_other">Enter your role</FieldLabel>
                    <input
                      id="role_other"
                      name="role_other"
                      type="text"
                      required
                      maxLength={80}
                      autoComplete="organization-title"
                      autoFocus
                      className={authField}
                    />
                  </div>
                )}
              </div>
            ))}
        </fieldset>

        {codeTicket && <input type="hidden" name="membership_choice" value="non_member" />}

        {paid && (
          <fieldset ref={membershipRef}>
            <legend className="contents">
              <SectionTitle n={++n}>TSN membership</SectionTitle>
            </legend>
            <div className="mt-5 grid gap-3">
              {CHOICES.map((c) => (
                <label
                  key={c.value}
                  className="flex cursor-pointer items-center gap-3 rounded-[12px] border border-[#cdd6e0] bg-white p-4 transition-[border-color,box-shadow] hover:border-navy/50 has-[:checked]:border-navy has-[:checked]:shadow-[0_0_0_3px_rgba(0,40,85,0.15)]"
                >
                  <input
                    type="radio"
                    name="membership_choice"
                    value={c.value}
                    checked={choice === c.value}
                    onChange={() => setChoice(c.value)}
                    className="h-4 w-4 shrink-0 accent-navy"
                  />
                  <span className="min-w-0 flex-1 text-[16px] font-semibold text-navy">
                    {c.value === "join" ? joinLabel : c.label}
                  </span>
                  {c.value === "join" && joinSaving && (
                    <span className="shrink-0 rounded-full bg-[#e7f6ec] px-2.5 py-1 text-[13px] font-bold text-[#0a6b34]">
                      {joinFree ? "Free ticket" : `-${joinSaving}`}
                    </span>
                  )}
                </label>
              ))}
            </div>
            {choice === "member" && (
              <p className="mt-2.5 text-[14px] text-slate">
                Use the email address of your TSN membership.
              </p>
            )}
            {state.membershipError && choice === "member" && (
              <div className="mt-3">
                <FormError message={state.membershipError} />
              </div>
            )}
          </fieldset>
        )}

        <div>
          <SectionTitle n={++n}>Your details</SectionTitle>
          <div className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="first_name">First name</FieldLabel>
                <input id="first_name" name="first_name" required maxLength={100} autoComplete="given-name" className={authField} />
              </div>
              <div>
                <FieldLabel htmlFor="last_name">Last name</FieldLabel>
                <input id="last_name" name="last_name" required maxLength={100} autoComplete="family-name" className={authField} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="reg_email">Email</FieldLabel>
                <input id="reg_email" name="email" type="email" required maxLength={254} autoComplete="email" className={authField} />
              </div>
              <div>
                <FieldLabel htmlFor="phone">Phone (optional)</FieldLabel>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  maxLength={40}
                  autoComplete="tel"
                  aria-describedby="phone-hint"
                  className={authField}
                />
                <p id="phone-hint" className="mt-1.5 text-[14px] text-slate">
                  For conference updates.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
              <div>
                <FieldLabel htmlFor="city">City (optional)</FieldLabel>
                <input id="city" name="city" maxLength={100} autoComplete="address-level2" className={authField} />
              </div>
              <div>
                <FieldLabel htmlFor="state">State (optional)</FieldLabel>
                <select id="state" name="state" defaultValue="" autoComplete="address-level1" className={authField}>
                  <option value="">Select state</option>
                  {US_STATES.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name}
                    </option>
                  ))}
                  <option value={OUTSIDE_US}>{OUTSIDE_US}</option>
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="zip">ZIP (optional)</FieldLabel>
                <input id="zip" name="zip" maxLength={20} autoComplete="postal-code" className={authField} />
              </div>
            </div>

            {choice === "join" && paid && (
              <div className="space-y-5 rounded-[12px] border border-line bg-surface-2 p-5">
                <p className="text-[15px] leading-relaxed text-slate">
                  Create your TSN account. We will email you a 6-digit code, then you pay for your
                  membership and ticket together.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="password">Password</FieldLabel>
                    <input
                      id="password"
                      name="password"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      aria-describedby="password-hint"
                      className={authField}
                    />
                    <p id="password-hint" className="mt-1.5 text-[14px] text-slate">
                      At least 8 characters.
                    </p>
                  </div>
                  <div>
                    <FieldLabel htmlFor="confirm_password">Confirm password</FieldLabel>
                    <input
                      id="confirm_password"
                      name="confirm_password"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      className={authField}
                    />
                  </div>
                </div>
                <label className="flex items-start gap-3 text-[15px] leading-relaxed text-slate">
                  <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 flex-shrink-0 accent-navy" />
                  <span>
                    I agree to the TSN{" "}
                    <Link href="/terms" target="_blank" className="font-semibold text-navy underline">
                      membership terms
                    </Link>{" "}
                    and{" "}
                    <Link href="/privacy" target="_blank" className="font-semibold text-navy underline">
                      privacy policy
                    </Link>
                    , and to annual auto-renewing dues until I cancel.
                  </span>
                </label>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <FormError message={state.error} />
          {state.showPasswordReset && (
            <p className="text-[15px] text-slate">
              <Link href="/forgot-password" className="font-semibold text-navy underline">
                Forgot your password?
              </Link>
            </p>
          )}
          {/* On a phone the button lives in the bar at the bottom. */}
          <Submit label={submitLabel} className={`w-full ${j.desktopOnly}`} />
        </div>
      </div>

      <Summary
        hideOnPhone
        ticket={summaryTicket}
        note={summaryNote}
        total={total}
        foot={summaryFoot}
        lines={
          price && price.duesCents > 0
            ? [
                ["Symposium ticket", price.ticketCents === 0 ? "Free" : usd(price.ticketCents)],
                ["TSN membership, first year", usd(price.duesCents)],
              ]
            : []
        }
      />

      <div className={j.bar}>
        <span aria-live="polite">
          <span className={j.barLabel}>{summaryTicket ?? "Total"}</span>
          <span className={j.barTotal}>{total ?? "Choose a ticket"}</span>
        </span>
        <Submit label={codeTicket || price?.totalCents === 0 ? "Complete" : "Continue"} className="btn-sm shrink-0" />
      </div>
    </form>
  );
}
