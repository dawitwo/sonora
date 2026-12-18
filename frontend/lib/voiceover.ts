import { API_URL, authHeaders } from "./api";
import { emitUsageChanged } from "./usageEvents";

export const VO_MAX_MB = 40;
export const VO_MAX_SECONDS = 180;
export const VO_EXTENSIONS = [".mp4", ".mov", ".m4v"];

export function validateVideo(file: File): string | null {
  const ext = "." + (file.name.split(".").pop() ?? "").toLowerCase();
  if (!VO_EXTENSIONS.includes(ext)) return "Use an MP4 or MOV video.";
  if (file.size > VO_MAX_MB * 1024 * 1024) return `The video is too large. The limit is ${VO_MAX_MB} MB.`;
  if (file.size === 0) return "The file is empty.";
  return null;
}

/** Sends the video and narration to the server and returns the finished MP4. */
export async function exportVoiceover(video: File, narration: Blob, originalVolume: number): Promise<Blob> {
  const form = new FormData();
  form.append("video", video);
  form.append("narration", narration, "narration.wav");
  form.append("original_volume", String(originalVolume));
  let res: Response;
  try {
    res = await fetch(`${API_URL}/voiceover`, { method: "POST", body: form, headers: await authHeaders() });
  } catch {
    throw new Error("Could not reach the server. It may be waking up. Wait a minute and try again.");
  }
  if (!res.ok) {
    let detail = "Export failed. Try again.";
    try {
      const body = await res.json();
      if (typeof body.detail === "string") detail = body.detail;
    } catch {}
    throw new Error(detail);
  }
  emitUsageChanged();
  return res.blob();
}
