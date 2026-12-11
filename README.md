# Reel — Curated Movie Catalog

An Apple-inspired, mobile-first movie discovery catalog built with **React + Vite + TypeScript**, **Tailwind CSS**, **TanStack Query**, **React Router v6**, and **Supabase** (Postgres + Auth + RLS), with **no Supabase Edge Functions**.

## Features

- **Public Discovery Catalog**: Featured hero carousel, Trending, Now in Theaters, Top Rated, Recently Added, and configurable Genre rails.
- **Full-Text + Fuzzy Search**: Postgres `tsvector` + `pg_trgm` RPC search across movies and people with URL-synced filters (genres, year range, rating, runtime, language, sort).
- **Rich Movie & Person Pages**: Backdrops, posters with responsive `srcset`, YouTube trailer modal, photo lightbox, JustWatch-powered **Where to Watch** by country, collection rails, similar movies RPC, and year-grouped filmographies.
- **Private Local Watchlist**: Stored entirely in browser `localStorage` (`reel:watchlist:v1` & `reel:watched:v1`) with cross-tab sync and JSON export/import—no public sign-up required.
- **Admin Console (`/admin`)**: Protected by Supabase Auth + `admins` table RLS. Search TMDB, import by ID/URL or bulk lists with rate limiting and retry/backoff, edit/feature/hide movies, enrich people biographies, reorder homepage genre rails, and export CSV/JSON.

---

## 1. Setup & Environment Variables

Create a `.env` file based on `.env.example`:

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

> **Note for quick preview:** You can also enter your Supabase URL and Anon Key directly in `/admin/login` (stored in browser `localStorage` as a local override). Never expose `SUPABASE_SERVICE_ROLE_KEY` with a `VITE_` prefix.

Install dependencies and start the dev server:

```bash
npm install
npm run dev
```

---

## 2. Run Database Migrations

1. Open your Supabase project's **SQL Editor**.
2. Paste and run the contents of `supabase/migrations/001_init.sql`.
   This creates all tables (`movies`, `people`, `genres`, `movie_cast`, `movie_crew`, `movie_videos`, `movie_images`, `watch_providers`, `movie_watch_providers`, `keywords`, `admins`), enables **Row Level Security** on every table, and creates the `search_movies`, `search_people`, `similar_movies`, and `person_filmography` RPCs.
3. Optionally run `supabase/seed.sql` to pre-populate standard TMDB genres.

---

## 3. Create the First Admin User

1. In your Supabase Dashboard, go to **Authentication → Users → Add User** and create an email/password account.
2. Copy the new user's UUID.
3. In the **SQL Editor**, insert that UUID into `admins`:

```sql
insert into admins (user_id)
values ('YOUR-USER-UUID-HERE')
on conflict do nothing;
```

4. Visit `/admin/login` and sign in with that email and password.

---

## 4. TMDB Token Setup & Architecture Tradeoff

1. Create a free account at [themoviedb.org](https://www.themoviedb.org/) and copy your **API Read Access Token (v4 auth)** from Account Settings → API.
2. Sign in to `/admin` and go to **Settings** (`/admin/settings`).
3. Paste your TMDB Read Access Token and click **Save Token**.

### Token-in-Browser Tradeoff (No Edge Functions)
Because this architecture intentionally avoids Supabase Edge Functions or a custom backend proxy, the TMDB Read Access Token is stored **only in the admin's browser `localStorage`** (`reel:tmdb:token`). It is never bundled in `VITE_*` build variables and never persisted to Supabase. Public visitors never call the TMDB API (only TMDB's public `image.tmdb.org` CDN for images).

### Optional Local CLI Bulk Import
If you prefer importing ~50+ movies from the command line without pasting your TMDB token in a browser, add `SUPABASE_SERVICE_ROLE_KEY` and `TMDB_READ_TOKEN` to `.env` (never prefixed with `VITE_`) and run:

```bash
node scripts/import.mjs popular 3
```

---

## 5. Deploying (Vercel / Netlify)

1. Push the repository to GitHub.
2. Connect the project in **Vercel** or **Netlify**:
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables in your host's dashboard.
4. For SPA routing, ensure fallback rewrites route all paths to `/index.html`.

---

## Attribution

This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability data powered by JustWatch.
