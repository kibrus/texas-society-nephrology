import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { stripe, STRIPE_LIVEMODE } from "@/lib/stripe/server";
import { invoicePdf, invoiceReceiptPdf } from "@/lib/receipts";

// Opens a member's own invoice or receipt as a TSN PDF, made on request from
// Stripe's payment record (Stripe's own links expire and show a postal address).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const back = (path: string) => NextResponse.redirect(new URL(path, req.url));
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return back("/sign-in");

  // RLS also limits this to the caller's own rows; profile_id keeps admins to theirs.
  const { data: payment } = await supabase
    .from("payments")
    .select("stripe_invoice_id")
    .eq("id", params.id)
    .eq("profile_id", user.id)
    .eq("livemode", STRIPE_LIVEMODE)
    .maybeSingle();
  if (!payment?.stripe_invoice_id) return back("/member/invoices");

  try {
    const invoice = await stripe.invoices.retrieve(payment.stripe_invoice_id);
    const receipt = new URL(req.url).searchParams.get("doc") === "receipt";
    const pdf = await (receipt ? invoiceReceiptPdf(invoice) : invoicePdf(invoice));
    const name = `TSN-${receipt ? "receipt" : "invoice"}-${(invoice.number ?? "payment").replace(/[^\w-]/g, "")}.pdf`;
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${name}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    console.error("[invoices] could not open:", (e as Error).message);
  }
  return back("/member/invoices?error=1");
}
