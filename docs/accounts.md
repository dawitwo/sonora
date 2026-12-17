# Accounts and waitlist (Supabase)

Sign-in, saved Studio projects and the Premium waitlist use [Supabase](https://supabase.com), which has a free plan that does not need a card. If you skip this, the site still works: sign-in is hidden and the waitlist falls back to an email link.

## Set up

1. Create a project at supabase.com. Choose a region near your users.
2. Open **SQL Editor**, paste the contents of `docs/supabase.sql` and run it. This creates the `projects` and `waitlist` tables with row-level security, so users can only read their own projects.
3. Open **Project Settings, API** and copy the **Project URL** and the **anon public** key. The anon key is meant to be public. Never put the `service_role` key in the frontend.
4. Add them as build variables in Cloudflare (Settings, Variables) and in `frontend/.env.local` for local work:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
5. Open **Authentication, URL Configuration** and set **Site URL** to your live site. Add `http://localhost:3000` under Redirect URLs for local testing.
6. Redeploy the frontend. `NEXT_PUBLIC_` values are baked in at build time.

## Email confirmation
By default new users must confirm their email. Supabase's built-in email sender is heavily rate-limited, which is fine for testing but not for launch. For testing you can turn off **Confirm email** under Authentication, Providers, Email. Before a real launch, configure your own SMTP provider.

## Reading the waitlist
Supabase dashboard, **Table Editor, waitlist**. The website can add rows but cannot read them.

## Not built yet
Password reset, Google sign-in, per-account usage limits and payments.
