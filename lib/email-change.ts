import "server-only";
import { randomUUID } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { stripe, STRIPE_LIVEMODE } from "@/lib/stripe/server";
import { sendTransactionalEmail } from "@/lib/email/send";
import { emailChangeCodeEmail, emailChangedEmail } from "@/lib/email/templates";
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

// "Change my email". Members cannot edit profiles.email themselves; the only
// way is here: the caller has already checked the current password, a code goes
// to the NEW address, and only the right code switches the sign-in email, the
// profile, the Stripe customer and the member's symposium registrations.

type Result<T> = T | { error: string; restart?: boolean };

const TAKEN = "That email is already used by another TSN account.";

function table() {
  return createSupabaseAdminClient().from("email_change_codes");
}

async function emailTaken(email: string, userId: string): Promise<boolean> {
  const { data, error } = await createSupabaseAdminClient()
    .from("profiles")
    .select("id")
    .ilike("email", email.replace(/[\\%_]/g, "\\$&"))
    .neq("id", userId)
    .limit(1);
  if (error) throw new Error(error.message);
  return data.length > 0;
}

async function send(id: string, email: string, code: string, n: number) {
  await sendTransactionalEmail({
    dedupeKey: `email_change_code:${id}:${n}`,
    type: "email_change_code",
    to: email,
    ...emailChangeCodeEmail({ code, minutes: CODE_MINUTES }),
  });
}

export async function startEmailChange(
  userId: string,
  newEmail: string,
): Promise<Result<{ id: string }>> {
  const { count, error: countError } = await table()
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", windowStart());
  if (countError) throw new Error(countError.message);
  if ((count ?? 0) >= MAX_REQUESTS) {
    return { error: "Too many requests. Please try again in a few minutes." };
  }
  if (await emailTaken(newEmail, userId)) return { error: TAKEN };

  const id = randomUUID();
  const code = newCode();
  const { error } = await table().insert({
    id,
    user_id: userId,
    new_email: newEmail,
    code_hash: hashCode(id, code),
    expires_at: codeExpiry(),
  });
  if (error) throw new Error(error.message);
  await send(id, newEmail, code, 1);
  return { id };
}

async function openRequest(userId: string, id: string) {
  const { data, error } = await table()
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .is("used_at", null)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function resendEmailChangeCode(
  userId: string,
  id: string,
): Promise<Result<{ ok: true }>> {
  const request = await openRequest(userId, id);
  if (!request) return { error: "This request expired. Please start again.", restart: true };
  if (request.sends >= MAX_SENDS) {
    return { error: "We already sent this code several times. Please start again.", restart: true };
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
  await send(id, request.new_email, code, request.sends + 1);
  return { ok: true };
}

export async function confirmEmailChange(
  userId: string,
  id: string,
  code: string,
): Promise<Result<{ email: string }>> {
  const request = await openRequest(userId, id);
  if (!request) return { error: "This request expired. Please start again.", restart: true };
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

  const { data: claimed, error: claimError } = await table()
    .update({ used_at: new Date().toISOString() })
    .eq("id", id)
    .is("used_at", null)
    .select("id");
  if (claimError) throw new Error(claimError.message);
  if (claimed.length === 0) return { error: "This code was already used.", restart: true };

  const admin = createSupabaseAdminClient();
  const newEmail = request.new_email;
  const { data: profile, error: readError } = await admin
    .from("profiles")
    .select("email, first_name, stripe_customer_id, livemode")
    .eq("id", userId)
    .maybeSingle();
  if (readError) throw new Error(readError.message);
  if (!profile) return { error: "We could not find your account.", restart: true };
  const oldEmail = profile.email;
  if (await emailTaken(newEmail, userId)) return { error: TAKEN, restart: true };

  // 1. Sign-in email. Refused by Supabase if another login already has it.
  const { error: authError } = await admin.auth.admin.updateUserById(userId, {
    email: newEmail,
    email_confirm: true,
  });
  if (authError) return { error: TAKEN, restart: true };

  // 2. Profile. If this fails, put the sign-in email back so the two never differ.
  const { error: profileError } = await admin
    .from("profiles")
    .update({ email: newEmail })
    .eq("id", userId);
  if (profileError) {
    await admin.auth.admin.updateUserById(userId, { email: oldEmail, email_confirm: true });
    if (profileError.code === "23505") return { error: TAKEN, restart: true };
    throw new Error(profileError.message);
  }

  // 3. Best effort from here on: the account itself is already switched.
  // Their symposium registrations follow them, so the "one ticket per person"
  // check keeps working.
  const { error: regError } = await admin
    .from("symposium_registrations")
    .update({ email: newEmail })
    .eq("user_id", userId)
    .eq("email", oldEmail.toLowerCase());
  if (regError) console.error("[email-change] registrations not moved:", regError.message);

  // Stripe receipts go to the customer email. Only this site's own customer.
  if (profile.stripe_customer_id && profile.livemode === STRIPE_LIVEMODE) {
    try {
      await stripe.customers.update(profile.stripe_customer_id, { email: newEmail });
    } catch (e) {
      console.error("[email-change] Stripe customer not updated:", (e as Error).message);
    }
  }

  await sendTransactionalEmail({
    dedupeKey: `email_changed:${id}`,
    type: "email_changed",
    to: oldEmail,
    ...emailChangedEmail({ firstName: profile.first_name, newEmail }),
  });

  return { email: newEmail };
}
