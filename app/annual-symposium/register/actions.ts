"use server";

import { z } from "zod";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSignup } from "@/lib/signup";
import { PROFESSION_VALUES, type Profession } from "@/lib/membership";
import { MEMBERSHIP_CHOICES, quote, tierForRole } from "@/lib/symposium";
import {
  activeMemberId,
  createRegistration,
  hasPaidRegistration,
  isActiveMember,
  type NewRegistration,
} from "@/lib/symposium-registrations";
import { registerMember, startMemberCheck } from "@/lib/symposium-verify";
import { forThisSite, getSessionContext, type Profile } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { annualSymposium } from "@/lib/site";
import { isPastDate } from "@/lib/content";
import { STATE_VALUES } from "@/lib/us-states";
import { STRIPE_LIVEMODE } from "@/lib/stripe/server";

export type RegisterState = {
  error?: string;
  // Shown next to the membership choice instead of at the bottom of the form.
  membershipError?: string;
  // Tells the form to select "I'm already a TSN member".
  switchToMember?: boolean;
  showPasswordReset?: boolean;
  // Changes on every response so the form reacts to a repeated error.
  at?: number;
};

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);

const Schema = z.object({
  role: z.enum(PROFESSION_VALUES, {
    errorMap: () => ({ message: "Choose your role." }),
  }),
  first_name: z.string().trim().min(1, "First name is required.").max(100),
  last_name: z.string().trim().min(1, "Last name is required.").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  // Optional. Saved as "" when left blank (the column does not allow null).
  phone: z
    .string()
    .trim()
    .max(40)
    .refine((v) => v === "" || v.replace(/\D/g, "").length >= 10, "Enter a valid phone number."),
  city: optional(100),
  state: optional(50).refine((v) => v === null || STATE_VALUES.includes(v), "Choose a state from the list."),
  zip: optional(20),
  membership_choice: z.enum(MEMBERSHIP_CHOICES),
});

const JoinSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirm_password: z.string(),
    consent: z.literal("on", {
      errorMap: () => ({ message: "Please accept the membership terms to continue." }),
    }),
  })
  .refine((v) => v.password === v.confirm_password, "The passwords do not match.");

const fail = (state: RegisterState): RegisterState => ({ ...state, at: Date.now() });

export async function register(
  _prev: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  if (isPastDate(annualSymposium.isoDate)) {
    return fail({ error: "Registration for this event is closed." });
  }
  const ip = clientIp(headers());
  if (!rateLimit(`symposium:${ip}`, 15, 15 * 60_000).ok) {
    return fail({ error: "Too many attempts. Please try again in a few minutes." });
  }

  const parsed = Schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return fail({ error: parsed.error.issues[0]?.message ?? "Please check your details." });
  }
  const { role, membership_choice: choice, ...person } = parsed.data;
  // The only place an amount is decided. Nothing price-related is read from the form.
  const price = quote(role, choice);
  const row: NewRegistration = {
    ...person,
    role,
    membership_choice: choice,
    ticket_cents: price.ticketCents,
    dues_cents: price.duesCents,
  };

  let next: string;
  try {
    if (await hasPaidRegistration(person.email)) {
      return fail({ error: "This email is already registered for the symposium." });
    }

    if (choice === "join") {
      const result = await join(row, role, ip, formData);
      if (typeof result !== "string") return fail(result);
      next = result;
    } else if (choice === "member") {
      const memberId = await activeMemberId(person.email);
      if (!memberId) {
        return fail({
          membershipError:
            "This email is not a TSN member. If you want to be a member, click “Join TSN and get the member rate.”",
        });
      }
      // The member price needs proof that this is their email. Signed in as
      // that member: go straight on. Anyone else: a code is emailed to it.
      const { user } = await getSessionContext();
      if (user?.id === memberId) {
        next = await registerMember(row, memberId);
      } else {
        const check = await startMemberCheck(row);
        if ("error" in check) return fail({ error: check.error });
        next = `/annual-symposium/register/verify?request=${check.id}`;
      }
    } else {
      const reg = await createRegistration(row);
      next = `/annual-symposium/register/payment?registration=${reg.id}`;
    }
  } catch (e) {
    console.error("[symposium] register failed:", (e as Error).message);
    return fail({ error: "Something went wrong. Please try again." });
  }
  redirect(next);
}

// "Join TSN and get the member rate". Returns where to go next, or an error.
async function join(
  row: NewRegistration,
  role: Profession,
  ip: string,
  formData: FormData,
): Promise<string | RegisterState> {
  if (await isActiveMember(row.email)) {
    return {
      switchToMember: true,
      membershipError:
        "This email is already a TSN member, so we selected “I'm already a TSN member” for you. Continue to register at the member rate.",
    };
  }

  const parsed = JoinSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check your details." };
  }
  // Same limit as /join: account creation and password attempts per IP.
  if (!rateLimit(`signup:${ip}`, 5, 15 * 60_000).ok) {
    return { error: "Too many attempts. Please try again in a few minutes." };
  }

  const tier = tierForRole(role);
  const signup = await createSignup({
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    password: parsed.data.password,
    profession: role,
    tier,
    phone: row.phone,
  });
  if ("error" in signup) return { error: signup.error };
  if ("userId" in signup) {
    await createRegistration({ ...row, user_id: signup.userId });
    return "/membership/verify";
  }

  // The account exists but isn't an active member (lapsed, cancelled, or never
  // paid). The password proves it's theirs; then dues + ticket are paid together.
  const { data } = await createSupabaseServerClient().auth.signInWithPassword({
    email: row.email,
    password: parsed.data.password,
  });
  if (!data.user) {
    return {
      error:
        "You already have a TSN account with this email, but your membership is not active. Enter the password for that account to renew and register.",
      showPasswordReset: true,
    };
  }
  const admin = createSupabaseAdminClient();
  const { data: own, error: readError } = await admin
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .maybeSingle();
  if (readError) throw new Error(readError.message);
  if (!own || forThisSite(own as Profile).membership_status === "active") {
    return { error: "We could not open your TSN account. Please contact us for help." };
  }
  // The test site never changes a real membership account.
  if (own.livemode && !STRIPE_LIVEMODE) {
    return { error: "This account has a real TSN membership, so it cannot be used on the test site." };
  }
  const { error } = await admin
    .from("profiles")
    .update({ tier, profession: role })
    .eq("id", own.id);
  if (error) throw new Error(error.message);
  await createRegistration({ ...row, user_id: data.user.id });
  return "/membership/payment";
}
