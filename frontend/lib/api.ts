/** "browser" (default): runs Kokoro in the visitor's browser, no backend. "server": calls the FastAPI backend. */
export const TTS_MODE = (process.env.NEXT_PUBLIC_TTS_MODE ?? "browser") as "browser" | "server";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

export type Voice = { id: string; name: string; lang: string; gender: string; accent: string };

export const FALLBACK_VOICES: Voice[] = [
  { id: "af_heart", name: "Heart", lang: "a", gender: "female", accent: "American" },
  { id: "af_bella", name: "Bella", lang: "a", gender: "female", accent: "American" },
  { id: "af_nicole", name: "Nicole", lang: "a", gender: "female", accent: "American" },
  { id: "am_adam", name: "Adam", lang: "a", gender: "male", accent: "American" },
  { id: "am_michael", name: "Michael", lang: "a", gender: "male", accent: "American" },
  { id: "bf_emma", name: "Emma", lang: "b", gender: "female", accent: "British" },
  { id: "bm_george", name: "George", lang: "b", gender: "male", accent: "British" },
];

export async function fetchVoices(): Promise<Voice[]> {
  const res = await fetch(`${API_URL}/voices`);
  if (!res.ok) throw new Error("Could not load voices");
  return (await res.json()).voices;
}

export async function synthesize(text: string, voice: string, speed: number): Promise<Blob> {
  const res = await fetch(`${API_URL}/tts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, voice, speed }),
  });
  if (!res.ok) {
    let detail = "Generation failed. Try again.";
    try {
      const body = await res.json();
      if (typeof body.detail === "string") detail = body.detail;
    } catch {}
    throw new Error(detail);
  }
  return res.blob();
}
