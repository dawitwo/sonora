"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authEnabled, supabase } from "@/lib/supabase";
import "./auth.css";

export default function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  if (!authEnabled || !supabase) {
    return (
      <div className="panel auth">
        <h2>Accounts are not set up yet</h2>
        <p>The tools on this site work without an account. Accounts will let you save Studio projects.</p>
        <p className="note">Site owner: follow docs/accounts.md to connect Supabase, then redeploy.</p>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    setMsg("");
    if (mode === "up") {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) setError(error.message);
      else if (!data.session) setMsg("Check your email and click the confirmation link, then sign in.");
      else router.push("/studio");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
      else router.push("/studio");
    }
    setBusy(false);
  }

  return (
    <form className="panel auth" onSubmit={submit}>
      <h2>{mode === "in" ? "Sign in" : "Create your free account"}</h2>
      <label>
        <span>Email</span>
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label>
        <span>Password</span>
        <input
          type="password" required minLength={8}
          autoComplete={mode === "in" ? "current-password" : "new-password"}
          value={password} onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <button className="go" disabled={busy}>{busy ? "Please wait…" : mode === "in" ? "Sign in" : "Create account"}</button>
      <p className={`status ${error ? "error" : ""}`} role="status">{error || msg}</p>
      <button type="button" className="linklike" onClick={() => { setMode(mode === "in" ? "up" : "in"); setError(""); setMsg(""); }}>
        {mode === "in" ? "New here? Create a free account" : "Already have an account? Sign in"}
      </button>
    </form>
  );
}
