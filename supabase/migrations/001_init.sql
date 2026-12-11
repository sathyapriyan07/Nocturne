-- Reel Movie Catalog Schema, RLS Policies & Search RPCs
create extension if not exists pg_trgm;

-- Admins allowlist (user_id references Supabase Auth)
create table if not exists admins (
  user_id uuid primary key references auth.users on delete cascade
);

-- Genres (TMDB genre IDs)
create table if not exists genres (
  id int primary key,
  name text not null,
  sort_order int default 0,
  show_on_home boolean default false
);

-- Movies
create table if not exists movies (
  id int primary key,            -- TMDB id
  imdb_id text,
  slug text not null,
  title text not null,
  original_title text,
  tagline text,
  overview text,
  release_date date,
  runtime int,
  status text,
  original_language text,
  budget bigint,
  revenue bigint,
  vote_average numeric(3,1),
  vote_count int,
  popularity numeric,
  poster_path text,
  backdrop_path text,
  logo_path text,
  certification text,
  production_countries jsonb default '[]'::jsonb,
  collection jsonb,
  is_featured boolean default false,
  is_hidden boolean default false,
  imported_at timestamptz default now(),
  updated_at timestamptz default now(),
  fts tsvector generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(original_title, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(overview, '')), 'C')
  ) stored
);

create index if not exists movies_fts_idx on movies using gin(fts);
create index if not exists movies_title_trgm on movies using gin(title gin_trgm_ops);
create index if not exists movies_release_idx on movies(release_date desc);
create index if not exists movies_popularity_idx on movies(popularity desc);
create index if not exists movies_featured_idx on movies(is_featured) where is_featured = true;

-- Movie <-> Genre join
create table if not exists movie_genres (
  movie_id int references movies on delete cascade,
  genre_id int references genres on delete cascade,
  primary key(movie_id, genre_id)
);
create index if not exists movie_genres_genre_idx on movie_genres(genre_id);

-- People (cast & crew)
create table if not exists people (
  id int primary key,
  name text not null,
  slug text not null,
  profile_path text,
  biography text,
  birthday date,
  deathday date,
  place_of_birth text,
  known_for_department text,
  popularity numeric,
  imdb_id text,
  is_hidden boolean default false,
  fts tsvector generated always as (to_tsvector('simple', coalesce(name, ''))) stored
);

create index if not exists people_fts_idx on people using gin(fts);
create index if not exists people_name_trgm on people using gin(name gin_trgm_ops);

-- Movie Cast
create table if not exists movie_cast (
  movie_id int references movies on delete cascade,
  person_id int references people on delete cascade,
  "character" text not null default '',
  cast_order int,
  primary key(movie_id, person_id, "character")
);
create index if not exists movie_cast_person_idx on movie_cast(person_id);

-- Movie Crew
create table if not exists movie_crew (
  movie_id int references movies on delete cascade,
  person_id int references people on delete cascade,
  job text not null,
  department text,
  primary key(movie_id, person_id, job)
);
create index if not exists movie_crew_person_idx on movie_crew(person_id);

-- Movie Videos
create table if not exists movie_videos (
  id text primary key,
  movie_id int references movies on delete cascade,
  key text not null,
  site text not null,
  type text,
  name text,
  official boolean default false,
  published_at timestamptz
);
create index if not exists movie_videos_movie_idx on movie_videos(movie_id);

-- Movie Images
create table if not exists movie_images (
  id bigserial primary key,
  movie_id int references movies on delete cascade,
  kind text check (kind in ('backdrop', 'poster', 'logo')),
  file_path text not null,
  width int,
  height int,
  unique(movie_id, file_path)
);
create index if not exists movie_images_movie_idx on movie_images(movie_id);

-- Watch Providers (JustWatch / TMDB)
create table if not exists watch_providers (
  id int primary key,
  name text not null,
  logo_path text
);

create table if not exists movie_watch_providers (
  movie_id int references movies on delete cascade,
  country_code char(2) not null,
  provider_id int references watch_providers on delete cascade,
  type text check (type in ('flatrate', 'rent', 'buy', 'ads', 'free')),
  link text,
  updated_at timestamptz default now(),
  primary key(movie_id, country_code, provider_id, type)
);
create index if not exists movie_watch_providers_country_idx on movie_watch_providers(movie_id, country_code);

