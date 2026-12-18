-- Daily usage limits. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to run again. Nothing here is readable from the website: only your backend (service key) can call it.

create table if not exists public.usage_daily (
  subject text not null,                          -- 'u:<user id>' for accounts, 'ip:<hash>' for guests
  day     date not null default ((now() at time zone 'utc')::date),
  kind    text not null check (kind in ('tts_chars', 'stt_seconds', 'vo_seconds')),
  used    bigint not null default 0 check (used >= 0),
  primary key (subject, day, kind)
);
alter table public.usage_daily enable row level security;   -- no policies: browsers cannot read or write it

-- Adds p_amount to today's counter only if the result stays within p_limit. Atomic.
create or replace function public.consume_usage(p_subject text, p_kind text, p_amount bigint, p_limit bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  today date := (now() at time zone 'utc')::date;
  cur bigint;
begin
  insert into usage_daily (subject, day, kind, used) values (p_subject, today, p_kind, 0)
    on conflict do nothing;

  update usage_daily set used = used + p_amount
    where subject = p_subject and day = today and kind = p_kind and used + p_amount <= p_limit
    returning used into cur;

  if cur is null then
    select used into cur from usage_daily where subject = p_subject and day = today and kind = p_kind;
    return jsonb_build_object('allowed', false, 'used', coalesce(cur, 0), 'limit', p_limit);
  end if;
  return jsonb_build_object('allowed', true, 'used', cur, 'limit', p_limit);
end;
$$;

-- Today's totals for one caller.
create or replace function public.get_usage(p_subject text)
returns table (kind text, used bigint)
language sql
security definer
set search_path = public
as $$
  select kind, used from usage_daily
  where subject = p_subject and day = (now() at time zone 'utc')::date;
$$;

revoke all on function public.consume_usage(text, text, bigint, bigint) from public, anon, authenticated;
revoke all on function public.get_usage(text) from public, anon, authenticated;
grant execute on function public.consume_usage(text, text, bigint, bigint) to service_role;
grant execute on function public.get_usage(text) to service_role;

-- Optional housekeeping: delete counters older than 35 days.
-- delete from public.usage_daily where day < current_date - 35;
