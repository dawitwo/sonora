import type { Metadata } from "next";
import Nav from "@/components/Nav";
import UsageBar from "@/components/UsageBar";
import ScriptStudio from "@/components/ScriptStudio";

export const metadata: Metadata = {
  title: "Studio | Sonora",
  description: "Write a multi-voice script, generate every part, and export one finished audio file.",
};

export default function StudioPage() {
  return (
    <main className="shell">
      <Nav />
      <header className="top">
        <h1 className="brand">Studio</h1>
        <p className="tag">Write a script in blocks, give each a voice, and export one finished audio file.</p>
      </header>
      <UsageBar kind="tts_chars" />
      <ScriptStudio />
      <footer className="foot">
        Your draft is saved in this browser automatically. Only generate speech you have the right to publish.
      </footer>
    </main>
  );
}
