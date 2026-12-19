import "server-only";
import { randomUUID } from "node:crypto";
import {
  CODE_MINUTES,
  MAX_ATTEMPTS,
  MAX_REQUESTS,
  MAX_SENDS,
  codeExpiry,
  codeMatches,
  hashCode,
  newCode,
  windowStart,
} from "@/lib/one-time-code";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { STRIPE_LIVEMODE } from "@/lib/stripe/server";
import { sendTransactionalEmail } from "@/lib/email/send";
import { symposiumCodeEmail } from "@/lib/email/templates";
import { archiveLater } from "@/lib/archive";
import {
  activeMemberId,
  completeRegistration,
  createRegistration,
  hasPaidRegistration,
  type NewRegistration,
} from "@/lib/symposium-registrations";

// The member ticket price is only given to someone who proves they own an
// active member's email: either they are signed in as that member, or they
// enter a 6-digit code we email to that address. The validated form waits in
// symposium_email_codes until the code is entered; only then is the real
// registration created.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function table() {
  return createSupabaseAdminClient().from("symposium_email_codes");
}

async function send(id: string, email: string, code: string, n: number) {
  await sendTransactionalEmail({
    dedupeKey: `symposium_code:${id}:${n}`,
    type: "symposium_code",
    to: email,
    ...symposiumCodeEmail({ code, minutes: CODE_MINUTES }),
  });
}

// Parks the validated registration and emails the code. Call only for an email
// that is an active member. Returns the request id for the code page.
export async function startMemberCheck(
  row: NewRegistration,
): Promise<{ id: string } | { error: string }> {
  const since = windowStart();
  const { count, error: countError } = await table()
    .select("id", { count: "exact", head: true })
    .eq("email", row.email)
    .gte("created_at", since);
  if (countError) throw new Error(countError.message);
  if ((count ?? 0) >= MAX_REQUESTS) {
    return { error: "Too many codes were sent to this email. Please try again in a few minutes." };
  }

  const id = randomUUID();
  const code = newCode();
  const { error } = await table().insert({
    id,
    livemode: STRIPE_LIVEMODE,
    email: row.email,
    details: row,
    code_hash: hashCode(id, code),
    expires_at: codeExpiry(),
  });
  if (error) throw new Error(error.message);
  await send(id, row.email, code, 1);
  return { id };
}

// The open request behind a code page, or null if it is unknown, used or from
// the other site.
export async function getMemberCheck(id: string | undefined) {
  if (!id || !UUID.test(id)) return null;
  const { data, error } = await table()
    .select("*")
    .eq("id", id)
    .eq("livemode", STRIPE_LIVEMODE)
    .is("used_at", null)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function resendMemberCode(id: string): Promise<{ ok: true } | { error: string }> {
  const request = await getMemberCheck(id);
  if (!request) return { error: "This registration expired. Please start again." };
  if (request.sends >= MAX_SENDS) {
    return { error: "We already sent this code several times. Please start the registration again." };
  }
  const code = newCode();
  const { data, error } = await table()
    .update({
      code_hash: hashCode(id, code),
      expires_at: codeExpiry(),
      attempts: 0,
      sends: request.sends + 1,
    })
    .eq("id", id)
    .eq("sends", request.sends)
    .select("id");
  if (error) throw new Error(error.message);
  if (data.length === 0) return { error: "Please wait a moment and try again." };
  await send(id, request.email, code, request.sends + 1);
  return { ok: true };
}

// Checks the code. On success creates the registration at the member price and
// returns where to go next (payment, or confirmation for a free ticket).
export async function confirmMemberCode(
  id: string,
  code: string,
): Promise<{ next: string } | { error: string; restart?: boolean }> {
  const request = await getMemberCheck(id);
  if (!request) return { error: "This registration expired. Please start again.", restart: true };
  if (new Date(request.expires_at) < new Date()) {
    return { error: "That code has expired. Use “Resend code” to get a new one." };
  }
  if (request.attempts >= MAX_ATTEMPTS) {
    return { error: "Too many wrong codes. Use “Resend code” to get a new one." };
  }

  // Count the attempt before comparing, so guesses cannot be raced.
  const { data: counted, error: countError } = await table()
    .update({ attempts: request.attempts + 1 })
    .eq("id", id)
    .eq("attempts", request.attempts)
    .select("id");
  if (countError) throw new Error(countError.message);
  if (counted.length === 0) return { error: "Please try again." };

  if (!codeMatches(id, code, request.code_hash)) {
    return { error: "That code is incorrect. Please try again." };
  }

  // Single use: only the request that flips used_at goes on.
  const { data: claimed, error: claimError } = await table()
    .update({ used_at: new Date().toISOString() })
    .eq("id", id)
    .is("used_at", null)
    .select("id");
  if (claimError) throw new Error(claimError.message);
  if (claimed.length === 0) return { error: "This code was already used.", restart: true };

  // Things may have changed while they were reading their email.
  const memberId = await activeMemberId(request.email);
  if (!memberId) {
    return { error: "This email is no longer an active TSN member.", restart: true };
  }
  if (await hasPaidRegistration(request.email)) {
    return { error: "This email is already registered for the symposium.", restart: true };
  }

  return { next: await registerMember(request.details as NewRegistration, memberId) };
}

// Creates a member-price registration for someone whose ownership of the member
// email is already proven. Free tickets are completed on the spot.
export async function registerMember(row: NewRegistration, memberId: string): Promise<string> {
  const reg = await createRegistration({ ...row, user_id: memberId });
  if (reg.ticket_cents === 0) {
    await completeRegistration(reg.id);
    archiveLater({ registrationId: reg.id });
    return `/annual-symposium/register/confirmation?registration=${reg.id}`;
  }
  return `/annual-symposium/register/payment?registration=${reg.id}`;
}
