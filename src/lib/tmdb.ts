import { getSupabaseClient } from './supabase';
import { toSlug } from './slug';
import { customTrailerRowId, extractYouTubeId } from './youtube';
import type { WatchProviderType } from '@/src/types/database';

const TMDB_API_BASE = 'https://api.themoviedb.org/3';
const LS_TMDB_TOKEN = 'reel:tmdb:token';

const KEY_CREW_JOBS = new Set([
  'Director',
  'Writer',
  'Screenplay',
  'Story',
  'Producer',
  'Original Music Composer',
  'Director of Photography',
]);

export function getTmdbToken(): string {
  try {
    return localStorage.getItem(LS_TMDB_TOKEN)?.trim() || '';
  } catch {
    return '';
  }
}

export function setTmdbToken(token: string): void {
  localStorage.setItem(LS_TMDB_TOKEN, token.trim());
}

export function clearTmdbToken(): void {
  localStorage.removeItem(LS_TMDB_TOKEN);
}

export function parseTmdbMovieInput(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) {
    return Number.parseInt(trimmed, 10);
  }
  const match = trimmed.match(/themoviedb\.org\/movie\/(\d+)/i);
  if (match) {
    return Number.parseInt(match[1], 10);
  }
  return null;
}

// Simple rate limiter (~25 requests/sec max)
let lastRequestTs = 0;
const LS_TMDB_USE_PROXY = 'reel:tmdb:use_proxy';

function shouldPreferProxy(): boolean {
  try {
    return localStorage.getItem(LS_TMDB_USE_PROXY) === '1';
  } catch {
    return false;
  }
}

function setPreferProxy(value: boolean): void {
  try {
    if (value) localStorage.setItem(LS_TMDB_USE_PROXY, '1');
    else localStorage.removeItem(LS_TMDB_USE_PROXY);
  } catch {
    // ignore
  }
}

