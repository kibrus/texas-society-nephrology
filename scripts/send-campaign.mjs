// Sends a TSN announcement email (HTML file) to the mailing list in
// public.email_contacts, one personal email per person, each with its own
// Unsubscribe link and Gmail/Outlook one-click unsubscribe headers.
//
// ALWAYS test first. Default mode sends ONLY to contacts marked is_test.
//
//   Test (default):
//     node scripts/send-campaign.mjs --html "<file.html>" --subject "<subject>" --audience non_member --name <campaign-id>
//
//   See who a real send would go to (sends nothing):
//     ... --real --dry
//
//   Real send (only after the test is approved):
//     ... --real --yes
//
// --audience  member | non_member | all     (who the email is for)
// --name      short id for this campaign, e.g. 2026-12-chawla-recording.
//             Real sends are recorded per (campaign, email), so re-running the
//             same real send never emails anyone twice.
// --site      base URL for unsubscribe links (default https://www.txsocietyofnephrology.org)
//
// Skips anyone who unsubscribed. Real sends require EMAIL_POSTAL_ADDRESS in
// .env.local (US CAN-SPAM: commercial email must show a physical address).
// Put {{UNSUBSCRIBE_URL}} in the HTML to place the link yourself; otherwise a
// footer with the link (and the address) is added at the bottom.

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";

// --- args --------------------------------------------------------------------
const argv = process.argv.slice(2);
const flag = (n) => argv.includes(`--${n}`);
const opt = (n) => {
  const i = argv.indexOf(`--${n}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const htmlPath = opt("html");
const subjectBase = opt("subject");
const audience = opt("audience");
const name = opt("name");
const site = (opt("site") || "https://www.txsocietyofnephrology.org").replace(/\/$/, "");
const real = flag("real");
const dry = flag("dry");
const yes = flag("yes");

function die(msg) {
  console.error(`ABORT: ${msg}`);
  process.exit(1);
}
if (!htmlPath || !subjectBase || !audience || !name) {
  die('missing arguments. Need --html, --subject, --audience (member|non_member|all) and --name.');
}
if (!["member", "non_member", "all"].includes(audience)) die("--audience must be member, non_member or all.");
if (!/^[a-z0-9][a-z0-9-]{2,60}$/.test(name)) die("--name must be lowercase letters, numbers and dashes.");
if (!fs.existsSync(htmlPath)) die(`HTML file not found: ${htmlPath}`);

// --- env ---------------------------------------------------------------------
const envPath = path.resolve(process.cwd(), ".env.local");
if (!fs.existsSync(envPath)) die(".env.local not found. Run this from the project root.");
for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const need = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SECRET_KEY", "RESEND_API_KEY", "EMAIL_FROM", "EMAIL_REPLY_TO"];
for (const k of need) if (!process.env[k]) die(`${k} is not set in .env.local`);
const postal = (process.env.EMAIL_POSTAL_ADDRESS || "").trim();
if (real && !dry && !postal) {
  die("EMAIL_POSTAL_ADDRESS is not set in .env.local. A physical mailing address is required by law for real sends.");
}
if (real && !dry && !yes) die("real send needs --yes (and the test email must be approved first).");

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const resend = new Resend(process.env.RESEND_API_KEY);

// --- recipients --------------------------------------------------------------
let q = supabase
  .from("email_contacts")
  .select("id, email, first_name, audience, is_test, unsubscribe_token")
  .eq("subscribed", true)
  .order("email");
if (!real) q = q.eq("is_test", true);
else if (audience !== "all") q = q.eq("audience", audience);
const { data: contacts, error } = await q;
if (error) die(`could not read email_contacts: ${error.message}`);

let recipients = contacts ?? [];
if (real) {
  // Skip anyone this campaign already reached (safe re-runs).
  const keys = recipients.map((c) => `campaign:${name}:${c.email}`);
  const { data: sent } = await supabase.from("email_deliveries").select("dedupe_key").in("dedupe_key", keys);
  const done = new Set((sent ?? []).map((r) => r.dedupe_key));
  const before = recipients.length;
  recipients = recipients.filter((c) => !done.has(`campaign:${name}:${c.email}`));
  if (before !== recipients.length) console.log(`Skipping ${before - recipients.length} already sent for "${name}".`);
}

const subject = real ? subjectBase : `[TEST] ${subjectBase}`;
console.log(`\nMode: ${real ? "REAL" : "TEST (is_test contacts only)"}${dry ? " — DRY RUN, nothing sent" : ""}`);
console.log(`Audience: ${audience}   Campaign: ${name}`);
console.log(`Subject: ${subject}`);
console.log(`Recipients (${recipients.length}):`);
for (const c of recipients) console.log(`  - ${c.email}  [${c.audience}${c.is_test ? ", test" : ""}]`);
if (dry || recipients.length === 0) process.exit(0);

// --- build + send ------------------------------------------------------------
const template = fs.readFileSync(htmlPath, "utf8");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function footer(unsubUrl) {
  const addr = postal ? `<br>${esc(postal)}` : "";
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="padding:4px 16px 28px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:19px;color:#6b7a8a;">
You are receiving this email because you subscribed to updates from the Texas Society of Nephrology.${addr}<br>
<a href="${unsubUrl}" style="color:#475a6d;text-decoration:underline;">Unsubscribe</a> from these emails.
</td></tr></table>`;
}

function personalize(c) {
  const unsubPage = `${site}/unsubscribe?t=${c.unsubscribe_token}`;
  let html = template;
  if (html.includes("{{UNSUBSCRIBE_URL}}")) {
    html = html.split("{{UNSUBSCRIBE_URL}}").join(unsubPage);
    if (postal) html = html.split("{{POSTAL_ADDRESS}}").join(esc(postal));
  } else {
    html = html.replace(/<\/body>/i, `${footer(unsubPage)}</body>`);
  }
  const text =
    html
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, "$2 ($1)")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|tr|h1|h2|td)>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&bull;/g, "•")
      .replace(/&mdash;/g, "—")
      .replace(/[ \t]+/g, " ")
      .replace(/\n\s*\n\s*\n+/g, "\n\n")
      .trim();
  return { html, text, unsubPage };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0;
let failed = 0;
for (const c of recipients) {
  const key = `campaign:${name}:${c.email}`;
  if (real) {
    const { error: claimErr } = await supabase
      .from("email_deliveries")
      .insert({ dedupe_key: key, type: `campaign:${name}`, recipient: c.email });
    if (claimErr) {
      console.log(`  skip ${c.email} (${claimErr.code === "23505" ? "already sent" : claimErr.message})`);
      continue;
    }
  }
  const { html, text } = personalize(c);
  const oneClick = `${site}/api/unsubscribe?t=${c.unsubscribe_token}`;
  try {
    const { error: sendErr } = await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to: c.email,
      reply_to: process.env.EMAIL_REPLY_TO,
      subject,
      html,
      text,
      headers: {
        "List-Unsubscribe": `<${oneClick}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });
    if (sendErr) throw new Error(sendErr.message);
    ok += 1;
    console.log(`  sent ${c.email}`);
    if (real) {
      await supabase.from("email_contacts").update({ last_emailed_at: new Date().toISOString() }).eq("id", c.id);
    }
  } catch (e) {
    failed += 1;
    console.log(`  FAILED ${c.email}: ${e.message}`);
    if (real) await supabase.from("email_deliveries").delete().eq("dedupe_key", key);
  }
  await sleep(600); // stay under Resend's rate limit
}
console.log(`\nDone. Sent ${ok}, failed ${failed}.`);
