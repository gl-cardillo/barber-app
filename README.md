# Barber App

Booking app for a single barber shop. Customers sign in with Google, pick a service and a free time, and manage their appointments. The barber uses the same app at `/barber` to run the agenda (walk-ins, moves, cancellations, no-shows, blocked time) and to manage services, opening hours, time off, booking rules and shop details.

Built with Vite, React, TypeScript, Tailwind CSS, TanStack Query and Supabase (Postgres, Auth, Realtime). Italian by default, English via the language toggle. Installable as a PWA.

## Local development

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the Supabase URL and anon key.
3. `npm run dev`

`npm run build` type-checks and builds, `npm run lint` runs oxlint, `npm run preview` serves the build (the service worker only runs there, not in dev).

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
