# Barber App

Booking app for a single barber shop. Customers sign in with Google, pick a service and a free time, and manage their appointments. The barber uses the same app at `/barber` to run the agenda (walk-ins, moves, cancellations, no-shows, blocked time) and to manage services, opening hours, time off, booking rules and shop details.

Built with Vite, React, TypeScript, Tailwind CSS, TanStack Query and Supabase (Postgres, Auth, Realtime). Italian by default, English via the language toggle. Installable as a PWA.

## Local development

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the Supabase URL and anon key.
3. `npm run dev`

`npm run build` type-checks and builds, `npm run lint` runs oxlint, `npm test` runs the unit tests (Vitest, `src/**/*.test.ts`), `npm run test:db` runs the database tests (pgTAP, `supabase/tests`) against the local stack from `npm run demo:db`, `npm run preview` serves the build (the service worker only runs there, not in dev).

The database tests clear bookings, hours and settings inside a transaction they roll back, so run them only against the local stack, never with `--remote`.

`npm run test:e2e` runs the browser tests (Playwright, `e2e/`) on a phone-sized Chromium: booking and cancelling as a customer, the barber agenda, a walk-in with a cancel reason, and a 320px layout check. It reloads the demo data into the local stack first (bookings are wiped), then starts `npm run dev:demo` on port 5199 if it isn't already running. The first time, run `npx playwright install chromium`. Each test signs in as a new anonymous demo user and the local stack allows 30 of those per hour, so back-to-back runs can hit that limit.

GitHub Actions (`.github/workflows/ci.yml`) runs lint, unit tests and build; a second job applies every migration to a fresh database and runs the database tests; a third starts the local stack with the demo data and runs the browser tests, keeping the Playwright report when they fail. It runs on each push to `main` and each pull request and needs no secrets.

## Supabase setup

1. Create a project and apply the files in `supabase/migrations` in order (`0001` → latest), either in the SQL Editor or with `npx supabase db push` after `npx supabase link`.
2. **Authentication → Providers → Google**: enable it with a Google OAuth client. In Google Cloud the authorised redirect URI is `https://<project-ref>.supabase.co/auth/v1/callback`.
3. **Authentication → URL Configuration**:
   - Site URL: the production URL, e.g. `https://your-app.vercel.app`
   - Redirect URLs: the production URL, `http://localhost:5173`, and `https://*-<your-vercel-team>.vercel.app/**` if you want sign-in to work on preview deployments
4. Sign in once with the barber's Google account, then make it the barber in the SQL Editor:

   ```sql
   update public.profiles set role = 'barber' where email = 'barber@example.com';
   ```

5. Set the shop name, address, phone, hours and services from the app under **Gestione**.

After changing the schema, regenerate the TypeScript types with `npm run db:types` (the script points at the live project ref).

Secrets: only the anon key goes in the app. The service-role key, database password and CLI token never belong in the repo, in env files committed to git, or in Vercel env vars for this app.

## Email notifications

