"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useFormState } from "react-dom";
import { FieldLabel, FormError, SubmitButton, authField } from "@/components/auth/AuthUI";
import { TicketPrice } from "@/components/events/TicketPrice";
import type { Profession } from "@/lib/membership";
import { ROLE_OPTIONS, quote, usd, type MembershipChoice } from "@/lib/symposium";
import { OUTSIDE_US, US_STATES } from "@/lib/us-states";
import { register, type RegisterState } from "./actions";

const initialState: RegisterState = {};

const CHOICES: { value: MembershipChoice; label: string }[] = [
  { value: "non_member", label: "I'm not a member" },
  { value: "member", label: "I'm already a TSN member" },
  { value: "join", label: "Join TSN" },
];

export function RegistrationForm() {
  const [state, formAction] = useFormState(register, initialState);
  const [role, setRole] = useState<Profession | "">("");
  const [choice, setChoice] = useState<MembershipChoice>("non_member");
  const membershipRef = useRef<HTMLFieldSetElement>(null);

  // Bring a membership problem into view, next to the option it is about.
  useEffect(() => {
    if (state.switchToMember) setChoice("member");
    if (state.membershipError) {
      membershipRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [state]);

  const price = role ? quote(role, choice) : null;
  // Members pay half; trainee members attend free.
  const joinFree = role ? quote(role, "join").ticketCents === 0 : false;
  const joinLabel = joinFree
    ? "Join TSN and get your ticket free"
    : "Join TSN and get 50% off your ticket";

  return (
    <form action={formAction} className="space-y-6">
      <div>
        <FieldLabel htmlFor="role">Your role</FieldLabel>
        <select
          id="role"
          name="role"
          required
          value={role}
          onChange={(e) => setRole(e.target.value as Profession)}
          className={authField}
        >
          <option value="" disabled>
            Select your role
          </option>
          {ROLE_OPTIONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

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

      <fieldset ref={membershipRef}>
        <legend className="label">TSN membership</legend>
        <div className="grid gap-3">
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
              {c.value === "join" && (
                <span className="shrink-0 rounded-full bg-[#e7f6ec] px-2.5 py-1 text-[13px] font-bold text-[#0a6b34]">
                  {joinFree ? "Free ticket" : "-50%"}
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

      {choice === "join" && (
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

      <div className="rounded-[12px] border border-line p-5" aria-live="polite">
        {price ? (
          <dl className="grid gap-2 text-[16px]">
            {price.duesCents > 0 && (
              <div className="flex justify-between gap-4 text-slate">
                <dt>TSN membership (renews yearly at {usd(price.duesCents)})</dt>
                <dd className="font-semibold text-ink">{usd(price.duesCents)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4 text-slate">
              <dt>Symposium ticket{choice !== "non_member" && " (member discount)"}</dt>
              <dd className="font-semibold text-ink">
                <TicketPrice regularCents={price.regularCents} cents={price.ticketCents} />
              </dd>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-line pt-3">
              <dt className="font-semibold text-navy">Total today</dt>
              <dd className="text-[24px] font-bold text-navy">{usd(price.totalCents)}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-[15px] text-slate">Select your role to see your total.</p>
        )}
      </div>

      <FormError message={state.error} />
      {state.showPasswordReset && (
        <p className="text-[15px] text-slate">
          <Link href="/forgot-password" className="font-semibold text-navy underline">
            Forgot your password?
          </Link>
        </p>
      )}

      <SubmitButton
        label={
          choice === "join"
            ? "Continue to verification"
            : price?.totalCents === 0
              ? "Complete registration"
              : "Continue to payment"
        }
        pendingLabel="Please wait..."
      />
    </form>
  );
}
