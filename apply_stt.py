#!/usr/bin/env python3
"""Wire speech-to-text into an existing Sonora repo. Safe to run more than once.
Run from the repo root:  python3 apply_stt.py
"""
from pathlib import Path

root = Path.cwd()
done, manual = [], []


def read(p):
    f = root / p
    return f.read_text() if f.exists() else None


def write(p, text):
    (root / p).write_text(text)


def ensure_lines(path, lines):
    text = read(path)
    if text is None:
        return manual.append(f"{path} not found: add {', '.join(lines)} yourself")
    missing = [l for l in lines if l not in text]
    if missing:
        write(path, text.rstrip("\n") + "\n" + "\n".join(missing) + "\n")
        done.append(f"{path}: added {', '.join(missing)}")


ensure_lines("backend/requirements.txt", ["faster-whisper>=1.1", "python-multipart"])
ensure_lines("backend/requirements-dev.txt", ["python-multipart"])

app = read("backend/app.py")
if app is None:
    manual.append("backend/app.py not found")
elif "register_stt" not in app:
    write("backend/app.py", app.rstrip("\n") + "\n\nfrom stt import register as register_stt\n\nregister_stt(app, limiter, require_key)\n")
    done.append("backend/app.py: registered /transcribe")

page = read("frontend/app/page.tsx")
if page is None:
    manual.append("frontend/app/page.tsx not found: add <Nav /> from components/Nav yourself")
elif "<Nav />" not in page:
    new = page.replace('import Studio from "@/components/Studio";', 'import Nav from "@/components/Nav";\nimport Studio from "@/components/Studio";')
    new = new.replace('<main className="shell">', '<main className="shell">\n      <Nav />')
    if new != page and "<Nav />" in new:
        write("frontend/app/page.tsx", new)
        done.append("frontend/app/page.tsx: added the navigation bar")
    else:
        manual.append('frontend/app/page.tsx: add `import Nav from "@/components/Nav";` and put <Nav /> first inside <main>')

modal = read("modal_app.py")
if modal is not None and "faster_whisper" not in modal:
    manual.append(
        "modal_app.py: bake the Whisper model into the image and give the function more room.\n"
        "   1) in the image chain add:\n"
        "      .run_commands(\"python -c \\\"from faster_whisper import WhisperModel; WhisperModel('base')\\\"\")\n"
        "   2) in @app.function(...) set: cpu=4, memory=4096, timeout=600"
    )

print("Done:" if done else "Nothing to change.")
for d in done:
    print("  +", d)
if manual:
    print("\nDo these by hand:")
    for m in manual:
        print("  -", m)