-- Keywords
create table if not exists keywords (
  id int primary key,
  name text not null
);

create table if not exists movie_keywords (
  movie_id int references movies on delete cascade,
  keyword_id int references keywords on delete cascade,
  primary key(movie_id, keyword_id)
);
create index if not exists movie_keywords_kw_idx on movie_keywords(keyword_id);

-- Admin check helper
create or replace function is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists(select 1 from admins where user_id = auth.uid());
$$;

-- Enable Row Level Security on every table
alter table admins enable row level security;
alter table genres enable row level security;
alter table movies enable row level security;
alter table movie_genres enable row level security;
alter table people enable row level security;
alter table movie_cast enable row level security;
alter table movie_crew enable row level security;
alter table movie_videos enable row level security;
alter table movie_images enable row level security;
alter table watch_providers enable row level security;
alter table movie_watch_providers enable row level security;
alter table keywords enable row level security;
alter table movie_keywords enable row level security;

-- Admins: only read own row; no client writes
drop policy if exists "admins read own" on admins;
create policy "admins read own" on admins
  for select to authenticated
  using (user_id = auth.uid());

-- Movies & People: public read only non-hidden; admin full access
drop policy if exists "public read movies" on movies;
create policy "public read movies" on movies
  for select using (not is_hidden);

drop policy if exists "admin write movies" on movies;
create policy "admin write movies" on movies
  for all to authenticated
  using (is_admin())
  with check (is_admin());

drop policy if exists "public read people" on people;
create policy "public read people" on people
  for select using (not is_hidden);

drop policy if exists "admin write people" on people;
create policy "admin write people" on people
  for all to authenticated
  using (is_admin())
  with check (is_admin());

-- Supporting tables: public read all, admin write
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'genres',
    'movie_genres',
    'movie_cast',
    'movie_crew',
    'movie_videos',
    'movie_images',
    'watch_providers',
    'movie_watch_providers',
    'keywords',
    'movie_keywords'
  ] loop
    execute format('drop policy if exists "public read" on %I;', tbl);
    execute format('create policy "public read" on %I for select using (true);', tbl);
    execute format('drop policy if exists "admin write" on %I;', tbl);
    execute format('create policy "admin write" on %I for all to authenticated using (is_admin()) with check (is_admin());', tbl);
  end loop;
end $$;

-- RPC: Full-text + pg_trgm search_movies
create or replace function search_movies(
  q text default '',
  genre_ids int[] default null,
  year_from int default null,
  year_to int default null,
  min_rating numeric default null,
  min_runtime int default null,
  max_runtime int default null,
  lang text default null,
  sort text default 'popularity',
  lim int default 24,
  off int default 0
)
returns table (
  id int,
  slug text,
  title text,
  original_title text,
  tagline text,
  overview text,
  release_date date,
  runtime int,
  original_language text,
  vote_average numeric,
  vote_count int,
  popularity numeric,
  poster_path text,
  backdrop_path text,
  certification text,
  total_count bigint
)
language plpgsql
stable
security invoker
set search_path = public
as $$
declare
  cleaned_q text := trim(coalesce(q, ''));
  tsq tsquery := null;
