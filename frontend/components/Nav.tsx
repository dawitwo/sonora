"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authEnabled, supabase } from "@/lib/supabase";
import { useUser } from "@/lib/auth";
import "./nav.css";

const LINKS = [
  { href: "/text-to-speech", label: "Text to speech" },
  { href: "/transcribe", label: "Speech to text" },
  { href: "/studio", label: "Studio" },
  { href: "/voiceover", label: "Voice-over" },
];

export default function Nav() {
  const path = (usePathname() ?? "/").replace(/\/$/, "") || "/";
  const { user } = useUser();
  const router = useRouter();

  return (
    <header className="topbar">
      <Link href="/" className="logo" aria-label="Sonora home">Sonora</Link>
      <nav className="nav" aria-label="Tools">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}>
            {l.label}
          </Link>
        ))}
      </nav>
      {authEnabled && (
        <div className="account">
          {user ? (
            <>
              <span className="who">{user.email}</span>
              <button onClick={async () => { await supabase?.auth.signOut(); router.push("/"); }}>Sign out</button>
            </>
          ) : (
            <Link className="signin" href="/login">Sign in</Link>
          )}
        </div>
      )}
    </header>
  );
}
