import { getSupabaseClient } from '@/src/lib/supabase';
import type { GenreRow, MovieCardData } from '@/src/types/database';

const MOVIE_SELECT =
  'id, slug, title, release_date, runtime, vote_average, vote_count, popularity, poster_path, backdrop_path, logo_path, certification, tagline, overview, original_language, imported_at';

export type HomeMovie = MovieCardData & {
  imported_at?: string | null;
  vote_count?: number | null;
  genres?: string[];
};

export interface FeaturedMovie extends HomeMovie {
  genres: string[];
}

export interface HomeBootstrap {
  featured: FeaturedMovie[];
  genres: GenreRow[];
  hasMovies: boolean;
}

interface MovieGenreRow {
  movie_id: number;
  genres: { name: string } | null;
}

async function addGenreNames(movies: HomeMovie[]): Promise<HomeMovie[]> {
  if (movies.length === 0) return movies;
  const supabase = getSupabaseClient();
  if (!supabase) return movies.map((movie) => ({ ...movie, genres: [] }));

  const { data, error } = await supabase
    .from('movie_genres')
    .select('movie_id, genres(name)')
    .in('movie_id', movies.map((movie) => movie.id));
  if (error) throw error;

  const namesByMovie = new Map<number, string[]>();
  for (const row of (data || []) as unknown as MovieGenreRow[]) {
    if (!row.genres?.name) continue;
    const names = namesByMovie.get(row.movie_id) || [];
    names.push(row.genres.name);
    namesByMovie.set(row.movie_id, names);
  }
  return movies.map((movie) => ({ ...movie, genres: namesByMovie.get(movie.id) || [] }));
}

async function fetchPopularWithBackdrop(limit: number): Promise<HomeMovie[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('movies')
    .select(MOVIE_SELECT)
    .eq('is_hidden', false)
    .not('backdrop_path', 'is', null)
    .order('popularity', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data || []) as HomeMovie[];
}

export async function fetchHomeBootstrap(): Promise<HomeBootstrap> {
  const supabase = getSupabaseClient();
  if (!supabase) return { featured: [], genres: [], hasMovies: false };

  const [featuredResult, genresResult, catalogResult] = await Promise.all([
    supabase
      .from('movies')
      .select(MOVIE_SELECT)
      .eq('is_featured', true)
      .eq('is_hidden', false)
      .not('backdrop_path', 'is', null)
      .order('popularity', { ascending: false })
      .limit(6),
    supabase
      .from('genres')
      .select('id, name, sort_order, show_on_home')
      .eq('show_on_home', true)
      .order('sort_order', { ascending: true }),
    supabase.from('movies').select('id').eq('is_hidden', false).limit(1),
  ]);
  if (featuredResult.error) throw featuredResult.error;
  if (genresResult.error) throw genresResult.error;
  if (catalogResult.error) throw catalogResult.error;

  let featured = (featuredResult.data || []) as HomeMovie[];
  if (featured.length < 3) {
    const popular = await fetchPopularWithBackdrop(6);
    const featuredIds = new Set(featured.map((movie) => movie.id));
    featured = [
      ...featured,
      ...popular.filter((movie) => !featuredIds.has(movie.id)).slice(0, 6 - featured.length),
    ];
  }

  const featuredWithGenres = await addGenreNames(featured.slice(0, 6));
  return {
    featured: featuredWithGenres as FeaturedMovie[],
    genres: (genresResult.data || []) as GenreRow[],
    hasMovies: (catalogResult.data || []).length > 0,
  };
}

export async function fetchContinueWatchingMovies(ids: number[]): Promise<HomeMovie[]> {
  const supabase = getSupabaseClient();
  if (!supabase || ids.length === 0) return [];
  const { data, error } = await supabase
    .from('movies')
    .select(MOVIE_SELECT)
    .in('id', ids)
    .eq('is_hidden', false)
    .or('backdrop_path.not.is.null,poster_path.not.is.null');
  if (error) throw error;
  return (data || []) as HomeMovie[];
}

export async function fetchInTheaters(): Promise<HomeMovie[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const today = new Date();
  const todayString = today.toISOString().slice(0, 10);
  const cutoff = new Date(today.getTime() - 45 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from('movies')
    .select(MOVIE_SELECT)
    .eq('is_hidden', false)
    .gte('release_date', cutoff)
    .lte('release_date', todayString)
    .not('backdrop_path', 'is', null)
    .order('popularity', { ascending: false })
    .limit(18);
  if (error) throw error;
  return addGenreNames((data || []) as HomeMovie[]);
}

export async function fetchTrendingTopTen(): Promise<HomeMovie[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('movies')
    .select(MOVIE_SELECT)
    .eq('is_hidden', false)
    .not('poster_path', 'is', null)
    .order('popularity', { ascending: false })
    .limit(10);
  if (error) throw error;
  return (data || []) as HomeMovie[];
}

export async function fetchTopRated(): Promise<HomeMovie[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('movies')
    .select(MOVIE_SELECT)
    .eq('is_hidden', false)
    .gte('vote_count', 500)
    .not('poster_path', 'is', null)
    .order('vote_average', { ascending: false })
    .limit(18);
  if (error) throw error;
  return (data || []) as HomeMovie[];
}

export async function fetchRecentlyAdded(): Promise<HomeMovie[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('movies')
    .select(MOVIE_SELECT)
    .eq('is_hidden', false)
    .not('poster_path', 'is', null)
    .order('imported_at', { ascending: false })
    .limit(18);
  if (error) throw error;
  return (data || []) as HomeMovie[];
}

export async function fetchGenreMovies(
  genreId: number,
  shape: 'poster' | 'landscape'
): Promise<HomeMovie[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data: genreRows, error: genreError } = await supabase
    .from('movie_genres')
    .select('movie_id')
    .eq('genre_id', genreId);
  if (genreError) throw genreError;

  const ids = [...new Set((genreRows || []).map((row) => row.movie_id))];
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from('movies')
    .select(MOVIE_SELECT)
    .in('id', ids)
    .eq('is_hidden', false)
    .not(shape === 'poster' ? 'poster_path' : 'backdrop_path', 'is', null)
    .order('popularity', { ascending: false })
    .limit(18);
  if (error) throw error;
  return addGenreNames((data || []) as HomeMovie[]);
}