begin
  if cleaned_q <> '' then
    tsq := websearch_to_tsquery('simple', cleaned_q);
  end if;

  return query
  with matched as (
    select
      m.id,
      m.slug,
      m.title,
      m.original_title,
      m.tagline,
      m.overview,
      m.release_date,
      m.runtime,
      m.original_language,
      m.vote_average,
      m.vote_count,
      m.popularity,
      m.poster_path,
      m.backdrop_path,
      m.certification,
      case
        when cleaned_q = '' then 0::real
        else greatest(
          coalesce(ts_rank(m.fts, tsq), 0::real),
          coalesce(similarity(m.title, cleaned_q), 0::real)
        )
      end as relevance
    from movies m
    where not m.is_hidden
      and (
        cleaned_q = ''
        or (tsq is not null and m.fts @@ tsq)
        or similarity(m.title, cleaned_q) > 0.16
        or m.title ilike ('%' || cleaned_q || '%')
      )
      and (
        genre_ids is null
        or cardinality(genre_ids) = 0
        or exists (
          select 1 from movie_genres mg
          where mg.movie_id = m.id and mg.genre_id = any(genre_ids)
        )
      )
      and (year_from is null or extract(year from m.release_date) >= year_from)
      and (year_to is null or extract(year from m.release_date) <= year_to)
      and (min_rating is null or coalesce(m.vote_average, 0) >= min_rating)
      and (min_runtime is null or coalesce(m.runtime, 0) >= min_runtime)
      and (max_runtime is null or (m.runtime is not null and m.runtime <= max_runtime))
      and (lang is null or trim(lang) = '' or m.original_language = trim(lang))
  )
  select
    matched.id,
    matched.slug,
    matched.title,
    matched.original_title,
    matched.tagline,
    matched.overview,
    matched.release_date,
    matched.runtime,
    matched.original_language,
    matched.vote_average,
    matched.vote_count,
    matched.popularity,
    matched.poster_path,
    matched.backdrop_path,
    matched.certification,
    count(*) over() as total_count
  from matched
  order by
    case when cleaned_q <> '' and sort = 'popularity' then matched.relevance end desc nulls last,
    case when sort = 'rating' then matched.vote_average end desc nulls last,
    case when sort = 'release_date' then matched.release_date end desc nulls last,
    case when sort = 'title' then matched.title end asc nulls last,
    matched.popularity desc nulls last
  limit greatest(1, least(lim, 60))
  offset greatest(0, off);
end;
$$;

-- RPC: search_people
create or replace function search_people(
  q text default '',
  lim int default 24,
  off int default 0
)
returns table (
  id int,
  name text,
  slug text,
  profile_path text,
  known_for_department text,
  popularity numeric,
  total_count bigint
)
language plpgsql
stable
security invoker
set search_path = public
as $$
declare
  cleaned_q text := trim(coalesce(q, ''));
  tsq tsquery := null;
begin
  if cleaned_q <> '' then
    tsq := websearch_to_tsquery('simple', cleaned_q);
  end if;

  return query
  with matched as (
    select
      p.id,
      p.name,
      p.slug,
      p.profile_path,
      p.known_for_department,
      p.popularity,
      case
        when cleaned_q = '' then 0::real
        else greatest(
          coalesce(ts_rank(p.fts, tsq), 0::real),
          coalesce(similarity(p.name, cleaned_q), 0::real)
        )
      end as relevance
    from people p
    where not p.is_hidden
      and (
        cleaned_q = ''
        or (tsq is not null and p.fts @@ tsq)
        or similarity(p.name, cleaned_q) > 0.16
        or p.name ilike ('%' || cleaned_q || '%')
      )
  )
  select
    matched.id,
    matched.name,
    matched.slug,
    matched.profile_path,
    matched.known_for_department,
    matched.popularity,
    count(*) over() as total_count
  from matched
  order by
    case when cleaned_q <> '' then matched.relevance end desc nulls last,
    matched.popularity desc nulls last
  limit greatest(1, least(lim, 60))
  offset greatest(0, off);
end;
$$;

-- RPC: similar_movies
create or replace function similar_movies(
  target_movie_id int,
  lim int default 12
)
returns table (
  id int,
  slug text,
  title text,
  release_date date,
  runtime int,
  vote_average numeric,
  popularity numeric,
  poster_path text,
  backdrop_path text,
  certification text
)
language sql
stable
security invoker
set search_path = public
as $$
  with target_genres as (
    select genre_id from movie_genres where movie_id = target_movie_id
  ),
  target_keywords as (
    select keyword_id from movie_keywords where movie_id = target_movie_id
  ),
  scored as (
    select
      m.id,
      m.slug,
      m.title,
      m.release_date,
      m.runtime,
      m.vote_average,
      m.popularity,
      m.poster_path,
      m.backdrop_path,
      m.certification,
      (
        coalesce((select count(*) * 3 from movie_genres mg where mg.movie_id = m.id and mg.genre_id in (select genre_id from target_genres)), 0) +
        coalesce((select count(*) * 2 from movie_keywords mk where mk.movie_id = m.id and mk.keyword_id in (select keyword_id from target_keywords)), 0)
      ) as score
    from movies m
    where m.id <> target_movie_id
      and not m.is_hidden
  )
  select
    id, slug, title, release_date, runtime, vote_average, popularity, poster_path, backdrop_path, certification
  from scored
  where score > 0
  order by score desc, popularity desc nulls last
  limit greatest(1, least(lim, 30));
