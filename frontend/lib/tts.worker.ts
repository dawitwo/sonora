/// <reference lib="webworker" />
// Runs Kokoro-82M (ONNX, quantized) fully inside the visitor's browser. No server involved.
import { KokoroTTS } from "kokoro-js";

const MODEL_ID = "onnx-community/Kokoro-82M-v1.0-ONNX";
let tts: KokoroTTS | null = null;

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); str(8, "WAVE");
  str(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, "data"); v.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true));
  return new Blob([buf], { type: "audio/wav" });
}

self.onmessage = async (e: MessageEvent) => {
  const { id, text, voice, speed } = e.data;
  try {
    if (!tts) {
      tts = await KokoroTTS.from_pretrained(MODEL_ID, {
        dtype: "q8",
        device: "wasm",
        progress_callback: (p: { status?: string; progress?: number }) =>
          self.postMessage({ type: "progress", status: p.status, progress: p.progress }),
      });
    }
    const parts: Float32Array[] = [];
    let rate = 24000;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for await (const chunk of tts.stream(text, { voice: voice as any, speed })) {
      parts.push(chunk.audio.audio);
      rate = chunk.audio.sampling_rate;
      self.postMessage({ type: "chunk", id, text: chunk.text });
    }
    const total = parts.reduce((n, p) => n + p.length, 0);
    const all = new Float32Array(total);
    let off = 0;
    for (const p of parts) { all.set(p, off); off += p.length; }
    self.postMessage({ type: "done", id, blob: encodeWav(all, rate) });
  } catch (err) {
    self.postMessage({ type: "error", id, message: err instanceof Error ? err.message : String(err) });
  }
};
