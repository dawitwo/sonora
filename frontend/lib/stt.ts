import { API_URL, authHeaders } from "./api";
import { emitUsageChanged } from "./usageEvents";

export type Segment = { start: number; end: number; text: string };
export type Transcript = {
  language: string;
  language_probability: number;
  duration: number;
  text: string;
  segments: Segment[];
};

/** Keep these in sync with the backend env vars STT_MAX_UPLOAD_MB and STT_MAX_SECONDS. */
export const STT_MAX_MB = 25;
export const STT_MAX_SECONDS = 180;
export const STT_EXTENSIONS = [".mp3", ".wav", ".m4a", ".aac", ".ogg", ".oga", ".opus", ".flac", ".webm", ".mp4", ".mov", ".mkv"];

export const LANGUAGES: { code: string; label: string }[] = [
  { code: "auto", label: "Auto-detect" },
  { code: "en", label: "English" },
  { code: "am", label: "Amharic" },
  { code: "ar", label: "Arabic" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "pt", label: "Portuguese" },
  { code: "hi", label: "Hindi" },
  { code: "sw", label: "Swahili" },
  { code: "zh", label: "Chinese" },
];

export function validateFile(file: File): string | null {
  const ext = "." + (file.name.split(".").pop() ?? "").toLowerCase();
  if (!STT_EXTENSIONS.includes(ext)) return "Unsupported file type. Use MP3, WAV, M4A, OGG, FLAC, WEBM or MP4.";
  if (file.size > STT_MAX_MB * 1024 * 1024) return `File is too large. The limit is ${STT_MAX_MB} MB.`;
  if (file.size === 0) return "The file is empty.";
  return null;
}

export async function transcribe(file: File, language: string): Promise<Transcript> {
  const form = new FormData();
  form.append("file", file);
  if (language !== "auto") form.append("language", language);
  let res: Response;
  try {
    res = await fetch(`${API_URL}/transcribe`, { method: "POST", body: form, headers: await authHeaders() });
  } catch {
    throw new Error("Could not reach the server. It may be waking up. Wait a minute and try again.");
  }
  if (!res.ok) {
    let detail = "Transcription failed. Try again.";
    try {
      const body = await res.json();
      if (typeof body.detail === "string") detail = body.detail;
    } catch {}
    throw new Error(detail);
  }
  emitUsageChanged();
  return res.json();
}

const pad = (n: number, len = 2) => String(n).padStart(len, "0");

export function timestamp(sec: number, sep: "," | "." = ","): string {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return `${pad(h)}:${pad(m)}:${pad(s)}${sep}${pad(ms % 1000, 3)}`;
}

export function toSrt(segments: Segment[]): string {
  return segments.map((s, i) => `${i + 1}\n${timestamp(s.start)} --> ${timestamp(s.end)}\n${s.text}\n`).join("\n");
}

export function downloadText(filename: string, content: string, mime = "text/plain") {
  const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
