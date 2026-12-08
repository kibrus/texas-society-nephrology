import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// Unsubscribe endpoint, keyed by the private per-contact token in the email.
//   - One-click (RFC 8058): Gmail/Outlook POST "List-Unsubscribe=One-Click"
//     to this URL from their own Unsubscribe button → 200.
//   - The /unsubscribe page's Confirm button POSTs a form here → redirect back
//     to the page showing "You're unsubscribed".
// GET never unsubscribes: corporate link scanners open every link in an email,
// and that must not opt people out.
export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("t") ?? "";
  const fromPage = url.searchParams.get("from") === "page";

  if (!UUID_RE.test(token)) {
    return fromPage
      ? NextResponse.redirect(new URL("/unsubscribe?status=invalid", url), 303)
      : NextResponse.json({ error: "Invalid link" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("email_contacts")
    .update({ subscribed: false, unsubscribed_at: new Date().toISOString() })
    .eq("unsubscribe_token", token)
    .select("id");

  if (error) {
    console.error("[unsubscribe] error:", error.message);
    return fromPage
      ? NextResponse.redirect(new URL(`/unsubscribe?t=${token}&status=error`, url), 303)
      : NextResponse.json({ error: "Failed" }, { status: 500 });
  }

  const status = data && data.length > 0 ? "done" : "invalid";
  return fromPage
    ? NextResponse.redirect(new URL(`/unsubscribe?status=${status}`, url), 303)
    : NextResponse.json({ ok: status === "done" });
}
