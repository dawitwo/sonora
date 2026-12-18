#!/usr/bin/env bash
# Tests every Sonora backend feature end to end.
# Usage:  bash smoke_test.sh https://YOUR-WORKSPACE--sonora-api-web.modal.run
# The first request can take 1 to 3 minutes while Modal starts the server.
set -u
API="${1:-}"
[ -z "$API" ] && { echo "Usage: bash smoke_test.sh https://your-api-url"; exit 2; }
API="${API%/}"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
FAILED=0
pass() { echo "  PASS  $1"; }
fail() { echo "  FAIL  $1"; FAILED=1; }

echo "1/5 Health (may wake the server)"
if curl -fsS -m 240 "$API/" | grep -q '"status":"ok"'; then pass "server is up"; else fail "server did not answer. Check the URL and 'modal app logs sonora-api'"; fi

echo "2/5 Voices"
if curl -fsS -m 60 "$API/voices" | grep -q 'af_heart'; then pass "voice list loads"; else fail "/voices"; fi

echo "3/5 Text to speech"
curl -sS -m 240 -X POST "$API/tts" -H 'Content-Type: application/json' \
  -d '{"text":"Hello from Sonora. This is a test of the voice engine.","voice":"af_heart"}' -o "$TMP/tts.wav"
if [ "$(head -c 4 "$TMP/tts.wav" 2>/dev/null)" = "RIFF" ] && [ "$(wc -c < "$TMP/tts.wav")" -gt 5000 ]; then
  pass "audio generated ($(wc -c < "$TMP/tts.wav") bytes)"
else fail "/tts returned: $(head -c 300 "$TMP/tts.wav" 2>/dev/null)"; fi

echo "4/5 Speech to text (transcribing the audio we just made)"
if [ -s "$TMP/tts.wav" ]; then
  curl -sS -m 300 -X POST "$API/transcribe" -F "file=@$TMP/tts.wav" -F "language=en" -o "$TMP/stt.json"
  if grep -qi 'hello' "$TMP/stt.json"; then pass "transcript: $(head -c 160 "$TMP/stt.json")"; else fail "/transcribe returned: $(head -c 300 "$TMP/stt.json")"; fi
else fail "skipped, no audio from step 3"; fi

echo "5/5 Video voice-over"
if ! command -v ffmpeg >/dev/null; then
  echo "  SKIP  install ffmpeg locally to run this step (sudo apt install ffmpeg)"
elif [ ! -s "$TMP/tts.wav" ]; then
  fail "skipped, no audio from step 3"
else
  ffmpeg -y -v error -f lavfi -i testsrc=duration=5:size=320x240:rate=15 -c:v libx264 -pix_fmt yuv420p "$TMP/video.mp4"
  curl -sS -m 300 -X POST "$API/voiceover" -F "video=@$TMP/video.mp4" -F "narration=@$TMP/tts.wav" \
    -F "original_volume=0" -o "$TMP/out.mp4"
  if command -v ffprobe >/dev/null; then
    STREAMS="$(ffprobe -v error -show_entries stream=codec_type -of csv=p=0 "$TMP/out.mp4" 2>/dev/null | sort | tr '\n' ' ')"
    if [ "$STREAMS" = "audio video " ]; then pass "MP4 returned with picture and narration"; else fail "/voiceover returned: $(head -c 300 "$TMP/out.mp4")"; fi
  elif [ "$(wc -c < "$TMP/out.mp4")" -gt 2000 ]; then pass "MP4 returned"; else fail "/voiceover returned: $(head -c 300 "$TMP/out.mp4")"; fi
fi

echo
if [ "$FAILED" -eq 0 ]; then echo "All checks passed."; else echo "Some checks failed. Paste the FAIL lines to get help."; fi
exit "$FAILED"
