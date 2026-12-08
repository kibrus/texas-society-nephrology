"use client";

import { useState } from "react";

// Footer "Stay Informed" signup → POST /api/subscribe (adds to email_contacts).
export function SubscribeForm() {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setState("sending");
    setMessage("");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.get("email"), company: data.get("company") }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Something went wrong. Please try again.");
      setState("done");
      setMessage("Thanks! You're subscribed to TSN updates.");
      form.reset();
    } catch (err) {
      setState("error");
      setMessage((err as Error).message);
    }
  }

  return (
    <>
      <form className="sub" onSubmit={onSubmit} noValidate={false}>
        <label className="sr" htmlFor="footer-email">
          Email address
        </label>
        <input
          id="footer-email"
          name="email"
          type="email"
          required
          placeholder="Enter your email"
          maxLength={254}
          autoComplete="email"
        />
        {/* Honeypot: hidden from people, filled by bots. */}
        <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="sr" />
        <button type="submit" disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : "Subscribe"}
        </button>
      </form>
      <p role="status" aria-live="polite" className="sub-msg" style={{ marginTop: 10, fontSize: 14, minHeight: 20, color: state === "error" ? "#ffb4b4" : "#cfe3d4" }}>
        {message}
      </p>
    </>
  );
}
