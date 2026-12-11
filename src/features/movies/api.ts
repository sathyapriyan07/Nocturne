import { getSupabaseClient } from '@/src/lib/supabase';
import type {
  GenreRow,
  MovieCardData,
  MovieCastWithPerson,
  MovieCrewWithPerson,
  MovieDetailBundle,
  MovieImageRow,
  MovieRow,
  MovieVideoRow,
  MovieWatchProviderWithDetails,
  SearchMovieResult,
} from '@/src/types/database';

const MOVIE_CARD_SELECT =
  'id, slug, title, release_date, runtime, vote_average, popularity, poster_path, backdrop_path, logo_path, certification, tagline, overview, original_language';

export interface HomeCatalogData {
  featured: MovieCardData[];
  trending: MovieCardData[];
  recentlyAdded: MovieCardData[];
  topRated: MovieCardData[];
  nowInTheaters: MovieCardData[];
  genreRails: Array<{ genre: GenreRow; movies: MovieCardData[] }>;
}

export async function fetchHomeCatalog(): Promise<HomeCatalogData> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      featured: [],
      trending: [],
      recentlyAdded: [],
      topRated: [],
      nowInTheaters: [],
      genreRails: [],
    };
  }

  const now = new Date();
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 86400_000).toISOString().slice(0, 10);
  const todayStr = now.toISOString().slice(0, 10);

  const [featuredRes, trendingRes, recentRes, topRatedRes, theatersRes, genresRes] = await Promise.all([
    supabase
      .from('movies')
      .select(MOVIE_CARD_SELECT)
      .eq('is_featured', true)
      .eq('is_hidden', false)
      .order('popularity', { ascending: false })
      .limit(8),
    supabase
      .from('movies')
      .select(MOVIE_CARD_SELECT)
      .eq('is_hidden', false)
      .order('popularity', { ascending: false })
      .limit(18),
    supabase
      .from('movies')
      .select(MOVIE_CARD_SELECT)
      .eq('is_hidden', false)
      .order('imported_at', { ascending: false })
      .limit(18),
    supabase
      .from('movies')
      .select(MOVIE_CARD_SELECT)
      .eq('is_hidden', false)
      .gte('vote_count', 50)
      .order('vote_average', { ascending: false })
      .limit(18),
    supabase
      .from('movies')
      .select(MOVIE_CARD_SELECT)
      .eq('is_hidden', false)
      .gte('release_date', ninetyDaysAgo)
      .lte('release_date', todayStr)
      .order('popularity', { ascending: false })
      .limit(18),
    supabase
      .from('genres')
      .select('id, name, sort_order, show_on_home')
      .eq('show_on_home', true)
      .order('sort_order', { ascending: true })
      .limit(6),
  ]);

  if (trendingRes.error) throw trendingRes.error;

  const featured = (featuredRes.data || []) as MovieCardData[];
  const trending = (trendingRes.data || []) as MovieCardData[];
  const recentlyAdded = (recentRes.data || []) as MovieCardData[];
  const topRated = (topRatedRes.data || []) as MovieCardData[];
  const nowInTheaters = (theatersRes.data || []) as MovieCardData[];
  const homeGenres = (genresRes.data || []) as GenreRow[];

  const genreRails = await Promise.all(
    homeGenres.map(async (genre) => {
      const { data } = await supabase
        .from('movie_genres')
        .select(`movies!inner(${MOVIE_CARD_SELECT}, is_hidden)`)
        .eq('genre_id', genre.id)
        .eq('movies.is_hidden', false)
        .limit(18);

      const movies = ((data || []) as unknown as Array<{ movies: MovieCardData }>)
        .map((row) => row.movies)
        .filter(Boolean)
        .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));

      return { genre, movies };
    })
  );

  return {
    featured: featured.length > 0 ? featured : trending.slice(0, 5),
    trending,
    recentlyAdded,
    topRated,
    nowInTheaters,
    genreRails: genreRails.filter((rail) => rail.movies.length > 0),
  };
}

