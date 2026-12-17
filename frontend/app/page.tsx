// sonora-landing
import type { Metadata } from "next";
import Link from "next/link";
import Nav from "@/components/Nav";
import Waveform from "@/components/Waveform";
import WaitlistForm from "@/components/WaitlistForm";
import { SITE } from "@/lib/site";
import "@/components/landing.css";

export const metadata: Metadata = {
  title: "Sonora: text to speech, speech to text and a voice studio",
  description:
    "Turn text into natural speech, recordings into transcripts, and scripts into finished audio. Free to start, no credit card.",
};

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
);

const PRODUCTS = [
  { title: "Text to speech", live: true, href: "/text-to-speech", icon: "M11 5 6 9H3v6h3l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13", text: "Paste any text, choose a voice and speed, and download natural-sounding audio in seconds." },
  { title: "Speech to text", live: true, href: "/transcribe", icon: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3", text: "Upload a recording and get an accurate transcript with timestamps, plus subtitle files (.srt)." },
  { title: "Studio", live: true, href: "/studio", icon: "M4 6h16M4 12h10M4 18h13", text: "Write a script in blocks, give each part its own voice, and export one finished audio file." },
  { title: "Video voice-over", live: true, href: "/voiceover", icon: "M4 6h12v12H4zM16 10l5-3v10l-5-3", text: "Upload a video, add a narrated script, and export an MP4 with your voice-over. No GPU needed." },
  { title: "Voice cloning", live: false, icon: "M8 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0zM4 21a8 8 0 0 1 16 0", text: "Create a voice from a short sample, only with verified consent from the voice owner." },
  { title: "API access", live: false, icon: "M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14", text: "Add speech and transcription to your own app with API keys and simple usage-based pricing." },
  { title: "More tools", live: false, icon: "M12 3v18M3 12h18", text: "Sound effects, noise removal and more languages are on the list, based on what people ask for." },
];

const STEPS = [
  { t: "Bring your words", d: "Paste a script or drop in a recording. No setup, no installation." },
  { t: "Pick how it sounds", d: "Choose a voice and speed, or let each block of your script have its own." },
  { t: "Get your file", d: "Play it instantly and download audio, a transcript or subtitles." },
];

const USES = [
  { t: "Creators", d: "Draft narration for videos, shorts and podcasts without booking a studio." },
  { t: "Teachers", d: "Turn lessons into audio, and lecture recordings into searchable text." },
  { t: "Accessibility", d: "Offer listen-along audio for people who prefer or need to hear content." },
  { t: "Teams and developers", d: "Prototype voice features and caption your meetings and demos." },
];

const FAQ = [
  { q: "Is it really free?", a: "Yes. Text to speech, speech to text and the Studio are free to try, with fair-use limits so the service stays available for everyone. No credit card is needed." },
  { q: "Do I need an account?", a: "No. You can use every tool without signing in. An account lets you save Studio projects and come back to them from any device." },
  { q: "What happens to my text and audio?", a: "The free tools process your text and files in memory to produce the result and do not store them. If you save a Studio project to your account, the script text is stored, not the generated audio." },
  { q: "Can I use the audio I create?", a: "You can use audio you generate in your own projects. Make sure you have the rights to the text you submit, and do not use the voices to impersonate real people or mislead listeners." },
  { q: "How accurate is the transcription?", a: "It is strong on clear English recordings and weaker on noisy audio and some languages, including Amharic. Always review a transcript before publishing it." },
  { q: "When will Premium launch?", a: "We are building it step by step and prioritizing what the waitlist asks for most. Join the list and tell us what you need." },
];

export default function Landing() {
  const video = SITE.demoVideo;
  return (
    <main className="landing">
      <Nav />

      <section className="hero">
        <div>
          <span className="eyebrow">Voice tools for everyone</span>
          <h1>Give your words <em>a voice.</em></h1>
          <p>
            Turn text into natural speech, recordings into transcripts, and scripts into finished audio.
            Free to start. No credit card.
          </p>
          <div className="cta">
            <Link className="btn primary" href="/text-to-speech">Try it free</Link>
            <a className="btn" href="#demo">See how it works</a>
          </div>
          <p className="fine">No account needed. Works in your browser.</p>
        </div>
        <div className="frame">
          <div className="bar" aria-hidden="true"><i /><i /><i /></div>
          <img src="/demo.png" alt="The Sonora text to speech tool with a script, a list of voices and a Generate audio button" width={1510} height={766} />
        </div>
      </section>

      <Waveform />

      <section id="products" aria-labelledby="products-h">
        <h2 id="products-h">Everything you need for voice, in one place</h2>
        <p className="lead">Four tools are live today. More are coming, in the order people ask for them.</p>
        <div className="grid">
          {PRODUCTS.map((p) => (
            <article className="card" key={p.title}>
              <Icon d={p.icon} />
              <h3>{p.title} <span className={p.live ? "tag-live" : "tag-soon"}>{p.live ? "Live" : "Coming soon"}</span></h3>
              <p>{p.text}</p>
              {p.live && p.href && <Link className="more" href={p.href}>Open {p.title.toLowerCase()} →</Link>}
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="how-h">
        <h2 id="how-h">How it works</h2>
        <p className="lead">From idea to audio in three steps.</p>
        <ol className="steps">
          {STEPS.map((s) => (
            <li key={s.t}><strong>{s.t}</strong><span>{s.d}</span></li>
          ))}
        </ol>
      </section>

      <section id="demo" aria-labelledby="demo-h">
        <h2 id="demo-h">See it in action</h2>
        <p className="lead">A quick tour of Sonora.</p>
        <div className="video">
          {video.includes("youtube.com/embed") ? (
            <iframe src={video} title="Sonora demo video" allowFullScreen loading="lazy" />
          ) : video ? (
            <video controls preload="metadata" poster="/demo.png" src={video} />
          ) : (
            <div className="soon">
              <img src="/demo.png" alt="" />
              <p>Demo video coming soon. Try the tools above in the meantime.</p>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="who-h">
        <h2 id="who-h">Made for people who work with words</h2>
        <p className="lead">Whether you create, teach, build or just need audio fast.</p>
        <div className="grid">
          {USES.map((u) => (
            <article className="card" key={u.t}><h3>{u.t}</h3><p>{u.d}</p></article>
          ))}
        </div>
      </section>

      <section id="pricing" aria-labelledby="pricing-h">
        <h2 id="pricing-h">Start free. Upgrade when you are ready.</h2>
        <p className="lead">Everything below the line on the Free plan works today. Premium is coming next.</p>
        <div className="pricing">
          <div className="plan">
            <h3>Free</h3>
            <div className="price">$0 <small>forever</small></div>
            <ul>
              <li>Text to speech with American and British voices</li>
              <li>Speech to text for clips up to 3 minutes</li>
              <li>Studio with multi-voice scripts and WAV export</li>
              <li>Video voice-over for clips up to 3 minutes</li>
              <li>Transcript, .txt and .srt subtitle downloads</li>
              <li>Optional account to save Studio projects</li>
              <li>Fair-use limits, no credit card</li>
            </ul>
            <Link className="btn primary" href="/text-to-speech">Start for free</Link>
          </div>
          <div className="plan featured">
            <h3>Premium <span className="tag-soon">Coming soon</span></h3>
            <div className="price">To be announced</div>
            <ul>
              <li>Voice cloning with verified consent</li>
              <li>Longer audio and larger files</li>
              <li>More voices and languages</li>
              <li>Faster generation and priority access</li>
              <li>API keys for your own apps</li>
              <li>Team workspace and shared projects</li>
            </ul>
            <WaitlistForm />
          </div>
        </div>
      </section>

      <section aria-labelledby="next-h">
        <h2 id="next-h">What is coming next</h2>
        <p className="lead">Our plan, in rough order. The waitlist helps us decide what to build first.</p>
        <ol className="road">
          <li><b>Now</b><span>Text to speech, speech to text, Studio and accounts</span></li>
          <li><b>Next</b><span>Premium plans, usage limits per account and longer audio</span></li>
          <li><b>Then</b><span>Voice cloning with consent, API keys and more languages</span></li>
          <li><b>Later</b><span>Sound effects, noise removal and team features</span></li>
        </ol>
      </section>

      <section className="faq" aria-labelledby="faq-h">
        <h2 id="faq-h">Questions</h2>
        {FAQ.map((f) => (
          <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>
        ))}
      </section>

      <section className="cta-band">
        <h2>Hear your first sentence in ten seconds.</h2>
        <p className="lead" style={{ margin: "0 auto 1.5rem" }}>No sign-up, no credit card.</p>
        <div className="cta">
          <Link className="btn primary" href="/text-to-speech">Try Sonora free</Link>
          <a className="btn" href="#pricing">See Premium</a>
        </div>
      </section>

      <footer className="land-foot">
        <span>© 2026 {SITE.name}. Voices by open-source Kokoro-82M (Apache-2.0). Transcription by OpenAI Whisper (MIT).</span>
        <span>
          Only generate speech you have the right to publish. Do not impersonate real people.
          {SITE.contactEmail && <> Contact: <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.</>}
          {" "}<a href={SITE.repoUrl}>Source code</a>
        </span>
      </footer>
    </main>
  );
}
