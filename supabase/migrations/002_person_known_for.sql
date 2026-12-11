create or replace function public.person_known_for(target_person_id int, lim int default 6)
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

grant execute on function public.person_known_for(int, int) to anon, authenticated;
