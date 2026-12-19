"use client";

import { useFormState, useFormStatus } from "react-dom";
import { Button } from "@/components/ui";
import {
  FieldLabel,
  FormError,
  FormSuccess,
  SubmitButton,
  authField,
} from "@/components/auth/AuthUI";
import {
  confirmEmailCode,
  requestEmailChange,
  resendEmailCode,
  type EmailChangeState,
} from "./actions";

const initialState: EmailChangeState = {};

function ResendButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="font-semibold text-navy underline decoration-navy/30 underline-offset-4 hover:decoration-navy disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "Sending..." : "Resend code"}
    </button>
  );
}

export function ChangeEmailForm({ currentEmail }: { currentEmail: string }) {
  const [start, startAction] = useFormState(requestEmailChange, initialState);
  const [confirm, confirmAction] = useFormState(confirmEmailCode, initialState);
  const [resend, resendAction] = useFormState(resendEmailCode, initialState);

  if (confirm.done) {
    return (
      <div className="text-center" role="status">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-navy text-white">
          <svg className="success-check" width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>
        <h2 className="font-serif text-[22px] font-bold text-navy">Email updated</h2>
        <p className="mx-auto mt-2 max-w-xs text-[16px] text-slate">
          Sign in with{" "}
          <span className="break-all font-semibold text-ink">{confirm.newEmail}</span> from now on.
        </p>
        <div className="mt-7">
          <Button href="/member" arrow>
            Back to my account
          </Button>
        </div>
      </div>
    );
  }

  // The code can no longer be used: say why and offer a fresh start.
  if (confirm.restart || resend.restart) {
    return (
      <div className="space-y-5">
        <FormError message={confirm.restart ? confirm.error : resend.error} />
        {/* A full page load clears the form state. */}
        <a href="/member/email" className="btn btn-navy">
          Start again
        </a>
      </div>
    );
  }

  if (start.request) {
    return (
      <div className="space-y-5">
        <p className="text-[16px] leading-relaxed text-slate">
          We sent a 6-digit code to{" "}
          <span className="break-all font-semibold text-ink">{start.newEmail}</span>. Enter it below
          to switch your account to that address.
        </p>
        <p className="rounded-[10px] border border-line bg-surface px-4 py-3 text-[15px] text-slate">
          <span className="font-semibold text-ink">Don&apos;t see it?</span> Please check your spam or
          junk folder.
        </p>

        <form action={confirmAction} className="space-y-4">
          <input type="hidden" name="request" value={start.request} />
          <div>
            <FieldLabel htmlFor="code">Verification code</FieldLabel>
            <input
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              placeholder="123456"
              className={`${authField} text-center !text-[20px] font-semibold tracking-[0.3em]`}
            />
          </div>
          <FormError message={confirm.error} />
          <SubmitButton label="Confirm new email" pendingLabel="Checking..." />
        </form>

        <div className="flex flex-wrap items-center gap-2 text-[15px] text-slate">
          <span>Didn&apos;t get it?</span>
          <form action={resendAction}>
            <input type="hidden" name="request" value={start.request} />
            <ResendButton />
          </form>
        </div>
        {resend.resent && <FormSuccess>A new code is on its way.</FormSuccess>}
        <FormError message={resend.error} />
      </div>
    );
  }

  return (
    <form action={startAction} className="space-y-5">
      <p className="text-[16px] leading-relaxed text-slate">
        Your email now:{" "}
        <span className="break-all font-semibold text-ink">{currentEmail}</span>
      </p>
      <div>
        <FieldLabel htmlFor="email">New email</FieldLabel>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          placeholder="you@example.com"
          className={authField}
        />
      </div>
      <div>
        <FieldLabel htmlFor="current">Current password</FieldLabel>
        <input
          id="current"
          name="current"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className={authField}
        />
      </div>

      <FormError message={start.error} />

      <SubmitButton label="Send code" pendingLabel="Sending..." />
    </form>
  );
}
