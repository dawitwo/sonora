#!/usr/bin/env python3
"""Wire the video voice-over feature into the repo. Safe to run more than once.
Run from the repo root after unzipping sonora-voiceover.zip:  python3 apply_voiceover.py
"""
from pathlib import Path

root = Path.cwd()
done, manual = [], []


def read(p):
    f = root / p
    return f.read_text() if f.exists() else None


if read("frontend/lib/supabase.ts") is None:
    print("! Apply sonora-landing.zip first (python3 apply_landing.py), then run this again.")
    raise SystemExit(1)

app = read("backend/app.py")
if app is None:
    manual.append("backend/app.py not found")
elif "register_voiceover" not in app:
    (root / "backend/app.py").write_text(
        app.rstrip("\n") + "\n\nfrom voiceover import register as register_voiceover\n\nregister_voiceover(app, limiter, require_key)\n"
    )
    done.append("backend/app.py: registered /voiceover")

home = read("frontend/app/page.tsx")
if home and "Video voice-over" not in home:
    new = home.replace(
        '  { title: "Voice cloning"',
        '  { title: "Video voice-over", live: true, href: "/voiceover", icon: "M4 6h12v12H4zM16 10l5-3v10l-5-3", text: "Upload a video, add a narrated script, and export an MP4 with your voice-over. No GPU needed." },\n  { title: "Voice cloning"',
        1,
    ).replace("Three tools are live today", "Four tools are live today").replace(
        "<li>Studio with multi-voice scripts and WAV export</li>",
        "<li>Studio with multi-voice scripts and WAV export</li>\n              <li>Video voice-over for clips up to 3 minutes</li>",
        1,
    )
    if new != home:
        (root / "frontend/app/page.tsx").write_text(new)
        done.append("frontend/app/page.tsx: added the voice-over card to the cover page")
    else:
        manual.append("frontend/app/page.tsx: add a Video voice-over card to PRODUCTS yourself (optional)")

modal = read("modal_app.py")
if modal is not None and "ffmpeg" not in modal:
    manual.append('modal_app.py: add "ffmpeg" to .apt_install("espeak-ng", "libsndfile1", "ffmpeg")')

print("Done:" if done else "Nothing to change.")
for d in done:
    print("  +", d)
for m in manual:
    print("  -", m)
print("\nLocal testing needs ffmpeg:  sudo apt install ffmpeg")
