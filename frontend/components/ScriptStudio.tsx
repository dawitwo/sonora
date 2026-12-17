"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FALLBACK_VOICES, TTS_MODE, Voice, fetchVoices, synthesize } from "@/lib/api";
import { synthesizeInBrowser } from "@/lib/browserTts";
import { downloadBlob, mixBlobs } from "@/lib/audio";
import { authEnabled, supabase } from "@/lib/supabase";
import { useUser } from "@/lib/auth";
import "./studio.css";

type Block = { id: string; text: string; voice: string; speed: number };
type Take = { status: "busy" | "done" | "error"; blob?: Blob; url?: string; error?: string };
type ProjectRow = { id: string; title: string; updated_at: string };

const STORE = "sonora.studio.v1";
const MAX_CHARS = 2000;
const uid = () => Math.random().toString(36).slice(2, 10);
const newBlock = (voice = "af_heart"): Block => ({ id: uid(), text: "", voice, speed: 1 });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function ScriptStudio() {
  const { user } = useUser();
  const [title, setTitle] = useState("Untitled project");
  const [blocks, setBlocks] = useState<Block[]>([newBlock()]);
  const [takes, setTakes] = useState<Record<string, Take>>({});
  const [gap, setGap] = useState(0.5);
  const [voices, setVoices] = useState<Voice[]>(FALLBACK_VOICES);
  const [busyAll, setBusyAll] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [projectId, setProjectId] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const playingRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const resolveRef = useRef<(() => void) | null>(null);

  // Restore the last local draft, and load the voice list.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE);
      if (raw) {
        const d = JSON.parse(raw);
        if (Array.isArray(d.blocks) && d.blocks.length) setBlocks(d.blocks);
        if (typeof d.title === "string") setTitle(d.title);
        if (typeof d.gap === "number") setGap(d.gap);
      }
    } catch {}
    setLoaded(true);
    if (TTS_MODE === "server") fetchVoices().then(setVoices).catch(() => {});
  }, []);

  // Autosave the draft in this browser.
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(STORE, JSON.stringify({ title, blocks, gap })); } catch {}
  }, [title, blocks, gap, loaded]);

  const refreshProjects = useCallback(async () => {
    if (!supabase || !user) return setProjects([]);
    const { data } = await supabase.from("projects").select("id,title,updated_at").order("updated_at", { ascending: false });
    setProjects((data as ProjectRow[]) ?? []);
  }, [user]);
  useEffect(() => { refreshProjects(); }, [refreshProjects]);

  function setTake(id: string, take: Take | null) {
    setTakes((t) => {
      const next = { ...t };
      if (t[id]?.url) URL.revokeObjectURL(t[id].url!);
      if (take) next[id] = take; else delete next[id];
      return next;
    });
  }

  function update(id: string, patch: Partial<Block>) {
    setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, ...patch } : b)));
    setTake(id, null); // audio is stale after an edit
  }

  function move(i: number, d: -1 | 1) {
    setBlocks((bs) => {
      const j = i + d;
      if (j < 0 || j >= bs.length) return bs;
      const next = [...bs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function remove(id: string) {
    setTake(id, null);
    setBlocks((bs) => (bs.length > 1 ? bs.filter((b) => b.id !== id) : [newBlock(bs[0].voice)]));
  }

  async function generate(b: Block): Promise<boolean> {
    if (!b.text.trim()) return true;
    setTake(b.id, { status: "busy" });
    try {
      const blob = TTS_MODE === "browser"
        ? await synthesizeInBrowser(b.text, b.voice, b.speed)
        : await synthesize(b.text, b.voice, b.speed);
      setTake(b.id, { status: "done", blob, url: URL.createObjectURL(blob) });
      return true;
    } catch (e) {
      setTake(b.id, { status: "error", error: e instanceof Error ? e.message : "Generation failed." });
      return false;
    }
  }

  async function generateAll() {
    setBusyAll(true);
    setError("");
    for (const b of blocks) {
      if (takes[b.id]?.status === "done" || !b.text.trim()) continue;
      setMsg(`Generating block ${blocks.indexOf(b) + 1} of ${blocks.length}…`);
      if (!(await generate(b))) {
        setError("Stopped because a block failed. Fix it or wait a minute, then run Generate all again.");
        break;
      }
    }
    setMsg("");
    setBusyAll(false);
  }

  const ready = blocks.filter((b) => b.text.trim());
  const allDone = ready.length > 0 && ready.every((b) => takes[b.id]?.status === "done");

  async function playAll() {
    playingRef.current = true;
    setPlaying(true);
    for (const b of ready) {
      const url = takes[b.id]?.url;
      if (!url) continue;
      if (!playingRef.current) break;
      await new Promise<void>((resolve) => {
        const a = new Audio(url);
        audioRef.current = a;
        resolveRef.current = resolve;
        a.onended = () => resolve();
        a.onerror = () => resolve();
        a.play().catch(() => resolve());
      });
      if (playingRef.current) await sleep(gap * 1000);
    }
    playingRef.current = false;
    setPlaying(false);
  }

  function stop() {
    playingRef.current = false;
    audioRef.current?.pause();
    resolveRef.current?.();
    setPlaying(false);
  }

  async function exportMix() {
    setError("");
    try {
      const blobs = ready.map((b) => takes[b.id]!.blob!);
      downloadBlob(`${title.replace(/[^\w-]+/g, "_") || "sonora"}.wav`, await mixBlobs(blobs, gap));
    } catch {
      setError("Could not combine the audio in this browser. Download blocks one by one instead.");
    }
  }

  async function save() {
    if (!supabase || !user) return;
    setError("");
    const payload = { title, blocks };
    if (projectId) {
      const { error } = await supabase.from("projects").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", projectId);
      if (error) return setError(error.message);
    } else {
      const { data, error } = await supabase.from("projects").insert(payload).select("id").single();
      if (error) return setError(error.message);
      setProjectId(data.id);
    }
    setMsg("Saved to your account.");
    setTimeout(() => setMsg(""), 2000);
    refreshProjects();
  }

  async function open(id: string) {
    if (!supabase || !id) return setProjectId(null);
    const { data, error } = await supabase.from("projects").select("title,blocks").eq("id", id).single();
    if (error || !data) return setError("Could not open that project.");
    Object.keys(takes).forEach((k) => setTake(k, null));
    setTitle(data.title);
    setBlocks(Array.isArray(data.blocks) && data.blocks.length ? data.blocks : [newBlock()]);
    setProjectId(id);
  }

  async function del() {
    if (!supabase || !projectId) return;
    await supabase.from("projects").delete().eq("id", projectId);
    setProjectId(null);
    refreshProjects();
  }

  function reset() {
    Object.keys(takes).forEach((k) => setTake(k, null));
    setBlocks([newBlock()]);
    setTitle("Untitled project");
    setProjectId(null);
  }

  return (
    <>
      <section className="panel toolbar" aria-label="Project">
        <label className="title">
          <span>Project name</span>
          <input value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <div className="tools">
          <button className="go inline" disabled={busyAll || ready.length === 0} onClick={generateAll}>
            {busyAll ? "Generating…" : "Generate all"}
          </button>
          {playing
            ? <button onClick={stop}>Stop</button>
            : <button disabled={!allDone} onClick={playAll}>Play all</button>}
          <button disabled={!allDone} onClick={exportMix}>Export WAV</button>
          <label className="gap">
            <span>Pause {gap.toFixed(1)} s</span>
            <input type="range" min={0} max={2} step={0.1} value={gap} onChange={(e) => setGap(Number(e.target.value))} />
          </label>
        </div>
        <p className={`status ${error ? "error" : ""}`} role="status">{error || msg}</p>

        {authEnabled && (
          <div className="account-row">
            {user ? (
              <>
                <button onClick={save}>{projectId ? "Save changes" : "Save to my account"}</button>
                <select aria-label="Open a saved project" value={projectId ?? ""} onChange={(e) => open(e.target.value)}>
                  <option value="">Open a saved project…</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
                {projectId && <button onClick={del}>Delete saved copy</button>}
                <button onClick={reset}>New project</button>
              </>
            ) : (
              <span className="hint"><Link href="/login">Sign in</Link> to save projects to your account. Your draft is kept in this browser either way.</span>
            )}
          </div>
        )}
      </section>

      <ol className="blocks">
        {blocks.map((b, i) => {
          const t = takes[b.id];
          return (
            <li className="panel block" key={b.id}>
              <div className="block-head">
                <strong>Block {i + 1}</strong>
                <select aria-label={`Voice for block ${i + 1}`} value={b.voice} onChange={(e) => update(b.id, { voice: e.target.value })}>
                  {voices.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.accent}, {v.gender})</option>)}
                </select>
                <label className="spd">
                  <span>{b.speed.toFixed(1)}×</span>
                  <input aria-label={`Speed for block ${i + 1}`} type="range" min={0.5} max={2} step={0.1} value={b.speed}
                    onChange={(e) => update(b.id, { speed: Number(e.target.value) })} />
                </label>
                <span className="move">
                  <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button aria-label="Move down" disabled={i === blocks.length - 1} onClick={() => move(i, 1)}>↓</button>
                  <button aria-label="Delete block" onClick={() => remove(b.id)}>✕</button>
                </span>
              </div>
              <textarea
                aria-label={`Text for block ${i + 1}`} value={b.text} maxLength={MAX_CHARS}
                placeholder="What should this voice say?" onChange={(e) => update(b.id, { text: e.target.value })}
              />
              <div className="block-foot">
                <button disabled={!b.text.trim() || t?.status === "busy"} onClick={() => generate(b)}>
                  {t?.status === "busy" ? "Generating…" : t?.status === "done" ? "Regenerate" : "Generate"}
                </button>
                <small>{b.text.length} / {MAX_CHARS}</small>
                {t?.status === "error" && <span className="error">{t.error}</span>}
                {t?.status === "done" && t.url && <audio controls src={t.url} />}
              </div>
            </li>
          );
        })}
      </ol>
      <button className="add" onClick={() => setBlocks((bs) => [...bs, newBlock(bs[bs.length - 1]?.voice)])}>+ Add block</button>
    </>
  );
}