async function waitRateLimit(): Promise<void> {
  const minInterval = 40;
  const now = Date.now();
  const wait = Math.max(0, lastRequestTs + minInterval - now);
  lastRequestTs = now + wait;
  if (wait > 0) {
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
}

async function fetchDirectTmdb(
  path: string,
  params: Record<string, string | number>,
  token: string,
  timeoutMs = 1200
): Promise<Response> {
  const url = new URL(`${TMDB_API_BASE}${path}`);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token.includes('.')) {
    headers.Authorization = `Bearer ${token}`;
  } else {
    url.searchParams.set('api_key', token);
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url.toString(), { headers, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchProxyTmdb(
  path: string,
  params: Record<string, string | number>,
  token: string
): Promise<Response> {
  const url = new URL(`/api/tmdb${path}`, window.location.origin);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }
  return fetch(url.toString(), {
    headers: {
      Accept: 'application/json',
      'x-tmdb-token': token,
    },
  });
}

async function tmdbFetch<T>(
  path: string,
  params: Record<string, string | number> = {},
  attempt = 0,
  overrideToken?: string
): Promise<T> {
  const token = (overrideToken ?? getTmdbToken()).trim();
  if (!token) {
    throw new Error('TMDB API Key is not configured. Add it in Admin Settings.');
  }

  await waitRateLimit();

  let res: Response;
  if (shouldPreferProxy()) {
    res = await fetchProxyTmdb(path, params, token);
    // If deployed to a static host with no /api/tmdb route, revert to direct
    if (res.status === 404 && !(res.headers.get('content-type') || '').includes('application/json')) {
      setPreferProxy(false);
      res = await fetchDirectTmdb(path, params, token, 8000);
    }
  } else {
    try {
      res = await fetchDirectTmdb(path, params, token, 1800);
    } catch {
      // Direct browser call timed out or failed (e.g. ISP block on api.themoviedb.org)
      res = await fetchProxyTmdb(path, params, token);
      if (res.status === 404 && !(res.headers.get('content-type') || '').includes('application/json')) {
        setPreferProxy(false);
        res = await fetchDirectTmdb(path, params, token, 8000);
      } else if (res.ok || (res.headers.get('content-type') || '').includes('application/json')) {
        // Persist proxy preference only when the /api/tmdb proxy actually responds
        setPreferProxy(true);
      }
    }
  }

  if ((res.status === 429 || res.status >= 500) && attempt < 4) {
    const retryAfter = Number(res.headers.get('Retry-After') || '0');
    const delay = retryAfter > 0 ? retryAfter * 1000 : Math.min(4000, 350 * Math.pow(2, attempt));
    await new Promise((resolve) => setTimeout(resolve, delay));
    return tmdbFetch<T>(path, params, attempt + 1, overrideToken);
  }

  if (!res.ok) {
    let message = `TMDB error (${res.status})`;
    try {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const body = await res.json();
        if (body?.status_message) message = body.status_message;
      } else if (res.status === 404) {
        message = 'Unable to reach TMDB API from this browser or proxy.';
      }
    } catch {
      // ignore parse error
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export async function testTmdbConnection(candidateToken?: string): Promise<{ mode: 'v3' | 'v4' }> {
  const token = (candidateToken ?? getTmdbToken()).trim();
  if (!token) {
    throw new Error('Please enter your TMDB API key or Read Access Token.');
  }
  await tmdbFetch('/configuration', {}, 0, token);
  return { mode: token.includes('.') ? 'v4' : 'v3' };
}

export interface TmdbMovieSearchItem {
  id: number;
  title: string;
  original_title?: string;
  overview?: string;
  release_date?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average?: number;
  popularity?: number;
}

export interface TmdbPaginatedResponse {
  page: number;
  total_pages: number;
  total_results: number;
  results: TmdbMovieSearchItem[];
}

export type TmdbListKind = 'popular' | 'top_rated' | 'now_playing' | 'upcoming' | 'trending';

export async function searchTmdbMovies(query: string, page = 1): Promise<TmdbPaginatedResponse> {
  return tmdbFetch<TmdbPaginatedResponse>('/search/movie', {
    query,
    page,
    include_adult: 'false',
  });
}

export async function fetchTmdbList(kind: TmdbListKind, page = 1): Promise<TmdbPaginatedResponse> {
  const endpoint = kind === 'trending' ? '/trending/movie/week' : `/movie/${kind}`;
  return tmdbFetch<TmdbPaginatedResponse>(endpoint, { page });
}

export async function getTmdbMovieSummary(movieId: number): Promise<TmdbMovieSearchItem> {
  return tmdbFetch<TmdbMovieSearchItem>(`/movie/${movieId}`);
}

export interface TmdbImageItem {
  file_path: string;
  width: number;
  height: number;
  iso_639_1?: string | null;
  vote_average?: number;
  aspect_ratio?: number;
}

export interface TmdbMovieArtwork {
  id: number;
  backdrops: TmdbImageItem[];
  posters: TmdbImageItem[];
  logos: TmdbImageItem[];
}

export async function fetchTmdbMovieArtwork(movieId: number): Promise<TmdbMovieArtwork> {
  return tmdbFetch<TmdbMovieArtwork>(`/movie/${movieId}/images`, {
    include_image_language: 'en,null',
  });
}

export interface ImportMovieOptions {
  enrichPeople?: boolean;
  importVideos?: boolean;
  importPhotos?: boolean;
  importLogo?: boolean;
  posterPath?: string | null;
  backdropPath?: string | null;
  logoPath?: string | null;
  trailerUrl?: string | null;
}

function pickBestLogo(logos?: TmdbImageItem[]): string | null {
  if (!logos || logos.length === 0) return null;
  const sorted = [...logos].sort((a, b) => {
    const aEn = a.iso_639_1 === 'en' ? 1 : 0;
    const bEn = b.iso_639_1 === 'en' ? 1 : 0;
    if (aEn !== bEn) return bEn - aEn;
    const aPng = a.file_path.toLowerCase().endsWith('.svg') ? 0 : 1;
    const bPng = b.file_path.toLowerCase().endsWith('.svg') ? 0 : 1;
    if (aPng !== bPng) return bPng - aPng;
    const voteDiff = (b.vote_average ?? 0) - (a.vote_average ?? 0);
    if (voteDiff !== 0) return voteDiff;
    return (b.width ?? 0) - (a.width ?? 0);
  });
  return sorted[0]?.file_path || null;
}

interface TmdbMovieFull {
  id: number;
  imdb_id: string | null;
  title: string;
  original_title: string | null;
  tagline: string | null;
  overview: string | null;
  release_date: string | null;
  runtime: number | null;
  status: string | null;
  original_language: string | null;
  budget: number | null;
  revenue: number | null;
  vote_average: number | null;
  vote_count: number | null;
  popularity: number | null;
  poster_path: string | null;
  backdrop_path: string | null;
  production_countries?: Array<{ iso_3166_1: string; name: string }>;
  belongs_to_collection?: {
    id: number;
    name: string;
    poster_path: string | null;
    backdrop_path: string | null;
  } | null;
  genres?: Array<{ id: number; name: string }>;
  credits?: {
    cast?: Array<{
      id: number;
      name: string;
      profile_path: string | null;
      known_for_department?: string;
      popularity?: number;
      character?: string;
      order?: number;
    }>;
    crew?: Array<{
      id: number;
      name: string;
      profile_path: string | null;
      known_for_department?: string;
      popularity?: number;
      job: string;
      department?: string;
    }>;
  };
  videos?: {
    results?: Array<{
      id: string;
      key: string;
      site: string;
      type: string;
      name: string;
      official: boolean;
      published_at?: string;
    }>;
  };
  images?: {
    backdrops?: TmdbImageItem[];
    posters?: TmdbImageItem[];
    logos?: TmdbImageItem[];
  };
  release_dates?: {
    results?: Array<{
      iso_3166_1: string;
      release_dates: Array<{ certification: string; type: number }>;
    }>;
  };
  'watch/providers'?: {
    results?: Record<
      string,
      {
        link?: string;
        flatrate?: Array<{ provider_id: number; provider_name: string; logo_path: string | null }>;
        rent?: Array<{ provider_id: number; provider_name: string; logo_path: string | null }>;
        buy?: Array<{ provider_id: number; provider_name: string; logo_path: string | null }>;
        ads?: Array<{ provider_id: number; provider_name: string; logo_path: string | null }>;
        free?: Array<{ provider_id: number; provider_name: string; logo_path: string | null }>;
      }
    >;
  };
  keywords?: {
    keywords?: Array<{ id: number; name: string }>;
  };
  external_ids?: {
    imdb_id?: string | null;
  };
}

interface TmdbPersonFull {
  id: number;
  name: string;
  profile_path: string | null;
  biography: string | null;
  birthday: string | null;
  deathday: string | null;
  place_of_birth: string | null;
  known_for_department: string | null;
  popularity: number | null;
  imdb_id: string | null;
}

function extractCertification(releaseDates?: TmdbMovieFull['release_dates']): string | null {
  const results = releaseDates?.results || [];
  const preferredCountries = ['US', 'IN', 'GB'];
  for (const cc of preferredCountries) {
    const entry = results.find((r) => r.iso_3166_1 === cc);
    const cert = entry?.release_dates.find((rd) => rd.certification?.trim())?.certification?.trim();
    if (cert) return cert;
  }
  for (const entry of results) {
    const cert = entry.release_dates.find((rd) => rd.certification?.trim())?.certification?.trim();
    if (cert) return cert;
  }
  return null;
}

function throwPgError(step: string, error: { message?: string; details?: string; hint?: string; code?: string } | null): void {
  if (!error) return;
  const parts = [error.message || 'Database error'];
  if (error.details) parts.push(error.details);
  if (error.code) parts.push(`[${error.code}]`);
  throw new Error(`${step}: ${parts.join(' — ')}`);
}

export async function enrichPersonById(personId: number): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');

  const person = await tmdbFetch<TmdbPersonFull>(`/person/${personId}`);
  const { error } = await supabase.from('people').upsert(
    {
      id: person.id,
      name: person.name,
      slug: toSlug(person.name),
      profile_path: person.profile_path,
      biography: person.biography || null,
      birthday: person.birthday || null,
      deathday: person.deathday || null,
      place_of_birth: person.place_of_birth || null,
      known_for_department: person.known_for_department || null,
      popularity: person.popularity ?? null,
      imdb_id: person.imdb_id || null,
    },
    { onConflict: 'id' }
  );
  throwPgError('people', error);
}

export async function importMovieById(
  movieId: number,
  options: ImportMovieOptions = {}
): Promise<{ title: string; peopleCount: number }> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');

  const shouldImportVideos = options.importVideos !== false;
  const shouldImportPhotos = options.importPhotos !== false;
  const shouldImportLogo = options.importLogo !== false;

  const data = await tmdbFetch<TmdbMovieFull>(`/movie/${movieId}`, {
    append_to_response: 'credits,videos,images,release_dates,watch/providers,keywords,external_ids',
    include_image_language: 'en,null',
  });

  const nowIso = new Date().toISOString();

  // Check if movie already exists so we preserve admin flags (is_featured, is_hidden)
  const { data: existingMovie, error: existingErr } = await supabase
    .from('movies')
    .select('is_featured, is_hidden')
    .eq('id', data.id)
    .maybeSingle();
  throwPgError('movies lookup', existingErr);

  // 1. Upsert genres
  const genres = data.genres || [];
  if (genres.length > 0) {
    const { error: genreErr } = await supabase
      .from('genres')
      .upsert(
        genres.map((g) => ({ id: g.id, name: g.name })),
        { onConflict: 'id' }
      );
    throwPgError('genres', genreErr);
  }

  // 2. Upsert movie
  const certification = extractCertification(data.release_dates);
  const selectedPoster =
    options.posterPath !== undefined ? options.posterPath : (data.poster_path || null);
  const selectedBackdrop =
    options.backdropPath !== undefined ? options.backdropPath : (data.backdrop_path || null);
  const selectedLogo = !shouldImportLogo
    ? null
    : options.logoPath !== undefined
      ? options.logoPath
      : pickBestLogo(data.images?.logos);

  const { error: movieErr } = await supabase.from('movies').upsert(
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
      poster_path: selectedPoster,
      backdrop_path: selectedBackdrop,
      logo_path: selectedLogo,
      certification,
      production_countries: data.production_countries || [],
      collection: data.belongs_to_collection || null,
      is_featured: existingMovie?.is_featured ?? false,
      is_hidden: existingMovie?.is_hidden ?? false,
      updated_at: nowIso,
    },
    { onConflict: 'id' }
  );
  throwPgError('movies', movieErr);

  // Movie <-> Genres
  const { error: delMgErr } = await supabase.from('movie_genres').delete().eq('movie_id', data.id);
  throwPgError('movie_genres delete', delMgErr);
  if (genres.length > 0) {
    const { error: mgErr } = await supabase.from('movie_genres').insert(
      genres.map((g) => ({ movie_id: data.id, genre_id: g.id }))
    );
    throwPgError('movie_genres', mgErr);
  }

  // 3. People (top 20 cast + key crew)
  const topCast = (data.credits?.cast || []).slice(0, 20);
  const keyCrew = (data.credits?.crew || []).filter((c) => KEY_CREW_JOBS.has(c.job));

  const peopleMap = new Map<
    number,
    {
      id: number;
      name: string;
      slug: string;
      profile_path: string | null;
      known_for_department: string | null;
      popularity: number | null;
    }
  >();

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
    const { error: pplErr } = await supabase.from('people').upsert(peopleList, { onConflict: 'id' });
    throwPgError('people', pplErr);
  }

  // 4. Movie Cast & Crew (deduplicated on PK)
  const { error: delCastErr } = await supabase.from('movie_cast').delete().eq('movie_id', data.id);
  throwPgError('movie_cast delete', delCastErr);
  const castDedup = new Map<string, { movie_id: number; person_id: number; character: string; cast_order: number }>();
  for (const c of topCast) {
    const charName = (c.character || '').trim();
    const key = `${c.id}::${charName}`;
    if (!castDedup.has(key)) {
      castDedup.set(key, {
        movie_id: data.id,
        person_id: c.id,
        character: charName,
        cast_order: c.order ?? 999,
      });
    }
  }
  if (castDedup.size > 0) {
    const { error: castErr } = await supabase.from('movie_cast').insert(Array.from(castDedup.values()));
    throwPgError('movie_cast', castErr);
  }

  const { error: delCrewErr } = await supabase.from('movie_crew').delete().eq('movie_id', data.id);
  throwPgError('movie_crew delete', delCrewErr);
  const crewDedup = new Map<string, { movie_id: number; person_id: number; job: string; department: string | null }>();
  for (const cr of keyCrew) {
    const key = `${cr.id}::${cr.job}`;
    if (!crewDedup.has(key)) {
      crewDedup.set(key, {
        movie_id: data.id,
        person_id: cr.id,
        job: cr.job,
        department: cr.department || null,
      });
    }
  }
  if (crewDedup.size > 0) {
    const { error: crewErr } = await supabase.from('movie_crew').insert(Array.from(crewDedup.values()));
    throwPgError('movie_crew', crewErr);
  }

  // 5. Videos (optional; preserve any admin-added custom trailer link)
  const { error: delVidErr } = await supabase
    .from('movie_videos')
    .delete()
    .eq('movie_id', data.id)
    .not('id', 'like', 'custom-trailer-%');
  throwPgError('movie_videos delete', delVidErr);
  if (shouldImportVideos) {
    const videos = (data.videos?.results || []).slice(0, 15).map((v) => ({
      id: v.id,
      movie_id: data.id,
      key: v.key,
      site: v.site,
      type: v.type || null,
      name: v.name || null,
      official: Boolean(v.official),
      published_at: v.published_at || null,
    }));
    if (videos.length > 0) {
      const { error: vidErr } = await supabase.from('movie_videos').upsert(videos, { onConflict: 'id' });
      throwPgError('movie_videos', vidErr);
    }
  }

  if (options.trailerUrl !== undefined) {
    const customId = customTrailerRowId(data.id);
    const customYtId = extractYouTubeId(options.trailerUrl);
    if (customYtId) {
      const { error: customVidErr } = await supabase.from('movie_videos').upsert(
        {
          id: customId,
          movie_id: data.id,
          key: customYtId,
          site: 'YouTube',
          type: 'Trailer',
          name: 'Official Trailer',
          official: true,
          published_at: nowIso,
        },
        { onConflict: 'id' }
      );
      throwPgError('movie_videos custom trailer', customVidErr);
    } else if (options.trailerUrl === null || options.trailerUrl === '') {
      const { error: delCustomErr } = await supabase.from('movie_videos').delete().eq('id', customId);
      throwPgError('movie_videos custom trailer delete', delCustomErr);
    }
  }

  // 6. Images (backdrops, posters, logos — optional)
  const { error: delImgErr } = await supabase.from('movie_images').delete().eq('movie_id', data.id);
  throwPgError('movie_images delete', delImgErr);
  if (shouldImportPhotos || shouldImportLogo) {
    const imgDedup = new Map<
      string,
      { movie_id: number; kind: 'backdrop' | 'poster' | 'logo'; file_path: string; width: number | null; height: number | null }
    >();
    if (shouldImportPhotos) {
      for (const b of (data.images?.backdrops || []).slice(0, 12)) {
        imgDedup.set(b.file_path, {
          movie_id: data.id,
          kind: 'backdrop',
          file_path: b.file_path,
          width: Number.isFinite(b.width) ? Math.round(b.width) : null,
          height: Number.isFinite(b.height) ? Math.round(b.height) : null,
        });
      }
      for (const p of (data.images?.posters || []).slice(0, 12)) {
        if (!imgDedup.has(p.file_path)) {
          imgDedup.set(p.file_path, {
            movie_id: data.id,
            kind: 'poster',
            file_path: p.file_path,
            width: Number.isFinite(p.width) ? Math.round(p.width) : null,
            height: Number.isFinite(p.height) ? Math.round(p.height) : null,
          });
        }
      }
    }
    if (shouldImportLogo) {
      for (const l of (data.images?.logos || []).slice(0, 6)) {
        if (!imgDedup.has(l.file_path)) {
          imgDedup.set(l.file_path, {
            movie_id: data.id,
            kind: 'logo',
            file_path: l.file_path,
            width: Number.isFinite(l.width) ? Math.round(l.width) : null,
            height: Number.isFinite(l.height) ? Math.round(l.height) : null,
          });
        }
      }
    }
    if (imgDedup.size > 0) {
      const { error: imgErr } = await supabase.from('movie_images').insert(Array.from(imgDedup.values()));
      throwPgError('movie_images', imgErr);
    }
  }

  // 7. Watch Providers
  await upsertWatchProviders(data.id, data['watch/providers']?.results || {});

  // 8. Keywords
  const kwList = data.keywords?.keywords || [];
  if (kwList.length > 0) {
    const { error: kwErr } = await supabase
      .from('keywords')
      .upsert(
        kwList.map((k) => ({ id: k.id, name: k.name })),
        { onConflict: 'id' }
      );
    throwPgError('keywords', kwErr);
  }
  const { error: delKwErr } = await supabase.from('movie_keywords').delete().eq('movie_id', data.id);
  throwPgError('movie_keywords delete', delKwErr);
  if (kwList.length > 0) {
    const { error: mkwErr } = await supabase.from('movie_keywords').insert(
      kwList.map((k) => ({ movie_id: data.id, keyword_id: k.id }))
    );
    throwPgError('movie_keywords', mkwErr);
  }

  // 9. Optionally enrich people who lack biography (chunked for speed)
  if (options.enrichPeople && peopleList.length > 0) {
    const { data: missingBioPeople } = await supabase
      .from('people')
      .select('id')
      .in(
        'id',
        peopleList.map((p) => p.id)
      )
      .is('biography', null)
      .limit(10);

    const rows = missingBioPeople || [];
    for (let i = 0; i < rows.length; i += 3) {
      const chunk = rows.slice(i, i + 3);
      await Promise.all(
        chunk.map((row) =>
          enrichPersonById(row.id).catch(() => {
            // Non-fatal during bulk movie import
          })
        )
      );
    }
  }

  return { title: data.title, peopleCount: peopleList.length };
}

