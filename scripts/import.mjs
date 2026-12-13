#!/usr/bin/env node
import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const TMDB_TOKEN = process.env.TMDB_READ_TOKEN;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !TMDB_TOKEN) {
  console.error(
    'Missing required env vars: VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, TMDB_READ_TOKEN'
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const KEY_CREW_JOBS = new Set([
  'Director',
  'Writer',
  'Screenplay',
  'Story',
  'Producer',
  'Original Music Composer',
  'Director of Photography',
]);

function toSlug(input) {
  return (
    input
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'item'
  );
}

function pickBestLogo(logos = []) {
  return [...logos]
    .sort((a, b) => {
      const languagePriority = Number(b.iso_639_1 === 'en') - Number(a.iso_639_1 === 'en');
      if (languagePriority !== 0) return languagePriority;
      const voteDifference = (b.vote_average || 0) - (a.vote_average || 0);
      if (voteDifference !== 0) return voteDifference;
      return (b.width || 0) - (a.width || 0);
    })[0]?.file_path || null;
}

async function tmdbFetch(path, params = {}) {
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }
  const isV3 = /^[a-f0-9]{32}$/i.test(TMDB_TOKEN);
  const headers = { Accept: 'application/json' };
  if (isV3) url.searchParams.set('api_key', TMDB_TOKEN);
  else headers.Authorization = `Bearer ${TMDB_TOKEN}`;

  const res = await fetch(url.toString(), { headers });
  if (!res.ok) throw new Error(`TMDB ${path} failed (${res.status})`);
  return res.json();
}

async function importMovie(movieId) {
  const data = await tmdbFetch(`/movie/${movieId}`, {
    append_to_response: 'credits,videos,images,release_dates,watch/providers,keywords,external_ids',
    include_image_language: 'en,null',
  });

  const genres = data.genres || [];
  const selectedLogo = pickBestLogo(data.images?.logos);
  if (genres.length > 0) {
    await supabase.from('genres').upsert(
      genres.map((g) => ({ id: g.id, name: g.name })),
      { onConflict: 'id' }
    );
  }

  await supabase.from('movies').upsert(
    {
      id: data.id,
      imdb_id: data.imdb_id || data.external_ids?.imdb_id || null,
      slug: toSlug(data.title),
      title: data.title,
      original_title: data.original_title || null,
      tagline: data.tagline || null,
      overview: data.overview || null,
      release_date: data.release_date || null,
      runtime: data.runtime || null,
      status: data.status || null,
      original_language: data.original_language || null,
      budget: data.budget || null,
      revenue: data.revenue || null,
      vote_average: data.vote_average != null ? Number(data.vote_average.toFixed(1)) : null,
      vote_count: data.vote_count ?? null,
      popularity: data.popularity ?? null,
      poster_path: data.poster_path || null,
      backdrop_path: data.backdrop_path || null,
      logo_path: selectedLogo,
      production_countries: data.production_countries || [],
      production_companies: data.production_companies || [],
      collection: data.belongs_to_collection || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );

  const logoRows = (data.images?.logos || []).map((logo) => ({
    movie_id: data.id,
    kind: 'logo',
    file_path: logo.file_path,
    width: logo.width || null,
    height: logo.height || null,
    iso_639_1: logo.iso_639_1 || null,
    vote_average: logo.vote_average ?? null,
    vote_count: logo.vote_count ?? null,
  }));
  if (logoRows.length > 0) {
    const { error: logoErr } = await supabase
      .from('movie_images')
      .upsert(logoRows, { onConflict: 'movie_id,file_path' });
    if (logoErr) throw logoErr;
  }

  await supabase.from('movie_genres').delete().eq('movie_id', data.id);
  if (genres.length > 0) {
    await supabase
      .from('movie_genres')
      .insert(genres.map((g) => ({ movie_id: data.id, genre_id: g.id })));
  }

  const topCast = data.credits?.cast || [];
  const keyCrew = (data.credits?.crew || []).filter((c) => KEY_CREW_JOBS.has(c.job));
  const peopleMap = new Map();

  for (const c of topCast) {
    peopleMap.set(c.id, {
      id: c.id,
      name: c.name,
      slug: toSlug(c.name),
      profile_path: c.profile_path || null,
      known_for_department: c.known_for_department || 'Acting',
      popularity: c.popularity ?? null,
    });
  }
  for (const cr of keyCrew) {
    if (!peopleMap.has(cr.id)) {
      peopleMap.set(cr.id, {
        id: cr.id,
        name: cr.name,
        slug: toSlug(cr.name),
        profile_path: cr.profile_path || null,
        known_for_department: cr.known_for_department || cr.department || null,
        popularity: cr.popularity ?? null,
      });
    }
  }
  const peopleList = Array.from(peopleMap.values());
  if (peopleList.length > 0) {
    await supabase.from('people').upsert(peopleList, { onConflict: 'id' });
  }

  await supabase.from('movie_cast').delete().eq('movie_id', data.id);
  if (topCast.length > 0) {
    const dedupCast = new Map();
    for (const c of topCast) {
      const char = (c.character || '').trim();
      const k = `${c.id}::${char}`;
      if (!dedupCast.has(k)) {
        dedupCast.set(k, {
          movie_id: data.id,
          person_id: c.id,
          character: char,
          cast_order: c.order ?? 999,
        });
      }
    }
    await supabase.from('movie_cast').insert(Array.from(dedupCast.values()));
  }

  await supabase.from('movie_crew').delete().eq('movie_id', data.id);
  if (keyCrew.length > 0) {
    const dedupCrew = new Map();
    for (const cr of keyCrew) {
      const k = `${cr.id}::${cr.job}`;
      if (!dedupCrew.has(k)) {
        dedupCrew.set(k, {
          movie_id: data.id,
          person_id: cr.id,
          job: cr.job,
          department: cr.department || null,
        });
      }
    }
    await supabase.from('movie_crew').insert(Array.from(dedupCrew.values()));
  }

  console.log(`✓ Imported ${data.title} (#${data.id})`);
}

async function main() {
  const list = process.argv[2] || 'popular';
  const pages = Number.parseInt(process.argv[3] || '3', 10);

  const ids = new Set();
  for (let p = 1; p <= pages; p++) {
    const res = await tmdbFetch(`/movie/${list}`, { page: p });
    for (const m of res.results || []) ids.add(m.id);
  }

  console.log(`Importing ${ids.size} movies from /movie/${list}...`);
  for (const id of ids) {
    try {
      await importMovie(id);
      await new Promise((r) => setTimeout(r, 50));
    } catch (err) {
      console.error(`✗ Failed #${id}:`, err.message);
    }
  }
}

main();
