import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { rateLimit, clientIp } from "@/lib/rate-limit";

// Footer "Stay Informed" form. Adds the address to email_contacts as an
// opted-in non-member (or re-subscribes someone who had opted out). Existing
// members keep their "member" audience — the membership trigger owns that.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const ip = clientIp(request.headers);
    const limit = rateLimit(`subscribe:${ip}`, 5, 10 * 60_000);
    if (!limit.ok) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
      );
    }

    const { email, company } = await request.json();

    // Honeypot: bots fill the hidden field. Pretend success.
    if (typeof company === "string" && company.trim() !== "") {
      return NextResponse.json({ ok: true });
    }

    const addr = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!addr || addr.length > 254 || !EMAIL_RE.test(addr)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const admin = createSupabaseAdminClient();
    const { data: existing } = await admin
      .from("email_contacts")
      .select("id, subscribed")
      .eq("email", addr)
      .maybeSingle();

    if (existing) {
      if (!existing.subscribed) {
        await admin
          .from("email_contacts")
          .update({ subscribed: true, subscribed_at: new Date().toISOString(), unsubscribed_at: null })
          .eq("id", existing.id);
      }
    } else {
      const { error } = await admin
        .from("email_contacts")
        .insert({ email: addr, source: "website_form", audience: "non_member" });
      // 23505 = someone inserted the same address concurrently; that's fine.
      if (error && error.code !== "23505") throw error;
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[subscribe] error:", (err as Error).message);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
