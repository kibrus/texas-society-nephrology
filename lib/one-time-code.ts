import "server-only";
import { createHash, randomInt, timingSafeEqual } from "node:crypto";

// 6-digit emailed codes. Only a hash is stored, salted with the request id.

export const CODE_MINUTES = 15;
export const MAX_ATTEMPTS = 5; // wrong codes per request
export const MAX_SENDS = 3; // emails per request (first + two resends)
export const MAX_REQUESTS = 5; // requests per person per 15 minutes

export function newCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashCode(id: string, code: string): string {
  return createHash("sha256").update(`${id}:${code}`).digest("hex");
}

export function codeMatches(id: string, code: string, storedHash: string): boolean {
  const given = Buffer.from(hashCode(id, code));
  const wanted = Buffer.from(storedHash);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

export const codeExpiry = () => new Date(Date.now() + CODE_MINUTES * 60_000).toISOString();
export const windowStart = () => new Date(Date.now() - 15 * 60_000).toISOString();
