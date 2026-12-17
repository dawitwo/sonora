import Nav from "@/components/Nav";
import Studio from "@/components/Studio";

export default function Home() {
  return (
    <main className="shell">
      <Nav />
      <header className="top">
        <h1 className="brand">Sonora</h1>
        <p className="tag">Paste a script. Pick a voice. Get the audio.</p>
      </header>
      <Studio />
      <footer className="foot">
        Voices run on open-source Kokoro-82M. Only generate speech you have the right to publish.
      </footer>
    </main>
  );
}
