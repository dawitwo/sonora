import type { Metadata } from "next";
import Nav from "@/components/Nav";
import UsageBar from "@/components/UsageBar";
import VoiceOver from "@/components/VoiceOver";

export const metadata: Metadata = {
  title: "Video voice-over | Sonora",
  description: "Upload a video, write a script, and export an MP4 with a natural voice-over.",
};

export default function VoiceOverPage() {
  return (
    <main className="shell">
      <Nav />
      <header className="top">
        <h1 className="brand">Voice-over</h1>
        <p className="tag">Upload a video, write the script, export it with a narrator.</p>
      </header>
      <UsageBar kind="vo_seconds" />
      <VoiceOver />
      <footer className="foot">
        Your video is processed in a temporary folder and deleted right after the export. Only use footage and scripts you have the right to publish.
      </footer>
    </main>
  );
}
