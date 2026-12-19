"use server";

import { z } from "zod";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import {
  confirmEmailChange,
  resendEmailChangeCode,
  startEmailChange,
} from "@/lib/email-change";

export type EmailChangeState = {
  error?: string;
  // Set once the code has been sent: the form moves to the code step.
  request?: string;
  newEmail?: string;
  resent?: boolean;
  done?: boolean;
  // The request is dead (used, expired or unknown): start over.
  restart?: boolean;
};

const StartSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  current: z.string().min(1, "Enter your current password."),
});
const CodeSchema = z.object({
  request: z.string().uuid(),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code."),
});

async function signedInUser() {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function requestEmailChange(
  _prev: EmailChangeState,
  formData: FormData,
): Promise<EmailChangeState> {
  const ip = clientIp(headers());
  if (!rateLimit(`emailchange:${ip}`, 5, 15 * 60_000).ok) {
    return { error: "Too many attempts. Please try again in a few minutes." };
  }
  const parsed = StartSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  const { supabase, user } = await signedInUser();
  if (!user?.email) return { error: "You need to be signed in to change your email." };
  if (parsed.data.email === user.email.toLowerCase()) {
    return { error: "That is already the email on your account." };
  }

  // Re-check the password so a borrowed, still-signed-in session cannot move
  // the account to someone else's address.
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.current,
  });
  if (signInError) return { error: "Your current password is incorrect." };

  try {
    const result = await startEmailChange(user.id, parsed.data.email);
    if ("error" in result) return { error: result.error };
    return { request: result.id, newEmail: parsed.data.email };
  } catch (e) {
    console.error("[email-change] start failed:", (e as Error).message);
    return { error: "Something went wrong. Please try again." };
  }
}

export async function confirmEmailCode(
  _prev: EmailChangeState,
  formData: FormData,
): Promise<EmailChangeState> {
  const ip = clientIp(headers());
  if (!rateLimit(`emailchange-code:${ip}`, 10, 10 * 60_000).ok) {
    return { error: "Too many attempts. Please try again in a few minutes." };
  }
  const parsed = CodeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter the 6-digit code." };
  }
  const { user } = await signedInUser();
  if (!user) return { error: "You need to be signed in to change your email.", restart: true };

  try {
    const result = await confirmEmailChange(user.id, parsed.data.request, parsed.data.code);
    if ("error" in result) return { error: result.error, restart: result.restart };
    revalidatePath("/member");
    return { done: true, newEmail: result.email };
  } catch (e) {
    console.error("[email-change] confirm failed:", (e as Error).message);
    return { error: "Something went wrong. Please try again." };
  }
}

export async function resendEmailCode(
  _prev: EmailChangeState,
  formData: FormData,
): Promise<EmailChangeState> {
  const ip = clientIp(headers());
  if (!rateLimit(`emailchange-resend:${ip}`, 3, 10 * 60_000).ok) {
    return { error: "Too many requests. Please wait a few minutes before resending." };
  }
  const id = z.string().uuid().safeParse(formData.get("request"));
  const { user } = await signedInUser();
  if (!id.success || !user) return { error: "This request expired. Please start again." };
  try {
    const result = await resendEmailChangeCode(user.id, id.data);
    return "error" in result ? { error: result.error, restart: result.restart } : { resent: true };
  } catch (e) {
    console.error("[email-change] resend failed:", (e as Error).message);
    return { error: "Could not resend the code. Please try again in a moment." };
  }
}
