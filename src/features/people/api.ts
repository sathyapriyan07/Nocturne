import { getSupabaseClient } from '@/src/lib/supabase';
import type { PersonFilmographyRow, PersonRow, SearchPersonResult } from '@/src/types/database';

export interface PersonDetailBundle {
  person: PersonRow;
  filmography: PersonFilmographyRow[];
}

export interface KnownForMovie {
  id: number;
  slug: string;
  title: string;
  poster_path: string;
  release_date: string | null;
}

export async function fetchPersonDetail(personId: number): Promise<PersonDetailBundle | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const [personRes, filmRes] = await Promise.all([
    supabase
      .from('people')
      .select('*')
      .eq('id', personId)
      .eq('is_hidden', false)
      .maybeSingle(),
    supabase.rpc('person_filmography', { target_person_id: personId }),
  ]);

  if (personRes.error) throw personRes.error;
  if (!personRes.data) return null;

  return {
    person: personRes.data as PersonRow,
    filmography: (filmRes.data || []) as PersonFilmographyRow[],
  };
}

export async function fetchPersonKnownFor(personId: number, limit = 6): Promise<KnownForMovie[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc('person_known_for', {
    target_person_id: personId,
    lim: limit,
  });

  if (!error && Array.isArray(data)) {
    return (data as Array<Partial<KnownForMovie>>).filter(
      (m): m is KnownForMovie => Boolean(m.id && m.title && m.poster_path)
    );
  }

  // Fallback if person_known_for RPC hasn't been created in Supabase yet
  const [castRes, crewRes] = await Promise.all([
    supabase
      .from('movie_cast')
      .select('movies!inner(id, slug, title, poster_path, release_date, vote_count, popularity, is_hidden)')
      .eq('person_id', personId)
      .eq('movies.is_hidden', false)
      .not('movies.poster_path', 'is', null),
    supabase
      .from('movie_crew')
      .select('movies!inner(id, slug, title, poster_path, release_date, vote_count, popularity, is_hidden)')
      .eq('person_id', personId)
      .eq('movies.is_hidden', false)
      .not('movies.poster_path', 'is', null),
  ]);

  if (castRes.error) throw castRes.error;
  if (crewRes.error) throw crewRes.error;

  type JoinedMovie = KnownForMovie & { vote_count: number | null; popularity: number | null };
  const map = new Map<number, JoinedMovie>();

  for (const row of [...(castRes.data || []), ...(crewRes.data || [])]) {
    const m = (row as unknown as { movies: JoinedMovie | null }).movies;
    if (m && m.poster_path && !map.has(m.id)) {
      map.set(m.id, m);
    }
  }

  return Array.from(map.values())
    .sort((a, b) => {
      const vc = (b.vote_count ?? 0) - (a.vote_count ?? 0);
      if (vc !== 0) return vc;
      return (b.popularity ?? 0) - (a.popularity ?? 0);
    })
    .slice(0, limit)
    .map(({ id, slug, title, poster_path, release_date }) => ({
      id,
      slug,
      title,
      poster_path,
      release_date,
    }));
}

export async function searchPeopleRpc(q: string, limit = 24, offset = 0): Promise<SearchPersonResult[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('search_people', {
    q: q || '',
    lim: limit,
    off: offset,
  });
  if (error) throw error;
  return (data || []) as SearchPersonResult[];
}
