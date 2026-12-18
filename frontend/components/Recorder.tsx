"use client";

import { useEffect, useRef, useState } from "react";
import { STT_MAX_SECONDS } from "@/lib/stt";
import "./recorder.css";

const TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

function supportedType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  return TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
}

function extension(mime: string): string {
  if (mime.includes("mp4")) return ".m4a";
  if (mime.includes("ogg")) return ".ogg";
  return ".webm";
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

type Props = { onRecorded: (file: File) => void; disabled?: boolean };

export default function Recorder({ onRecorded, disabled }: Props) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const [supported, setSupported] = useState(true);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setSupported(typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia);
    return () => release();
  }, []);

  function release() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (recorder.current && recorder.current.state !== "inactive") {
      recorder.current.onstop = null;
      recorder.current.stop();
    }
    recorder.current = null;
  }

  async function start() {
    setError("");
    let media: MediaStream;
    try {
      media = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      setError(
        name === "NotAllowedError" || name === "SecurityError"
          ? "Microphone access was blocked. Allow it in the address bar, then try again."
          : "No microphone was found on this device.",
      );
      return;
    }
    stream.current = media;
    const type = supportedType();
    const rec = type ? new MediaRecorder(media, { mimeType: type }) : new MediaRecorder(media);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      const mime = rec.mimeType || type || "audio/webm";
      const file = new File(chunks, `recording-${Date.now()}${extension(mime)}`, { type: mime });
      release();
      setRecording(false);
      onRecorded(file);
    };
    recorder.current = rec;
    rec.start();
    setSeconds(0);
    setRecording(true);
    const began = Date.now();
    timer.current = setInterval(() => {
      const s = (Date.now() - began) / 1000;
      setSeconds(s);
      if (s >= STT_MAX_SECONDS - 1) stop();
    }, 250);
  }

  function stop() {
    if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
  }

  if (!supported) {
    return <p className="rec-note">Recording is not available in this browser. Upload a file instead.</p>;
  }

  return (
    <div className="rec">
      {recording ? (
        <>
          <span className="rec-dot" aria-hidden="true" />
          <span role="timer" aria-live="off">Recording {clock(seconds)} / {clock(STT_MAX_SECONDS)}</span>
          <button type="button" className="rec-stop" onClick={stop}>Stop and use recording</button>
        </>
      ) : (
        <button type="button" disabled={disabled} onClick={start}>🎙️ Record with your microphone</button>
      )}
      {error && <p className="rec-error" role="alert">{error}</p>}
    </div>
  );
}