export async function fetchMovieDetail(movieId: number): Promise<MovieDetailBundle | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data: movie, error } = await supabase
    .from('movies')
    .select('*')
    .eq('id', movieId)
    .eq('is_hidden', false)
    .maybeSingle();

  if (error) throw error;
  if (!movie) return null;

  const typedMovie = movie as MovieRow;

  const [genresRes, castRes, crewRes, videosRes, imagesRes, providersRes, keywordsRes] = await Promise.all([
    supabase
      .from('movie_genres')
      .select('genres(id, name, sort_order, show_on_home)')
      .eq('movie_id', movieId),
    supabase
      .from('movie_cast')
      .select('movie_id, person_id, character, cast_order, people!inner(id, name, slug, profile_path, known_for_department, is_hidden)')
      .eq('movie_id', movieId)
      .eq('people.is_hidden', false)
      .order('cast_order', { ascending: true }),
    supabase
      .from('movie_crew')
      .select('movie_id, person_id, job, department, people!inner(id, name, slug, profile_path, known_for_department, is_hidden)')
      .eq('movie_id', movieId)
      .eq('people.is_hidden', false),
    supabase
      .from('movie_videos')
      .select('*')
      .eq('movie_id', movieId)
      .order('official', { ascending: false })
      .order('published_at', { ascending: false }),
    supabase.from('movie_images').select('*').eq('movie_id', movieId),
    supabase
      .from('movie_watch_providers')
      .select('movie_id, country_code, provider_id, type, link, updated_at, watch_providers(id, name, logo_path)')
      .eq('movie_id', movieId),
    supabase.from('movie_keywords').select('keywords(id, name)').eq('movie_id', movieId),
  ]);

  let collectionMovies: MovieCardData[] = [];
  if (typedMovie.collection?.id) {
    const { data: colRows } = await supabase
      .from('movies')
      .select(MOVIE_CARD_SELECT)
      .eq('is_hidden', false)
      .contains('collection', { id: typedMovie.collection.id })
      .neq('id', movieId)
      .order('release_date', { ascending: true });
    collectionMovies = (colRows || []) as MovieCardData[];
  }

  return {
    movie: typedMovie,
    genres: ((genresRes.data || []) as unknown as Array<{ genres: GenreRow }>).map((g) => g.genres).filter(Boolean),
    cast: (castRes.data || []) as unknown as MovieCastWithPerson[],
    crew: (crewRes.data || []) as unknown as MovieCrewWithPerson[],
    videos: (videosRes.data || []) as MovieVideoRow[],
    images: (imagesRes.data || []) as MovieImageRow[],
    providers: (providersRes.data || []) as unknown as MovieWatchProviderWithDetails[],
    keywords: ((keywordsRes.data || []) as unknown as Array<{ keywords: { id: number; name: string } }>)
      .map((k) => k.keywords)
      .filter(Boolean),
    collectionMovies,
  };
}

export interface TrendingMovie {
  id: number;
  slug: string;
  title: string;
  poster_path: string;
  release_date: string | null;
  vote_average: number | null;
}

export async function fetchTrendingMovies(limit = 12): Promise<TrendingMovie[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc('trending_movies', { lim: limit });
  if (!error && Array.isArray(data)) {
    return (data as Array<Partial<TrendingMovie>>).filter(
      (m): m is TrendingMovie => Boolean(m.id && m.title && m.poster_path)
    );
  }

  // Fallback if trending_movies RPC hasn't been run in Supabase yet
  const { data: fallbackRows, error: fbErr } = await supabase
    .from('movies')
    .select('id, slug, title, poster_path, release_date, vote_average')
    .eq('is_hidden', false)
    .not('poster_path', 'is', null)
    .order('popularity', { ascending: false })
    .order('vote_count', { ascending: false })
    .limit(limit);

  if (fbErr) throw fbErr;
  return (fallbackRows || []).filter(
    (m): m is TrendingMovie => Boolean(m.id && m.title && m.poster_path)
  );
}

export async function fetchSimilarMovies(movieId: number, limit = 12): Promise<MovieCardData[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('similar_movies', {
    target_movie_id: movieId,
    lim: limit,
  });
  if (error) return [];
  return (data || []) as MovieCardData[];
}

export async function fetchMoviesByIds(ids: number[]): Promise<MovieCardData[]> {
  const supabase = getSupabaseClient();
  if (!supabase || ids.length === 0) return [];
  const { data, error } = await supabase
    .from('movies')
    .select(MOVIE_CARD_SELECT)
    .in('id', ids)
    .eq('is_hidden', false);
  if (error) throw error;
  return (data || []) as MovieCardData[];
}

export async function fetchMovieGenresMap(ids: number[]): Promise<Record<number, number[]>> {
  const supabase = getSupabaseClient();
  if (!supabase || ids.length === 0) return {};
  const { data, error } = await supabase
    .from('movie_genres')
    .select('movie_id, genre_id')
    .in('movie_id', ids);
  if (error) return {};
  const map: Record<number, number[]> = {};
  for (const row of data || []) {
    if (!map[row.movie_id]) map[row.movie_id] = [];
    map[row.movie_id].push(row.genre_id);
  }
  return map;
}

export async function fetchAllGenres(): Promise<GenreRow[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('genres')
    .select('id, name, sort_order, show_on_home')
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });
  if (error) throw error;
  return (data || []) as GenreRow[];
}

export interface SearchMoviesParams {
  q?: string;
  genreIds?: number[];
  yearFrom?: number | null;
  yearTo?: number | null;
  minRating?: number | null;
  minRuntime?: number | null;
  maxRuntime?: number | null;
  lang?: string | null;
  sort?: 'popularity' | 'rating' | 'release_date' | 'title';
  limit?: number;
  offset?: number;
}

export async function searchMoviesRpc(params: SearchMoviesParams): Promise<SearchMovieResult[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('search_movies', {
    q: params.q || '',
    genre_ids: params.genreIds && params.genreIds.length > 0 ? params.genreIds : null,
    year_from: params.yearFrom ?? null,
    year_to: params.yearTo ?? null,
    min_rating: params.minRating ?? null,
    min_runtime: params.minRuntime ?? null,
    max_runtime: params.maxRuntime ?? null,
    lang: params.lang || null,
    sort: params.sort || 'popularity',
    lim: params.limit ?? 24,
    off: params.offset ?? 0,
  });
  if (error) throw error;
  return (data || []) as SearchMovieResult[];
}
