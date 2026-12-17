"use client";

import { useEffect, useRef, useState } from "react";
import { FALLBACK_VOICES, TTS_MODE, Voice, fetchVoices, synthesize } from "@/lib/api";
import { synthesizeInBrowser } from "@/lib/browserTts";
import { downloadBlob, padStart } from "@/lib/audio";
import { VO_EXTENSIONS, VO_MAX_MB, VO_MAX_SECONDS, exportVoiceover, validateVideo } from "@/lib/voiceover";
import "./voiceover.css";

const MAX_CHARS = 5000;

export default function VoiceOver() {
  const [video, setVideo] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [videoSecs, setVideoSecs] = useState(0);
  const [script, setScript] = useState("");
  const [voices, setVoices] = useState<Voice[]>(FALLBACK_VOICES);
  const [voice, setVoice] = useState("af_heart");
  const [speed, setSpeed] = useState(1);
  const [offset, setOffset] = useState(0);
  const [original, setOriginal] = useState(0);
  const [narration, setNarration] = useState<Blob | null>(null);
  const [padded, setPadded] = useState<Blob | null>(null);
  const [paddedUrl, setPaddedUrl] = useState("");
  const [narrSecs, setNarrSecs] = useState(0);
  const [busy, setBusy] = useState<"" | "narration" | "export">("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [resultUrl, setResultUrl] = useState("");
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => { if (TTS_MODE === "server") fetchVoices().then(setVoices).catch(() => {}); }, []);
  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl); }, [videoUrl]);
  useEffect(() => () => { if (paddedUrl) URL.revokeObjectURL(paddedUrl); }, [paddedUrl]);
  useEffect(() => () => { if (resultUrl) URL.revokeObjectURL(resultUrl); }, [resultUrl]);

  // Rebuild the narration with the start delay whenever either changes.
  useEffect(() => {
    if (!narration) { setPadded(null); setPaddedUrl(""); return; }
    let cancelled = false;
    padStart(narration, offset).then((b) => {
      if (cancelled) return;
      setPadded(b);
      setPaddedUrl(URL.createObjectURL(b));
    }).catch(() => setError("This browser could not prepare the audio."));
    return () => { cancelled = true; };
  }, [narration, offset]);

  useEffect(() => { if (videoRef.current) videoRef.current.volume = original; }, [original, videoUrl]);

  function pickVideo(f: File | undefined | null) {
    if (!f) return;
    const problem = validateVideo(f);
    setError(problem ?? "");
    setResultUrl(""); setResultBlob(null);
    if (problem) return;
    setVideo(f);
    setVideoUrl(URL.createObjectURL(f));
  }

  function onVideoMeta() {
    const d = videoRef.current?.duration ?? 0;
    setVideoSecs(d);
    if (d > VO_MAX_SECONDS) {
      setError(`This video is ${Math.round(d)} s long. The limit is ${VO_MAX_SECONDS} s. Trim it first.`);
    }
  }

  async function makeNarration() {
    setBusy("narration");
    setError("");
    setResultUrl(""); setResultBlob(null);
    setStatus(TTS_MODE === "server" ? "Generating narration…" : "Generating narration in your browser…");
    try {
      const blob = TTS_MODE === "browser"
        ? await synthesizeInBrowser(script, voice, speed, setStatus)
        : await synthesize(script, voice, speed);
      setNarration(blob);
      setStatus("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed. Try again.");
      setStatus("");
    } finally {
      setBusy("");
    }
  }

  async function makeVideo() {
    if (!video || !padded) return;
    setBusy("export");
    setError("");
    setStatus("Adding your voice-over to the video. This can take up to a minute…");
    try {
      const blob = await exportVoiceover(video, padded, original);
      setResultBlob(blob);
      setResultUrl(URL.createObjectURL(blob));
      setStatus("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed. Try again.");
      setStatus("");
    } finally {
      setBusy("");
    }
  }

  // Keep the narration in step with the video while previewing.
  const syncPlay = () => { const a = audioRef.current, v = videoRef.current; if (a && v) { a.currentTime = v.currentTime; a.play().catch(() => {}); } };
  const syncPause = () => audioRef.current?.pause();
  const syncSeek = () => { const a = audioRef.current, v = videoRef.current; if (a && v) a.currentTime = v.currentTime; };

  const tooLong = narrSecs > 0 && videoSecs > 0 && narrSecs > videoSecs + 0.25;
  const base = (video?.name ?? "video").replace(/\.[^.]+$/, "");

  return (
    <div className="vo">
      <section className="panel">
        <h2>1. Your video</h2>
        <label className="drop">
          <input type="file" accept={VO_EXTENSIONS.join(",")} onChange={(e) => pickVideo(e.target.files?.[0])} />
          <strong>{video ? video.name : "Choose an MP4 or MOV video"}</strong>
          <span>
            {video ? `${(video.size / 1024 / 1024).toFixed(1)} MB · ${Math.round(videoSecs)} s` : `Up to ${VO_MAX_MB} MB and ${VO_MAX_SECONDS / 60} minutes.`}
          </span>
        </label>
        {videoUrl && (
          <video
            ref={videoRef} src={videoUrl} controls className="player"
            onLoadedMetadata={onVideoMeta} onPlay={syncPlay} onPause={syncPause} onSeeked={syncSeek}
          />
        )}
        {paddedUrl && <audio ref={audioRef} src={paddedUrl} onLoadedMetadata={(e) => setNarrSecs(e.currentTarget.duration)} />}
      </section>

      <section className="panel">
        <h2>2. Your script</h2>
        <textarea
          value={script} maxLength={MAX_CHARS} onChange={(e) => setScript(e.target.value)}
          placeholder="Write what the narrator should say. Keep it short enough to fit your video." aria-label="Narration script"
        />
        <div className="opts">
          <label>
            <span>Voice</span>
            <select value={voice} onChange={(e) => setVoice(e.target.value)}>
              {voices.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.accent}, {v.gender})</option>)}
            </select>
          </label>
          <label>
            <span>Speed {speed.toFixed(1)}×</span>
            <input type="range" min={0.5} max={2} step={0.1} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
          </label>
        </div>
        <button className="go inline" disabled={busy !== "" || !script.trim()} onClick={makeNarration}>
          {busy === "narration" ? "Generating…" : narration ? "Regenerate narration" : "Generate narration"}
        </button>
      </section>

      {narration && (
        <section className="panel">
          <h2>3. Mix and preview</h2>
          <div className="opts">
            <label>
              <span>Start narration after {offset.toFixed(1)} s</span>
              <input type="range" min={0} max={30} step={0.5} value={offset} onChange={(e) => setOffset(Number(e.target.value))} />
            </label>
            <label>
              <span>Original video sound {Math.round(original * 100)}%</span>
              <input type="range" min={0} max={1} step={0.05} value={original} onChange={(e) => setOriginal(Number(e.target.value))} />
            </label>
          </div>
          <p className="note">
            Press play on the video above to hear it with your narration.
            {narrSecs > 0 && videoSecs > 0 && ` Narration ${narrSecs.toFixed(1)} s, video ${videoSecs.toFixed(1)} s.`}
          </p>
          {tooLong && <p className="error">The narration is longer than the video, so the end will be cut. Raise the speed, shorten the script or reduce the delay.</p>}
          <button className="go inline" disabled={busy !== "" || !video || !padded} onClick={makeVideo}>
            {busy === "export" ? "Exporting…" : "Export video with voice-over"}
          </button>
        </section>
      )}

      <p className={`status ${error ? "error" : ""}`} role="status">{error || status}</p>

      {resultUrl && resultBlob && (
        <section className="panel">
          <h2>Your finished video</h2>
          <video src={resultUrl} controls className="player" />
          <button className="go inline" onClick={() => downloadBlob(`${base}-voiceover.mp4`, resultBlob)}>Download MP4</button>
        </section>
      )}
    </div>
  );
}
