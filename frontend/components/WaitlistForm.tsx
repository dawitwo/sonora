"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";

const INTERESTS = ["Voice cloning (with consent)", "API access", "Longer audio and faster speed", "Team workspace", "Something else"];

export default function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [interest, setInterest] = useState(INTERESTS[0]);
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) {
      if (SITE.contactEmail) {
        window.location.href = `mailto:${SITE.contactEmail}?subject=${encodeURIComponent("Sonora Premium waitlist")}&body=${encodeURIComponent(`Please add ${email} to the waitlist. I am interested in: ${interest}`)}`;
      } else {
        setState("error");
        setMsg("The waitlist is not connected yet. Please check back soon.");
      }
      return;
    }
    setState("busy");
    const { error } = await supabase.from("waitlist").insert({ email: email.trim(), interest });
    if (!error || error.code === "23505") {
      setState("done");
      setMsg("You are on the list. We will email you when Premium opens.");
    } else {
      setState("error");
      setMsg("Could not join the waitlist. Check the email address and try again.");
    }
  }

  if (state === "done") return <p className="wl-ok" role="status">{msg}</p>;

  return (
    <form className="wl" onSubmit={submit}>
      <label>
        <span>Email</span>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
      </label>
      <label>
        <span>What do you want most?</span>
        <select value={interest} onChange={(e) => setInterest(e.target.value)}>
          {INTERESTS.map((i) => <option key={i}>{i}</option>)}
        </select>
      </label>
      <button disabled={state === "busy"}>{state === "busy" ? "Joining…" : "Join the Premium waitlist"}</button>
      {state === "error" && <p className="wl-err" role="status">{msg}</p>}
    </form>
  );
}
