"use client";

import { useEffect, useRef, useState } from "react";
import {
  LANGUAGES, STT_EXTENSIONS, STT_MAX_MB, STT_MAX_SECONDS,
  Transcript, downloadText, timestamp, toSrt, transcribe, validateFile,
} from "@/lib/stt";
import Recorder from "./Recorder";
import "./transcriber.css";

export default function Transcriber() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [language, setLanguage] = useState("auto");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Transcript | null>(null);
  const [copied, setCopied] = useState(false);
  const [dragging, setDragging] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  function pick(f: File | undefined | null) {
    if (!f) return;
    const problem = validateFile(f);
    setResult(null);
    setError(problem ?? "");
    if (problem) return setFile(null);
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  }

  async function run() {
    if (!file) return;
    setBusy(true);
    setError("");
    setResult(null);
    setStatus("Uploading and transcribing…");
    const slow = setTimeout(
      () => setStatus("Still working. Longer files and a sleeping server take extra time."),
      8000,
    );
    try {
      setResult(await transcribe(file, language));
      setStatus("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Transcription failed. Try again.");
      setStatus("");
    } finally {
      clearTimeout(slow);
      setBusy(false);
    }
  }

  function seek(t: number) {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = t;
    a.play().catch(() => {});
  }

  async function copy() {
    if (!result) return;
    await navigator.clipboard.writeText(result.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const base = (file?.name ?? "transcript").replace(/\.[^.]+$/, "");

  return (
    <>
      <section className="panel">
        <h2>Audio or video file</h2>
        <label
          className={`drop ${dragging ? "drag" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]); }}
        >
          <input
            type="file"
            accept={STT_EXTENSIONS.join(",")}
            onChange={(e) => pick(e.target.files?.[0])}
          />
          <strong>{file ? file.name : "Drop a file here, or click to choose"}</strong>
          <span>
            {file
              ? `${(file.size / 1024 / 1024).toFixed(1)} MB`
              : `MP3, WAV, M4A, OGG, FLAC, WEBM, MP4. Up to ${STT_MAX_MB} MB and ${STT_MAX_SECONDS / 60} minutes.`}
          </span>
        </label>

        <Recorder onRecorded={pick} disabled={busy} />

        {previewUrl && <audio ref={audioRef} className="preview" controls src={previewUrl} />}

        <div className="row">
          <label className="lang">
            <span>Language</span>
            <select value={language} onChange={(e) => setLanguage(e.target.value)}>
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
          </label>
          <button className="go inline" disabled={busy || !file} onClick={run}>
            {busy ? "Transcribing…" : "Transcribe"}
          </button>
        </div>
        <p className={`status ${error ? "error" : ""}`} role="status">{error || status}</p>
        <p className="note">Your file is processed in memory and is not kept after the transcript is returned.</p>
      </section>

      {result && (
        <section className="panel result" aria-label="Transcript">
          <div className="result-head">
            <h2>Transcript</h2>
            <small>
              {result.language.toUpperCase()} · {Math.round(result.duration)} s
              {result.segments.length === 0 && " · no speech detected"}
            </small>
          </div>
          <div className="actions">
            <button onClick={copy}>{copied ? "Copied" : "Copy text"}</button>
            <button onClick={() => downloadText(`${base}.txt`, result.text)}>Download .txt</button>
            <button onClick={() => downloadText(`${base}.srt`, toSrt(result.segments), "application/x-subrip")}>
              Download .srt subtitles
            </button>
          </div>
          <ol className="segments">
            {result.segments.map((s, i) => (
              <li key={i}>
                <button className="time" onClick={() => seek(s.start)} aria-label={`Play from ${timestamp(s.start, ".")}`}>
                  {timestamp(s.start, ".").slice(0, 8)}
                </button>
                <span>{s.text}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
