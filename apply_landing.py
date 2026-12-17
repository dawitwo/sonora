#!/usr/bin/env python3
"""Install the cover page, Studio, login and navigation. Safe to run more than once.
Run from the repo root after unzipping:  python3 apply_landing.py
"""
import shutil
import subprocess
from pathlib import Path

root = Path.cwd()
front = root / "frontend"
home = front / "app" / "page.tsx"
tts = front / "app" / "text-to-speech" / "page.tsx"
new_home = root / "_landing" / "page.tsx"
MARK = "// sonora-landing"

if not front.exists() or not new_home.exists():
    raise SystemExit("Run this from the repo root, after unzipping sonora-landing.zip there.")

# 1. Keep the current text-to-speech page, moving it to /text-to-speech
if home.exists() and MARK not in home.read_text() and not tts.exists():
    tts.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy(home, tts)
    print("+ moved your current home page to frontend/app/text-to-speech/page.tsx")
elif not tts.exists():
    print("! frontend/app/text-to-speech/page.tsx is missing and the home page was already replaced.")
    print("  Restore the old page there (git show HEAD:frontend/app/page.tsx).")

# 2. Install the new cover page
shutil.copy(new_home, home)
shutil.rmtree(root / "_landing")
print("+ installed the new cover page at frontend/app/page.tsx")

# 3. Supabase client library
pkg = (front / "package.json").read_text()
if "@supabase/supabase-js" not in pkg:
    try:
        subprocess.run(["npm", "install", "--save", "@supabase/supabase-js"], cwd=front, check=True)
        print("+ installed @supabase/supabase-js")
    except Exception:
        print("! Run this yourself: cd frontend && npm install @supabase/supabase-js")

print("\nNext: cd frontend && npm run typecheck && npm run dev")
print("Then follow docs/accounts.md to turn on sign-in and the waitlist (optional).")
