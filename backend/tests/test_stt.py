import sys
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient

import app as app_module
import stt

app_module.limiter.enabled = False  # rate limiting is not what these tests cover
client = TestClient(app_module.app)


class FakeModel:
    def __init__(self, duration=5.0):
        self.duration = duration

    def transcribe(self, audio, language=None, **kw):
        if language == "xx":
            raise ValueError("Unsupported language: xx")
        segs = [
            SimpleNamespace(start=0.0, end=1.5, text=" Hello there."),
            SimpleNamespace(start=1.5, end=3.0, text=" "),
            SimpleNamespace(start=3.0, end=4.2, text=" General Kenobi."),
        ]
        info = SimpleNamespace(language=language or "en", language_probability=0.98, duration=self.duration)
        return iter(segs), info


def post(name="a.mp3", data=b"abc", **form):
    return client.post("/transcribe", files={"file": (name, data, "audio/mpeg")}, data=form)


def test_transcribe_ok(monkeypatch):
    monkeypatch.setattr(stt, "get_model", lambda: FakeModel())
    res = post()
    assert res.status_code == 200
    body = res.json()
    assert body["text"] == "Hello there. General Kenobi."
    assert len(body["segments"]) == 2  # blank segment dropped
    assert body["language"] == "en"


def test_language_passthrough(monkeypatch):
    monkeypatch.setattr(stt, "get_model", lambda: FakeModel())
    assert post(language="am").json()["language"] == "am"
    assert post(language="auto").json()["language"] == "en"


def test_rejects_bad_extension():
    assert post(name="virus.exe").status_code == 422


def test_rejects_empty_file():
    assert post(data=b"").status_code == 422


def test_rejects_bad_language_code():
    assert post(language="english!").status_code == 422


def test_unsupported_language_is_422(monkeypatch):
    monkeypatch.setattr(stt, "get_model", lambda: FakeModel())
    assert post(language="xx").status_code == 422


def test_rejects_too_long(monkeypatch):
    monkeypatch.setattr(stt, "get_model", lambda: FakeModel(duration=9999))
    assert post().status_code == 422


def test_rejects_too_large(monkeypatch):
    monkeypatch.setattr(stt, "MAX_UPLOAD_MB", 0)
    monkeypatch.setattr(stt, "get_model", lambda: FakeModel())
    assert post(data=b"x" * 10).status_code == 413
