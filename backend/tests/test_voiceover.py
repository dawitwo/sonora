import shutil
import subprocess
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient

import app as app_module

app_module.limiter.enabled = False
client = TestClient(app_module.app)

needs_ffmpeg = pytest.mark.skipif(shutil.which("ffmpeg") is None, reason="ffmpeg not installed")


def make_media(tmp_path, with_audio=True):
    video = tmp_path / "clip.mp4"
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "testsrc=duration=2:size=160x120:rate=10"]
    if with_audio:
        cmd += ["-f", "lavfi", "-i", "sine=frequency=300:duration=2", "-c:a", "aac", "-shortest"]
    subprocess.run([*cmd, "-c:v", "libx264", "-pix_fmt", "yuv420p", str(video)], check=True)
    narration = tmp_path / "n.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "sine=frequency=600:duration=1.5", str(narration)], check=True)
    return video, narration


def post(video, narration, **form):
    with open(video, "rb") as v, open(narration, "rb") as n:
        return client.post("/voiceover", files={"video": (video.name, v, "video/mp4"), "narration": (narration.name, n, "audio/wav")}, data=form)


def probe(data, tmp_path):
    p = tmp_path / "result.mp4"
    p.write_bytes(data)
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type", "-of", "csv=p=0", str(p)], check=False, capture_output=True, text=True)
    return set(out.stdout.split())


@needs_ffmpeg
def test_replaces_audio(tmp_path):
    video, narration = make_media(tmp_path)
    res = post(video, narration, original_volume="0")
    assert res.status_code == 200
    assert res.headers["content-type"] == "video/mp4"
    assert probe(res.content, tmp_path) == {"video", "audio"}


@needs_ffmpeg
def test_mixes_with_original(tmp_path):
    video, narration = make_media(tmp_path)
    res = post(video, narration, original_volume="0.3")
    assert res.status_code == 200
    assert probe(res.content, tmp_path) == {"video", "audio"}


@needs_ffmpeg
def test_video_without_audio(tmp_path):
    video, narration = make_media(tmp_path, with_audio=False)
    res = post(video, narration, original_volume="0.5")
    assert res.status_code == 200
    assert probe(res.content, tmp_path) == {"video", "audio"}


def test_rejects_bad_video_type(tmp_path):
    bad = tmp_path / "x.exe"
    bad.write_bytes(b"abc")
    wav = tmp_path / "n.wav"
    wav.write_bytes(b"abc")
    assert post(bad, wav).status_code == 422


def test_rejects_bad_volume(tmp_path):
    v = tmp_path / "a.mp4"
    v.write_bytes(b"abc")
    n = tmp_path / "n.wav"
    n.write_bytes(b"abc")
    assert post(v, n, original_volume="5").status_code == 422


@needs_ffmpeg
def test_rejects_unreadable_video(tmp_path):
    v = tmp_path / "a.mp4"
    v.write_bytes(b"not a video")
    n = tmp_path / "n.wav"
    n.write_bytes(b"not audio")
    assert post(v, n).status_code == 422
