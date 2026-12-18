"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { fetchUsage, type Usage, type UsageKind } from "@/lib/usage";
import { USAGE_EVENT } from "@/lib/usageEvents";
import { authEnabled } from "@/lib/supabase";
import { useUser } from "@/lib/auth";
import "./usage.css";

const PLAN: Record<string, string> = { guest: "Guest", free: "Free account", premium: "Premium" };

const fmt = (kind: UsageKind, n: number) =>
  kind === "tts_chars" ? n.toLocaleString() : `${Math.round(n / 60).toLocaleString()}`;
const UNIT: Record<UsageKind, string> = { tts_chars: "characters", stt_seconds: "minutes", vo_seconds: "minutes" };

/** Shows today's allowance for one feature. Hidden when limits are not enabled on the server. */
export default function UsageBar({ kind }: { kind: UsageKind }) {
  const { user } = useUser();
  const [usage, setUsage] = useState<Usage | null>(null);
  const userId = user?.id ?? "";

  const load = useCallback(() => {
    fetchUsage().then(setUsage).catch(() => setUsage(null));
  }, []);

  useEffect(() => {
    load();
    window.addEventListener(USAGE_EVENT, load);
    return () => window.removeEventListener(USAGE_EVENT, load);
  }, [load, userId]);

  if (!usage || !usage.enabled) return null;
  const limit = usage.limits[kind];
  const used = usage.used[kind];
  const upsell = usage.plan === "guest" && authEnabled;

  if (limit === 0) {
    return (
      <p className="usage" role="status">
        This tool needs a free account. <Link href="/login">Sign in or create one</Link>.
      </p>
    );
  }

  const pct = Math.min(100, Math.round((used / limit) * 100));
  return (
    <div className="usage">
      <div className="usage-text">
        <span>
          Today: {fmt(kind, used)} of {fmt(kind, limit)} {UNIT[kind]} · {PLAN[usage.plan]}
        </span>
        {upsell && <Link href="/login">Sign in for a higher limit</Link>}
      </div>
      <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={limit} aria-valuenow={Math.min(used, limit)} aria-label="Daily usage">
        <i style={{ width: `${pct}%` }} className={pct >= 90 ? "hot" : ""} />
      </div>
    </div>
  );
}
