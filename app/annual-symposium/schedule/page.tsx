import { redirect } from "next/navigation";

// The full agenda lives on the symposium page; old links to this address go there.
export default function SchedulePage() {
  redirect("/annual-symposium#agenda");
}
