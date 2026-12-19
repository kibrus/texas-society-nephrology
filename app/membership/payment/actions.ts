"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { cancelPendingJoinRegistrations } from "@/lib/symposium-registrations";

// "Pay for membership only": drops the unpaid symposium ticket that came with a
// "Join TSN" registration. The payment page then prepares a dues-only charge
// and replaces the unpaid dues-plus-ticket one.
export async function removeTicket() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  await cancelPendingJoinRegistrations(user.id);
  redirect("/membership/payment");
}
