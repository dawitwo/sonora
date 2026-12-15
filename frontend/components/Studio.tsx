"use client";

import { useEffect, useRef, useState } from "react";
import { FALLBACK_VOICES, TTS_MODE, Voice, fetchVoices, synthesize } from "@/lib/api";
import { synthesizeInBrowser } from "@/lib/browserTts";

const MAX_CHARS = 5000;
type Take = { id: number; text: string; voice: string; url: string };

export default function Studio() {
  const [voices, setVoices] = useState<Voice[]>(FALLBACK_VOICES);
  const [voice, setVoice] = useState("af_heart");
  const [text, setText] = useState("");
  const [speed, setSpeed] = useState(1);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [takes, setTakes] = useState<Take[]>([]);
  const nextId = useRef(1);

  useEffect(() => {
    if (TTS_MODE === "server") fetchVoices().then(setVoices).catch(() => {});
  }, []);

  async function generate() {
    setBusy(true);
    setError("");
    setStatus("Generating audio…");
    const slow =
      TTS_MODE === "server"
        ? setTimeout(() => setStatus("Waking up the server. The first request can take a minute."), 6000)
        : undefined;
    try {
      const blob =
        TTS_MODE === "browser"
          ? await synthesizeInBrowser(text, voice, speed, setStatus)
          : await synthesize(text, voice, speed);
      const url = URL.createObjectURL(blob);
      setTakes((t) => [{ id: nextId.current++, text, voice, url }, ...t]);
      setStatus("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed. Try again.");
      setStatus("");
    } finally {
      if (slow) clearTimeout(slow);
      setBusy(false);
    }
  }

  return (
    <>
      <section className="studio">
        <div className="panel">
          <h2>Script</h2>
          <textarea
            value={text}
            maxLength={MAX_CHARS}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type or paste what the voice should say."
            aria-label="Script"
          />
          <div className="meta">
            <span>{text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters</span>
          </div>
        </div>

        <div className="panel">
          <h2>Voice</h2>
          <div className="voices">
            {voices.map((v) => (
              <button key={v.id} className="voice" aria-pressed={voice === v.id} onClick={() => setVoice(v.id)}>
                <span>{v.name}</span>
                <small>{v.accent}, {v.gender}</small>
              </button>
            ))}
          </div>
          <label className="speed">
            <span>Speed</span>
            <input type="range" min={0.5} max={2} step={0.1} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
            <span>{speed.toFixed(1)}×</span>
          </label>
          <button className="go" disabled={busy || !text.trim()} onClick={generate}>
            {busy ? "Generating…" : "Generate audio"}
          </button>
          <p className={`status ${error ? "error" : ""}`} role="status">{error || status}</p>
        </div>
      </section>

      <section className="takes" aria-label="Generated audio">
        {takes.length === 0 && <p className="empty">Your generated audio will appear here.</p>}
        {takes.map((t) => (
          <div className="take" key={t.id}>
            <p>{t.text}</p>
            <audio controls src={t.url} />
            <a href={t.url} download={`sonora-${t.id}-${t.voice}.wav`}>Download WAV</a>
          </div>
        ))}
      </section>
    </>
  );
}
