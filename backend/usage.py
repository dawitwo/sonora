"""Per-account daily usage limits, stored in Supabase (free plan).

Who is calling?
  - a signed-in user (Authorization: Bearer <Supabase access token>)  -> plan "free" or "premium"
  - anyone else, identified by a salted hash of their IP              -> plan "guest"
Counters live in the Supabase table usage_daily and are updated by the SQL function
consume_usage (see docs/usage.sql), which is atomic, so parallel requests cannot overshoot a limit.

Limits are OFF until SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_KEY are set on the server.
If Supabase cannot be reached, requests are allowed (fail open) so an outage does not take the app down.
"""
import hashlib
import json
import logging
import os
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from datetime import datetime, timezone

from fastapi import HTTPException, Request

log = logging.getLogger("sonora.usage")

SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY", "")
SALT = os.getenv("USAGE_SALT", "sonora-change-me")

KINDS = ("tts_chars", "stt_seconds", "vo_seconds")
UNITS = {"tts_chars": "characters of speech", "stt_seconds": "seconds of transcription", "vo_seconds": "seconds of video"}

# Daily allowances per plan. A limit of 0 means "not available on this plan".
LIMITS = {
    "guest": {"tts_chars": 3_000, "stt_seconds": 180, "vo_seconds": 0},
    "free": {"tts_chars": 20_000, "stt_seconds": 900, "vo_seconds": 300},
    "premium": {"tts_chars": 200_000, "stt_seconds": 7_200, "vo_seconds": 3_600},
}

_user_cache: dict[str, tuple[float, str | None]] = {}
_plan_cache: dict[str, tuple[float, str]] = {}


def enabled() -> bool:
    return bool(SUPABASE_URL and SUPABASE_ANON_KEY and SUPABASE_SERVICE_KEY)


def _request(method: str, url: str, headers: dict, body=None, timeout: float = 8.0):
    """Returns (status, parsed_json). Status 0 means the request itself failed."""
    data = json.dumps(body).encode() if body is not None else None
    hdrs = dict(headers)
    if data is not None:
        hdrs["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, method=method, headers=hdrs)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read()
            return r.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as e:
        try:
            payload = json.loads(e.read() or b"null")
        except ValueError:
            payload = None
        return e.code, payload
    except (urllib.error.URLError, TimeoutError, OSError, ValueError) as e:
        log.warning("Supabase request failed: %s", e)
        return 0, None


def _service_headers() -> dict:
    return {"apikey": SUPABASE_SERVICE_KEY, "Authorization": f"Bearer {SUPABASE_SERVICE_KEY}"}


def _client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _bearer(request: Request) -> str | None:
    auth = request.headers.get("authorization", "")
    return auth[7:].strip() if auth.lower().startswith("bearer ") and len(auth) > 7 else None


def _verify(token: str) -> str | None:
    """Ask Supabase who this token belongs to. Works with any signing-key setup. Cached for 5 minutes."""
    key = hashlib.sha256(token.encode()).hexdigest()
    hit = _user_cache.get(key)
    if hit and hit[0] > time.time():
        return hit[1]
    status, body = _request("GET", f"{SUPABASE_URL}/auth/v1/user", {"apikey": SUPABASE_ANON_KEY, "Authorization": f"Bearer {token}"})
    uid = body.get("id") if status == 200 and isinstance(body, dict) else None
    if status in (200, 401, 403):  # do not cache outages
        if len(_user_cache) > 2000:
            _user_cache.clear()
        _user_cache[key] = (time.time() + 300, uid)
    return uid


def _plan_for(uid: str) -> str:
    hit = _plan_cache.get(uid)
    if hit and hit[0] > time.time():
        return hit[1]
    plan = "free"
    status, rows = _request(
        "GET",
        f"{SUPABASE_URL}/rest/v1/subscriptions?user_id=eq.{uid}&select=plan,status,current_period_end&limit=1",
        _service_headers(),
    )
    if status == 200 and isinstance(rows, list) and rows:
        row = rows[0]
        end = row.get("current_period_end")
        try:
            # replace("Z") keeps this working on Python 3.10
            alive = end is None or datetime.fromisoformat(end.replace("Z", "+00:00")) > datetime.now(timezone.utc)  # noqa: FURB162, UP017
        except ValueError:
            alive = False
        if row.get("plan") == "premium" and row.get("status") == "active" and alive:
            plan = "premium"
    _plan_cache[uid] = (time.time() + 60, plan)
    return plan


@dataclass
class Subject:
    key: str
    plan: str


def identify(request: Request) -> Subject:
    token = _bearer(request)
    if token:
        uid = _verify(token)
        if uid:
            return Subject(f"u:{uid}", _plan_for(uid))
    digest = hashlib.sha256(f"{SALT}{_client_ip(request)}".encode()).hexdigest()[:20]
    return Subject(f"ip:{digest}", "guest")


def _limit_message(plan: str, kind: str, limit: int) -> str:
    unit = UNITS[kind]
    if plan == "guest":
        return f"Daily guest limit reached ({limit:,} {unit}). Create a free account for a higher limit, or come back tomorrow."
    if plan == "free":
        return f"You have used today's free allowance ({limit:,} {unit}). It resets at midnight UTC. Premium is coming soon."
    return f"Daily limit reached ({limit:,} {unit}). It resets at midnight UTC."


def ensure_allowed(request: Request, kind: str) -> None:
    """Cheap early check, before reading large uploads: is this feature available on the caller's plan at all?"""
    if not enabled():
        return
    subject = identify(request)
    if LIMITS[subject.plan][kind] <= 0:
        raise HTTPException(401, "Video voice-over needs a free account. Sign in to continue.")


def consume(request: Request, kind: str, amount: float) -> None:
    """Count usage against today's allowance, or raise 429."""
    if not enabled():
        return
    subject = identify(request)
    limit = LIMITS[subject.plan][kind]
    if limit <= 0:
        raise HTTPException(401, "This feature needs a free account. Sign in to continue.")
    status, out = _request(
        "POST",
        f"{SUPABASE_URL}/rest/v1/rpc/consume_usage",
        _service_headers(),
        {"p_subject": subject.key, "p_kind": kind, "p_amount": int(amount), "p_limit": limit},
    )
    if status != 200 or not isinstance(out, dict):
        log.warning("consume_usage unavailable (status %s); allowing request", status)
        return
    if not out.get("allowed"):
        raise HTTPException(429, _limit_message(subject.plan, kind, limit))


def report(request: Request) -> dict:
    if not enabled():
        return {"enabled": False}
    subject = identify(request)
    used = dict.fromkeys(KINDS, 0)
    status, rows = _request("POST", f"{SUPABASE_URL}/rest/v1/rpc/get_usage", _service_headers(), {"p_subject": subject.key})
    if status == 200 and isinstance(rows, list):
        for row in rows:
            if row.get("kind") in used:
                used[row["kind"]] = int(row.get("used", 0))
    return {"enabled": True, "plan": subject.plan, "limits": LIMITS[subject.plan], "used": used}
