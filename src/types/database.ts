export interface ProductionCountry {
  iso_3166_1: string;
  name: string;
}

export interface ProductionCompany {
  id: number;
  name: string;
  origin_country?: string;
}

export interface MovieCollection {
  id: number;
  name: string;
  poster_path: string | null;
  backdrop_path: string | null;
}

export interface GenreRow {
  id: number;
  name: string;
  sort_order: number;
  show_on_home: boolean;
}

export interface MovieRow {
  id: number;
  imdb_id: string | null;
  slug: string;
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
  imdb_rating: number | null;
  rotten_tomatoes_rating: number | null;
  letterboxd_rating: number | null;
  popularity: number | null;
  poster_path: string | null;
  backdrop_path: string | null;
  logo_path: string | null;
  certification: string | null;
  production_countries: ProductionCountry[] | null;
  production_companies: ProductionCompany[] | null;
  collection: MovieCollection | null;
  is_featured: boolean;
  is_hidden: boolean;
  imported_at: string;
  updated_at: string;
}

export type MovieCardData = Pick<
  MovieRow,
  | 'id'
  | 'slug'
  | 'title'
  | 'release_date'
  | 'runtime'
  | 'vote_average'
  | 'popularity'
  | 'poster_path'
  | 'backdrop_path'
  | 'certification'
> & {
  logo_path?: string | null;
  tagline?: string | null;
  overview?: string | null;
  original_language?: string | null;
};

export interface PersonRow {
  id: number;
  name: string;
  slug: string;
  profile_path: string | null;
  biography: string | null;
  birthday: string | null;
  deathday: string | null;
  place_of_birth: string | null;
  known_for_department: string | null;
  popularity: number | null;
  imdb_id: string | null;
  is_hidden: boolean;
}

export interface MovieCastWithPerson {
  movie_id: number;
  person_id: number;
  character: string;
  cast_order: number | null;
  people: Pick<PersonRow, 'id' | 'name' | 'slug' | 'profile_path' | 'known_for_department'> | null;
}

export interface MovieCrewWithPerson {
  movie_id: number;
  person_id: number;
  job: string;
  department: string | null;
  people: Pick<PersonRow, 'id' | 'name' | 'slug' | 'profile_path' | 'known_for_department'> | null;
}

export interface MovieVideoRow {
  id: string;
  movie_id: number;
  key: string;
  site: string;
  type: string | null;
  name: string | null;
  official: boolean;
  published_at: string | null;
}

export interface MovieImageRow {
  id: number;
  movie_id: number;
  kind: 'backdrop' | 'poster' | 'logo';
  file_path: string;
  width: number | null;
  height: number | null;
}

export interface WatchProviderRow {
  id: number;
  name: string;
  logo_path: string | null;
}

export type WatchProviderType = 'flatrate' | 'rent' | 'buy' | 'ads' | 'free';

export interface MovieWatchProviderWithDetails {
  movie_id: number;
  country_code: string;
  provider_id: number;
  type: WatchProviderType;
  link: string | null;
  updated_at: string;
  watch_providers: WatchProviderRow | null;
}

export interface KeywordRow {
  id: number;
  name: string;
}

export interface SearchMovieResult extends MovieCardData {
  original_title: string | null;
  tagline: string | null;
  overview: string | null;
  original_language: string | null;
  vote_count: number | null;
  total_count: number;
}

export interface SearchPersonResult {
  id: number;
  name: string;
  slug: string;
  profile_path: string | null;
  known_for_department: string | null;
  popularity: number | null;
  total_count: number;
}

export interface PersonFilmographyRow {
  movie_id: number;
  slug: string;
  title: string;
  release_date: string | null;
  runtime: number | null;
  poster_path: string | null;
  vote_average: number | null;
  popularity: number | null;
  role_type: 'cast' | 'crew';
  character: string | null;
  job: string | null;
  department: string | null;
  cast_order: number | null;
}

export interface MovieDetailBundle {
  movie: MovieRow;
  genres: GenreRow[];
  cast: MovieCastWithPerson[];
  crew: MovieCrewWithPerson[];
  videos: MovieVideoRow[];
  images: MovieImageRow[];
  providers: MovieWatchProviderWithDetails[];
  keywords: KeywordRow[];
  collectionMovies: MovieCardData[];
}
