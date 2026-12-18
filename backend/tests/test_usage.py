import sys
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest
from fastapi.testclient import TestClient

import app as app_module
import stt
import usage

app_module.limiter.enabled = False
client = TestClient(app_module.app)


class FakeSupabase:
    """Stands in for Supabase: auth, the subscriptions table and the two SQL functions."""

    def __init__(self):
        self.used = {}
        self.users = {"tok-alice": "alice", "tok-pro": "pro"}
        self.premium = {"pro"}
        self.down = False

    def __call__(self, method, url, headers, body=None, timeout=8.0):
        if self.down:
            return 0, None
        if url.endswith("/auth/v1/user"):
            uid = self.users.get(headers["Authorization"].removeprefix("Bearer "))
            return (200, {"id": uid}) if uid else (401, {"msg": "bad token"})
        if "/rest/v1/subscriptions" in url:
            uid = url.split("user_id=eq.")[1].split("&")[0]
            row = [{"plan": "premium", "status": "active", "current_period_end": None}] if uid in self.premium else []
            return 200, row
        if url.endswith("/rpc/consume_usage"):
            key = (body["p_subject"], body["p_kind"])
            cur = self.used.get(key, 0)
            if cur + body["p_amount"] > body["p_limit"]:
                return 200, {"allowed": False, "used": cur, "limit": body["p_limit"]}
            self.used[key] = cur + body["p_amount"]
            return 200, {"allowed": True, "used": self.used[key], "limit": body["p_limit"]}
        if url.endswith("/rpc/get_usage"):
            return 200, [{"kind": k, "used": v} for (subj, k), v in self.used.items() if subj == body["p_subject"]]
        raise AssertionError(f"unexpected call {url}")


class FakeTensor:
    def __init__(self, arr):
        self.arr = arr

    def numpy(self):
        return self.arr


class FakePipeline:
    def __call__(self, text, voice, speed):
        import numpy as np

        yield "g", "p", FakeTensor(np.zeros(2400, dtype="float32"))


class FakeModel:
    def __init__(self, duration):
        self.duration = duration

    def transcribe(self, audio, language=None, **kw):
        info = SimpleNamespace(language="en", language_probability=0.9, duration=self.duration)
        return iter([SimpleNamespace(start=0, end=1, text=" hi")]), info


@pytest.fixture
def sb(monkeypatch):
    fake = FakeSupabase()
    monkeypatch.setattr(usage, "_request", fake)
    monkeypatch.setattr(usage, "SUPABASE_URL", "https://x.supabase.co")
    monkeypatch.setattr(usage, "SUPABASE_ANON_KEY", "anon")
    monkeypatch.setattr(usage, "SUPABASE_SERVICE_KEY", "service")
    monkeypatch.setattr(app_module, "get_pipeline", lambda lang: FakePipeline())
    usage._user_cache.clear()
    usage._plan_cache.clear()
    return fake


def speak(n, token=None, ip="1.1.1.1"):
    headers = {"X-Forwarded-For": ip}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return client.post("/tts", json={"text": "a" * n, "voice": "af_heart"}, headers=headers)


def test_disabled_without_supabase_env(monkeypatch):
    monkeypatch.setattr(usage, "SUPABASE_URL", "")
    monkeypatch.setattr(app_module, "get_pipeline", lambda lang: FakePipeline())
    assert speak(4000).status_code == 200
    assert client.get("/usage").json() == {"enabled": False}


def test_guest_limit_is_enforced(sb):
    assert speak(2000).status_code == 200
    res = speak(2000)
    assert res.status_code == 429
    assert "free account" in res.json()["detail"]


def test_guests_are_counted_per_ip(sb):
    assert speak(2500, ip="1.1.1.1").status_code == 200
    assert speak(2500, ip="2.2.2.2").status_code == 200


def test_signed_in_user_gets_more(sb):
    assert speak(2000, "tok-alice").status_code == 200
    assert speak(2000, "tok-alice").status_code == 200
    assert speak(2000, "tok-alice").status_code == 200  # 6,000 of 20,000


def test_free_limit_message_mentions_reset(sb):
    sb.used[("u:alice", "tts_chars")] = 19_500
    res = speak(1000, "tok-alice")
    assert res.status_code == 429
    assert "midnight UTC" in res.json()["detail"]


def test_premium_gets_the_largest_allowance(sb):
    sb.used[("u:pro", "tts_chars")] = 100_000
    assert speak(1000, "tok-pro").status_code == 200


def test_bad_token_falls_back_to_guest(sb):
    assert speak(2000, "tok-bogus").status_code == 200
    assert speak(2000, "tok-bogus").status_code == 429


def test_fails_open_when_supabase_is_down(sb):
    sb.down = True
    assert speak(4000).status_code == 200


def test_transcription_is_counted_in_seconds(sb, monkeypatch):
    monkeypatch.setattr(stt, "get_model", lambda: FakeModel(100))

    def go():
        return client.post("/transcribe", files={"file": ("a.mp3", b"abc", "audio/mpeg")}, headers={"X-Forwarded-For": "3.3.3.3"})

    assert go().status_code == 200   # 100 of 180 s
    assert go().status_code == 429   # would be 200 of 180 s


def test_voiceover_needs_an_account(sb):
    res = client.post(
        "/voiceover",
        files={"video": ("a.mp4", b"abc", "video/mp4"), "narration": ("n.wav", b"abc", "audio/wav")},
        headers={"X-Forwarded-For": "4.4.4.4"},
    )
    assert res.status_code == 401
    assert "free account" in res.json()["detail"]


def test_usage_report(sb):
    speak(1500, "tok-alice")
    body = client.get("/usage", headers={"Authorization": "Bearer tok-alice"}).json()
    assert body["enabled"] and body["plan"] == "free"
    assert body["used"]["tts_chars"] == 1500
    assert body["limits"]["tts_chars"] == 20_000


def test_cors_allows_authorization_header(sb):
    res = client.options(
        "/tts",
        headers={"Origin": "https://example.com", "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "authorization,content-type"},
    )
    assert res.status_code == 200
    assert "authorization" in res.headers["access-control-allow-headers"].lower()
