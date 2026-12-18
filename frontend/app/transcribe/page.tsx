import type { Metadata } from "next";
import Nav from "@/components/Nav";
import UsageBar from "@/components/UsageBar";
import Transcriber from "@/components/Transcriber";

export const metadata: Metadata = {
  title: "Speech to text | Sonora",
  description: "Upload audio or video and get an accurate transcript and subtitles.",
};

export default function TranscribePage() {
  return (
    <main className="shell">
      <Nav />
      <header className="top">
        <h1 className="brand">Sonora</h1>
        <p className="tag">Upload audio. Get a transcript and subtitles.</p>
      </header>
      <UsageBar kind="stt_seconds" />
      <Transcriber />
      <footer className="foot">
        Transcription runs on open-source Whisper. Check accuracy before publishing, especially for names and numbers.
      </footer>
    </main>
  );
}
