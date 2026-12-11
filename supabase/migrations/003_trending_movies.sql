create or replace function public.trending_movies(lim int default 12)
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

grant execute on function public.trending_movies(int) to anon, authenticated;
