"use server";

import { z } from "zod";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { confirmMemberCode, resendMemberCode } from "@/lib/symposium-verify";

export type CodeState = { error?: string; restart?: boolean; resent?: boolean };

const Id = z.string().uuid();
const Code = z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code.");

export async function confirmCode(_prev: CodeState, formData: FormData): Promise<CodeState> {
  const ip = clientIp(headers());
  if (!rateLimit(`symposium-code:${ip}`, 10, 10 * 60_000).ok) {
    return { error: "Too many attempts. Please try again in a few minutes." };
  }
  const id = Id.safeParse(formData.get("request"));
  if (!id.success) return { error: "This registration expired. Please start again.", restart: true };
  const code = Code.safeParse(formData.get("code"));
  if (!code.success) return { error: code.error.issues[0]?.message ?? "Enter the 6-digit code." };

  let result: Awaited<ReturnType<typeof confirmMemberCode>>;
  try {
    result = await confirmMemberCode(id.data, code.data);
  } catch (e) {
    console.error("[symposium] code check failed:", (e as Error).message);
    return { error: "Something went wrong. Please try again." };
  }
  if ("error" in result) return result;
  redirect(result.next);
}

export async function resendCode(_prev: CodeState, formData: FormData): Promise<CodeState> {
  const ip = clientIp(headers());
  if (!rateLimit(`symposium-code-resend:${ip}`, 3, 10 * 60_000).ok) {
    return { error: "Too many requests. Please wait a few minutes before resending." };
  }
  const id = Id.safeParse(formData.get("request"));
  if (!id.success) return { error: "This registration expired. Please start again.", restart: true };
  try {
    const result = await resendMemberCode(id.data);
    return "error" in result ? result : { resent: true };
  } catch (e) {
    console.error("[symposium] code resend failed:", (e as Error).message);
    return { error: "Could not resend the code. Please try again in a moment." };
  }
}
