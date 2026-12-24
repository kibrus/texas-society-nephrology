import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { STRIPE_LIVEMODE } from "@/lib/stripe/server";
import { SYMPOSIUM_EVENT_SLUG, type GuestKind } from "@/lib/symposium";

// Free-ticket registration codes: one per sponsor, one for the host
// institution. Codes are not case sensitive and belong to this site's mode.

export type GuestCode = { code: string; kind: GuestKind; name: string };

export async function findGuestCode(input: string): Promise<GuestCode | null> {
  const code = input.trim().toUpperCase();
  if (!code || code.length > 40) return null;
  const { data, error } = await createSupabaseAdminClient()
    .from("symposium_guest_codes")
    .select("code, kind, name")
    .eq("event_slug", SYMPOSIUM_EVENT_SLUG)
    .eq("livemode", STRIPE_LIVEMODE)
    .eq("code", code)
    .eq("active", true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as GuestCode | null;
}
