# Usage limits and the microphone

## What it does
The backend counts what each caller uses per day (resets at midnight UTC) and refuses requests over the allowance with a clear message. The website shows a small meter on each tool.

| | Guest (not signed in) | Free account | Premium |
|---|---|---|---|
| Text to speech | 3,000 characters | 20,000 characters | 200,000 characters |
| Speech to text | 3 minutes | 15 minutes | 120 minutes |
| Video voice-over | needs an account | 5 minutes | 60 minutes |

Guests are recognized by a salted hash of their IP address (the address itself is not stored). This is a deterrent, not strong security: people behind one shared network share a guest allowance, and a VPN can get around it. Accounts are the reliable way to limit usage.

Change the numbers in `LIMITS` at the top of `backend/usage.py`, then redeploy.

## Turn it on (about 10 minutes)
Limits stay **off** until these steps are done, so nothing breaks in the meantime.

1. **Supabase accounts first.** Follow `docs/accounts.md` if you have not already.
2. **Create the counters.** In Supabase, SQL Editor, paste and run `docs/usage.sql`.
3. **Get three values** from Supabase, Project Settings, API: the Project URL, the `anon` key and the `service_role` key.
   The `service_role` key is a **secret**. Put it only in Modal. Never in Cloudflare, the frontend or GitHub.
4. **Store them in Modal** (use your own values; `USAGE_SALT` is any long random text):
   ```bash
   source ~/.venvs/modal/bin/activate
   modal secret create sonora-supabase \
     SUPABASE_URL=https://YOUR-PROJECT.supabase.co \
     SUPABASE_ANON_KEY=YOUR_ANON_KEY \
     SUPABASE_SERVICE_KEY=YOUR_SERVICE_ROLE_KEY \
     USAGE_SALT=$(head -c 24 /dev/urandom | base64)
   ```
5. **Attach the secret.** In `modal_app.py`, change the `secrets=[...]` line to:
   ```python
   secrets=[
       modal.Secret.from_dict({"ALLOWED_ORIGINS": "*"}),
       modal.Secret.from_name("sonora-supabase"),
   ],
   ```
   then run `modal deploy modal_app.py`.
6. **Check it.**
   ```bash
   curl https://YOUR-API-URL/usage
   ```
   You should see `"enabled":true,"plan":"guest"`. If you see `{"enabled":false}`, the secret is not attached.

## Giving someone Premium by hand
Until a payment provider is connected, grant access manually. First create the `subscriptions` table from `docs/payments.md`. Then, in the SQL Editor (find the user's id under Authentication, Users):
```sql
insert into public.subscriptions (user_id, plan, status, current_period_end)
values ('USER-UUID-HERE', 'premium', 'active', now() + interval '30 days')
on conflict (user_id) do update
  set plan = 'premium', status = 'active', current_period_end = excluded.current_period_end;
```
Plan lookups are cached for a minute.

## Behavior to know about
- If Supabase cannot be reached, requests are allowed (fail open) so an outage does not take the app down.
- Usage is counted when a request starts and is not refunded if the request later fails.
- Housekeeping: counters older than a month can be deleted (a commented query is at the end of `usage.sql`).

## Microphone recording
On the Speech to text page, the Record button captures audio in the browser and sends it through the same transcription path as an uploaded file, up to 3 minutes. It needs a secure page (https or localhost) and the visitor's permission. Chrome and Firefox record WebM or Ogg, Safari records MP4/M4A; all are accepted by the backend.
