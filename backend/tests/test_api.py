import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import numpy as np
from fastapi.testclient import TestClient

import app as app_module

client = TestClient(app_module.app)


class FakeTensor:
    def __init__(self, arr):
        self.arr = arr

    def numpy(self):
        return self.arr


class FakePipeline:
    def __call__(self, text, voice, speed):
        yield "g", "p", FakeTensor(np.zeros(2400, dtype="float32"))


def test_health():
    assert client.get("/").json()["status"] == "ok"


def test_voices():
    voices = client.get("/voices").json()["voices"]
    assert any(v["id"] == "af_heart" for v in voices)


def test_rejects_empty_text():
    assert client.post("/tts", json={"text": ""}).status_code == 422


def test_rejects_unknown_voice():
    assert client.post("/tts", json={"text": "hi", "voice": "nope"}).status_code == 422


def test_tts_returns_wav(monkeypatch):
    monkeypatch.setattr(app_module, "get_pipeline", lambda lang: FakePipeline())
    res = client.post("/tts", json={"text": "hello", "voice": "af_heart"})
    assert res.status_code == 200
    assert res.content[:4] == b"RIFF"
