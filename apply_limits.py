#!/usr/bin/env python3
"""Finish installing usage limits and the microphone recorder. Safe to run more than once.
Run from the repo root after unzipping sonora-limits.zip:  python3 apply_limits.py
"""
from pathlib import Path

root = Path.cwd()
if not (root / "backend/usage.py").exists():
    raise SystemExit("backend/usage.py not found. Unzip sonora-limits.zip in the repo root first.")

page = root / "frontend/app/text-to-speech/page.tsx"
if page.exists():
    s = page.read_text()
    if "UsageBar" not in s:
        new = s.replace('import Studio from "@/components/Studio";', 'import Studio from "@/components/Studio";\nimport UsageBar from "@/components/UsageBar";', 1)
        new = new.replace("<Studio />", '<UsageBar kind="tts_chars" />\n      <Studio />', 1)
        if new != s:
            page.write_text(new)
            print("+ added the usage meter to frontend/app/text-to-speech/page.tsx")
        else:
            print('- add `<UsageBar kind="tts_chars" />` above <Studio /> in frontend/app/text-to-speech/page.tsx yourself (optional)')
    else:
        print("Nothing to change in the text-to-speech page.")
else:
    print("- frontend/app/text-to-speech/page.tsx not found (optional meter skipped)")

modal = root / "modal_app.py"
if modal.exists() and "sonora-supabase" not in modal.read_text():
    print("\nLimits are OFF until you enable them. Steps are in docs/usage-limits.md:")
    print("  1) run docs/usage.sql in Supabase  2) create the Modal secret  3) add modal.Secret.from_name(\"sonora-supabase\") to modal_app.py")
print("\nThe microphone button works as soon as the frontend is deployed. Limits need the steps above.")
