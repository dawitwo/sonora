import { API_URL, authHeaders } from "./api";

export type UsageKind = "tts_chars" | "stt_seconds" | "vo_seconds";
export type Usage =
  | { enabled: false }
  | {
      enabled: true;
      plan: "guest" | "free" | "premium";
      limits: Record<UsageKind, number>;
      used: Record<UsageKind, number>;
    };

export async function fetchUsage(): Promise<Usage> {
  const res = await fetch(`${API_URL}/usage`, { headers: await authHeaders() });
  if (!res.ok) throw new Error("usage unavailable");
  return res.json();
}