Booking changes and day-before reminders are queued in `public.notifications` by the database and sent by the `send-notifications` Edge Function through [Resend](https://resend.com). pg_cron calls the function once a minute when something is waiting; failed emails are retried up to five times, and entries older than 90 days are purged.

1. In Resend, verify a domain you own (without one Resend only delivers to your own address) and create an API key with sending access.
2. Deploy the function: `npx supabase functions deploy send-notifications --no-verify-jwt`.
3. Set its secrets, typing the values in your own terminal or in **Edge Functions → Secrets** in the dashboard:

   | Secret | Value |
   | --- | --- |
   | `RESEND_API_KEY` | the Resend API key |
   | `NOTIFY_FROM` | sender, e.g. `Barber Shop <prenotazioni@your-domain.it>` |
   | `NOTIFY_SECRET` | a long random string, e.g. from `openssl rand -hex 32` |
   | `APP_URL` | the production URL, used for the link in each email |
   | `DEFAULT_LANGUAGE` | `it` or `en` |

4. In the SQL Editor, store the function URL and the same secret in Vault so pg_cron can call it:

   ```sql
   select vault.create_secret('https://<project-ref>.supabase.co/functions/v1/send-notifications', 'notify_function_url');
   select vault.create_secret('<the NOTIFY_SECRET value>', 'notify_secret');
   ```

The barber chooses the alert address and can turn alerts off under **Gestione → Notifiche**; customers can turn their emails off in **Profilo**. Each email is written in the language the person last used in the app, or `DEFAULT_LANGUAGE` if they never signed in after this was added.

Nothing is sent until both Vault secrets exist, and anything queued more than a day before the first successful run is skipped rather than sent late. `select kind, attempts, sent_at, last_error from public.notifications order by created_at desc` shows what happened to each one. Setting `NOTIFY_DRY_RUN=true` on the function logs emails instead of sending them.

## Deploying on Vercel

`vercel.json` sets the build, SPA rewrites and cache headers (hashed assets cached for a year, `index.html` and the service worker always revalidated).

1. Import the Git repository in Vercel; the Vite framework preset is detected.
2. In **Settings → Environment Variables** add:

   | Variable | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` | Supabase project URL |
   | `VITE_SUPABASE_ANON_KEY` | Supabase anon key |
   | `VITE_DEFAULT_LANGUAGE` | `it` or `en` |
   | `VITE_APP_NAME` | Name in the browser tab and installed app |
   | `VITE_APP_SHORT_NAME` | Name under the home screen icon |

3. Deploy, then add the production URL to the Supabase redirect URLs (step 3 above).

Env vars are baked in at build time, so redeploy after changing them.

Several deployments (for example a separate English one) are separate Vercel projects pointing at the same repository, each with its own env vars and, if needed, its own Supabase project.

## Demo deployment

The demo runs the same code against a separate Supabase project full of fake data. Visitors click **Try the demo**, get a temporary anonymous account (no Google sign-in) and can switch between the customer and barber view from a banner at the top.

Never point the demo at the live database: `supabase/demo/demo.sql` lets any visitor become the barber.

1. Create a second Supabase project.
2. Apply every file in `supabase/migrations` in order, then `supabase/demo/demo.sql`. The demo file:
   - fills in a name and phone for new profiles, so visitors skip onboarding
   - adds `demo_set_role`, used by the view switch
   - adds `demo_reset`, which rebuilds the shop, services, hours and two weeks of fake appointments and removes anonymous accounts older than a day
   - schedules `demo_reset` every night at 04:00 UTC with `pg_cron` and runs it once

   If `create extension pg_cron` fails, enable **Integrations → Cron** in the dashboard and run the last two statements again. To refresh the data by hand, run `select public.demo_reset();` in the SQL Editor.
3. **Authentication → Sign In / Providers**: turn on **Allow anonymous sign-ins**. Google is not needed. Consider enabling CAPTCHA (Authentication → Attack Protection) to limit abuse.
4. **Authentication → URL Configuration**: set the Site URL to the demo's Vercel URL.
5. Create a second Vercel project from the same repository with:

   | Variable | Value |
   | --- | --- |
   | `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | the demo project's values |
   | `VITE_DEFAULT_LANGUAGE` | `en` |
   | `VITE_APP_NAME` | e.g. `Barber App Demo` |
   | `VITE_DEMO` | `true` |

All visitors share the same fake shop, so changes made by one are visible to others until the nightly reset.

### Running the demo locally

No cloud project needed: the Supabase CLI runs a local copy of Supabase in Docker, configured in `supabase/config.jsonc` (anonymous sign-ins on, seeding off).

1. Start Docker Desktop.
2. `npm run demo:db` starts local Supabase (applying `supabase/migrations`), loads `supabase/demo/demo.sql` and writes `.env.demo.local`. The first run downloads the Docker images and takes a few minutes.
3. `npm run dev:demo` starts the app against it on http://localhost:5173. Your normal `.env.local` is left untouched, so `npm run dev` still uses the live project.

`npm run demo:reset` reloads the fake data, `npm run demo:stop` shuts local Supabase down. The local Studio (database browser) is at http://localhost:54323.