$$;

-- RPC: person_filmography
create or replace function person_filmography(target_person_id int)
returns table (
  movie_id int,
  slug text,
  title text,
  release_date date,
  runtime int,
  poster_path text,
  vote_average numeric,
  popularity numeric,
  role_type text,
  "character" text,
  job text,
  department text,
  cast_order int
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    m.id as movie_id,
    m.slug,
    m.title,
    m.release_date,
    m.runtime,
    m.poster_path,
    m.vote_average,
    m.popularity,
    'cast'::text as role_type,
    mc."character",
    null::text as job,
    'Acting'::text as department,
    mc.cast_order
  from movie_cast mc
  join movies m on m.id = mc.movie_id
  where mc.person_id = target_person_id
    and not m.is_hidden

  union all

  select
    m.id as movie_id,
    m.slug,
    m.title,
    m.release_date,
    m.runtime,
    m.poster_path,
    m.vote_average,
    m.popularity,
    'crew'::text as role_type,
    null::text as "character",
    mcr.job,
    mcr.department,
    null::int as cast_order
  from movie_crew mcr
  join movies m on m.id = mcr.movie_id
  where mcr.person_id = target_person_id
    and not m.is_hidden

  order by release_date desc nulls last, popularity desc nulls last;
$$;

-- RPC: person_known_for
create or replace function person_known_for(target_person_id int, lim int default 6)
returns table (
  id int,
  slug text,
  title text,
  poster_path text,
  release_date date
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    m.id,
    m.slug,
    m.title,
    m.poster_path,
    m.release_date
  from movies m
  where not m.is_hidden
    and m.poster_path is not null
    and (
      exists (select 1 from movie_cast mc where mc.movie_id = m.id and mc.person_id = target_person_id)
      or exists (select 1 from movie_crew mcr where mcr.movie_id = m.id and mcr.person_id = target_person_id)
    )
  order by m.vote_count desc nulls last, m.popularity desc nulls last
  limit greatest(1, least(lim, 24));
$$;

-- RPC: trending_movies
create or replace function trending_movies(lim int default 12)
returns table (
  id int,
  slug text,
  title text,
  poster_path text,
  release_date date,
  vote_average numeric
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    m.id,
    m.slug,
    m.title,
    m.poster_path,
    m.release_date,
    m.vote_average
  from movies m
  where not m.is_hidden
    and m.poster_path is not null
  order by m.popularity desc nulls last, m.vote_count desc nulls last
  limit greatest(1, least(lim, 30));
$$;

-- Explicit schema, table, sequence, and RPC grants (enforced by RLS policies above)
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon;
revoke all on table public.admins from anon;
grant select on public.admins to authenticated;
grant select, insert, update, delete on
  public.genres,
  public.movies,
  public.movie_genres,
  public.people,
  public.movie_cast,
  public.movie_crew,
  public.movie_videos,
  public.movie_images,
  public.watch_providers,
  public.movie_watch_providers,
  public.keywords,
  public.movie_keywords
to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.search_movies(text, int[], int, int, numeric, int, int, text, text, int, int) to anon, authenticated;
grant execute on function public.search_people(text, int, int) to anon, authenticated;
grant execute on function public.similar_movies(int, int) to anon, authenticated;
grant execute on function public.person_filmography(int) to anon, authenticated;
grant execute on function public.person_known_for(int, int) to anon, authenticated;
grant execute on function public.trending_movies(int) to anon, authenticated;

