import "server-only";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Profession, Tier } from "@/lib/membership";
import { SIGNUP_EMAIL_COOKIE } from "@/app/membership/signup-shared";

// Creates a TSN account the one and only way: unconfirmed auth user + emailed
// code + parked draft. Used by /join and by symposium registration ("Join TSN").
// The caller validates input, rate limits, and redirects to /membership/verify.

export type CreateSignupResult =
  | { userId: string }
  | { exists: true }
  | { error: string };

export async function createSignup(args: {
  firstName: string;
  lastName: string;
  email: string; // lowercased
  password: string;
  profession: Profession;
  tier: Tier;
  phone: string | null;
}): Promise<CreateSignupResult> {
  const supabase = createSupabaseServerClient();

  // Creates an UNCONFIRMED auth user and emails a verification code. No session
  // is issued until the OTP is verified. Requires the Supabase project to have
  // email confirmation enabled with a token-based "Confirm signup" template.
  const { data, error } = await supabase.auth.signUp({
    email: args.email,
    password: args.password,
  });

  if (error) {
    // Log the real cause (e.g. Supabase SMTP / Resend domain not verified) for
    // server-side debugging. Safe: this message never contains the password.
    console.error("[signup] auth.signUp failed:", error.message);
    return { error: "Could not start signup. Please try again." };
  }

  // Supabase returns a user with an empty identities array when the email is
  // already registered (enumeration protection). Treat that as "already exists".
  if (data.user && (data.user.identities?.length ?? 0) === 0) {
    return { exists: true };
  }
  if (!data.user) {
    return { error: "Could not start signup. Please try again." };
  }

  // Park the applicant's details until the OTP is verified. Passwords are never
  // stored here — they went straight to Supabase Auth above. Service-role write
  // because signup_drafts has RLS enabled with no policies.
  const admin = createSupabaseAdminClient();
  const { error: draftError } = await admin.from("signup_drafts").upsert({
    id: data.user.id,
    first_name: args.firstName,
    last_name: args.lastName,
    email: args.email,
    profession: args.profession,
    tier: args.tier,
    phone: args.phone,
  });
  if (draftError) {
    console.error("[signup] signup_drafts upsert failed:", draftError.message);
    return { error: "Could not start signup. Please try again." };
  }

  cookies().set(SIGNUP_EMAIL_COOKIE, args.email, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 30,
  });

  return { userId: data.user.id };
}
