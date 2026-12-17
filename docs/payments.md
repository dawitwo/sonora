# Payments plan

Premium is not on sale yet. This page records the options and a design that works with whichever provider you can actually use.

## Reality check: Stripe
Stripe's own documentation lists Ethiopia as an unsupported business location, so a business registered in Ethiopia cannot open a normal Stripe account. Lemon Squeezy, a popular alternative, announced it is shutting down and moving customers to Stripe's merchant-of-record product, which is also not available in every country. Check each provider's current country list before you plan around it, because these lists change.

## Options to evaluate
| Route | Good for | Watch out for |
|---|---|---|
| Paddle (merchant of record) | Global card payments, handles sales tax and invoices | Confirm that sellers in your country are accepted and how payouts reach you |
| Local gateway such as Chapa | Customers paying in Ethiopian birr by local methods | Mostly local customers, check fees and settlement |
| Payment link or invoice from a provider that accepts you | Very first paying customers | Manual work, not for scale |
| Company registered in a Stripe-supported country | Full Stripe access | Real legal and accounting cost and obligations. Get professional advice first |

None of these have been tested by this project.

## Provider-neutral design
Keep your product independent of any one payment company. The app only asks one question: **does this user have an active plan?**

1. Store plans in a `subscriptions` table (SQL below). Users can read their own row. Only a trusted server can write to it.
2. A payment provider's webhook, or you by hand at first, sets the row: user, plan, status, expiry.
3. The backend reads the signed-in user's token, looks up the plan and applies the right limits (length, voices, speed).
4. Switching provider later changes only step 2.

```sql
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'premium')),
  status text not null default 'active',
  current_period_end timestamptz,
  provider text,
  provider_ref text,
  updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
create policy "read own subscription" on public.subscriptions
  for select to authenticated using (auth.uid() = user_id);
-- No insert/update policy: writes happen only with the service_role key on a server.
```

## Suggested order
1. Keep collecting waitlist signups and talk to the people on it.
2. Pre-sell to a handful of them using whatever payment route you can use today, and grant access by hand in the `subscriptions` table.
3. When demand is proven, integrate the provider that accepts you, with a webhook receiver on your backend that verifies the provider's signature and writes `subscriptions` using the service key (never in the frontend).
4. Add per-plan limits in the backend.
