export function encodeWav(samples: Float32Array, rate: number): Blob {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); str(8, "WAVE");
  str(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, "data"); v.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true));
  return new Blob([buf], { type: "audio/wav" });
}

/** Join several audio clips into one mono WAV with a pause between them. */
export async function mixBlobs(blobs: Blob[], gapSeconds: number): Promise<Blob> {
  const ctx = new AudioContext();
  try {
    const bufs = await Promise.all(blobs.map(async (b) => ctx.decodeAudioData(await b.arrayBuffer())));
    const rate = bufs[0].sampleRate;
    const gap = Math.round(gapSeconds * rate);
    const total = bufs.reduce((n, b) => n + b.length, 0) + gap * (bufs.length - 1);
    const out = new Float32Array(total);
    let offset = 0;
    for (const b of bufs) {
      out.set(b.getChannelData(0), offset);
      offset += b.length + gap;
    }
    return encodeWav(out, rate);
  } finally {
    ctx.close();
  }
}

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Put silence in front of a clip so narration can start a few seconds into a video. */
export async function padStart(blob: Blob, seconds: number): Promise<Blob> {
  if (seconds <= 0) return blob;
  const ctx = new AudioContext();
  try {
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    const lead = Math.round(seconds * buf.sampleRate);
    const out = new Float32Array(lead + buf.length);
    out.set(buf.getChannelData(0), lead);
    return encodeWav(out, buf.sampleRate);
  } finally {
    ctx.close();
  }
}
