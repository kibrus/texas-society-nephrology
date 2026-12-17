"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { createSignup } from "@/lib/signup";
import { PROFESSION_VALUES, TIER_VALUES } from "@/lib/membership";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { headers } from "next/headers";

export type SignupState = { error?: string };

const SignupSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required."),
  last_name: z.string().trim().min(1, "Last name is required."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  profession: z.enum(PROFESSION_VALUES, {
    errorMap: () => ({ message: "Choose your profession." }),
  }),
  tier: z.enum(TIER_VALUES, {
    errorMap: () => ({ message: "Choose a membership tier." }),
  }),
  phone: z.string().trim().max(40).optional(),
  consent: z.literal("on", {
    errorMap: () => ({ message: "Please accept the membership terms to continue." }),
  }),
});

export async function startSignup(
  _prev: SignupState,
  formData: FormData,
): Promise<SignupState> {
  // Throttle signup attempts per IP (defense in depth; Supabase Auth also rate
  // limits on its side). Max 5 per 15 minutes.
  const ip = clientIp(headers());
  if (!rateLimit(`signup:${ip}`, 5, 15 * 60_000).ok) {
    return { error: "Too many attempts. Please try again in a few minutes." };
  }

  const parsed = SignupSchema.safeParse({
    first_name: formData.get("first_name"),
    last_name: formData.get("last_name"),
    email: formData.get("email"),
    password: formData.get("password"),
    profession: formData.get("profession"),
    tier: formData.get("tier"),
    phone: formData.get("phone") || undefined,
    consent: formData.get("consent"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check your details." };
  }

  const result = await createSignup({
    firstName: parsed.data.first_name,
    lastName: parsed.data.last_name,
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
    profession: parsed.data.profession,
    tier: parsed.data.tier,
    phone: parsed.data.phone ?? null,
  });
  if ("exists" in result) {
    return {
      error: "An account with this email already exists. Please sign in instead.",
    };
  }
  if ("error" in result) return { error: result.error };

  redirect("/membership/verify");
}