async function upsertWatchProviders(
  movieId: number,
  results: NonNullable<TmdbMovieFull['watch/providers']>['results']
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');

  const providerRows = new Map<number, { id: number; name: string; logo_path: string | null }>();
  const joinRows: Array<{
    movie_id: number;
    country_code: string;
    provider_id: number;
    type: WatchProviderType;
    link: string | null;
    updated_at: string;
  }> = [];

  const types: WatchProviderType[] = ['flatrate', 'rent', 'buy', 'ads', 'free'];
  const nowIso = new Date().toISOString();

  for (const [countryCode, entry] of Object.entries(results || {})) {
    if (countryCode.length !== 2) continue;
    for (const t of types) {
      const list = entry[t] || [];
      for (const p of list) {
        providerRows.set(p.provider_id, {
          id: p.provider_id,
          name: p.provider_name,
          logo_path: p.logo_path || null,
        });
        joinRows.push({
          movie_id: movieId,
          country_code: countryCode.toUpperCase(),
          provider_id: p.provider_id,
          type: t,
          link: entry.link || null,
          updated_at: nowIso,
        });
      }
    }
  }

  if (providerRows.size > 0) {
    const { error: wpErr } = await supabase
      .from('watch_providers')
      .upsert(Array.from(providerRows.values()), { onConflict: 'id' });
    throwPgError('watch_providers', wpErr);
  }

  const { error: delMwpErr } = await supabase.from('movie_watch_providers').delete().eq('movie_id', movieId);
  throwPgError('movie_watch_providers delete', delMwpErr);
  if (joinRows.length > 0) {
    // Dedup joinRows on PK
    const seen = new Set<string>();
    const uniqueJoin = joinRows.filter((r) => {
      const key = `${r.country_code}:${r.provider_id}:${r.type}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const { error: mwpErr } = await supabase.from('movie_watch_providers').insert(uniqueJoin);
    throwPgError('movie_watch_providers', mwpErr);
  }
}

export async function refreshWatchProvidersOnly(movieId: number): Promise<void> {
  const data = await tmdbFetch<{ results?: NonNullable<TmdbMovieFull['watch/providers']>['results'] }>(
    `/movie/${movieId}/watch/providers`
  );
  await upsertWatchProviders(movieId, data.results || {});
}
