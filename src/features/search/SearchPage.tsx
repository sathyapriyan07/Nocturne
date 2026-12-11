import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal, User, X } from 'lucide-react';
import { fetchAllGenres, searchMoviesRpc } from '@/src/features/movies/api';
import { searchPeopleRpc } from '@/src/features/people/api';
import { isSupabaseConfigured } from '@/src/lib/supabase';
import { useDebounce } from '@/src/hooks/useDebounce';
import { profileSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { personPath } from '@/src/lib/slug';
import { MovieCard } from '@/src/components/MovieCard';
import { FilterPanelContent, MobileFilterSheet, type SearchFiltersState } from '@/src/components/FilterSheet';
import { GridSkeleton } from '@/src/components/Skeletons';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Seo } from '@/src/components/ui/Seo';

const PAGE_SIZE = 24;

function parseFiltersFromParams(params: URLSearchParams): SearchFiltersState {
  const genresParam = params.get('genres') || '';
  const genreIds = genresParam
    .split(',')
    .map((s) => Number.parseInt(s, 10))
    .filter((n) => Number.isFinite(n) && n > 0);

  const sortParam = params.get('sort');
  const sort: SearchFiltersState['sort'] =
    sortParam === 'rating' || sortParam === 'release_date' || sortParam === 'title' ? sortParam : 'popularity';

  return {
    genreIds,
    yearFrom: params.get('yFrom') || '',
    yearTo: params.get('yTo') || '',
    minRating: params.get('rating') || '',
    maxRuntime: params.get('runtime') || '',
    lang: params.get('lang') || '',
    sort,
  };
}

export function SearchPage() {
  const supabaseReady = isSupabaseConfigured();
  const [searchParams, setSearchParams] = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);

  const [queryText, setQueryText] = useState(searchParams.get('q') || '');
  const [tab, setTab] = useState<'movies' | 'people'>(
    searchParams.get('tab') === 'people' ? 'people' : 'movies'
  );
  const [filters, setFilters] = useState<SearchFiltersState>(() => parseFiltersFromParams(searchParams));
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const debouncedQuery = useDebounce(queryText, 300);

  // Autofocus on desktop only
  useEffect(() => {
    if (window.innerWidth >= 1024) {
      inputRef.current?.focus();
    }
  }, []);

  // Sync URL query params
  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedQuery.trim()) next.set('q', debouncedQuery.trim());
    if (tab === 'people') next.set('tab', 'people');
    if (filters.genreIds.length > 0) next.set('genres', filters.genreIds.join(','));
    if (filters.yearFrom) next.set('yFrom', filters.yearFrom);
    if (filters.yearTo) next.set('yTo', filters.yearTo);
    if (filters.minRating) next.set('rating', filters.minRating);
    if (filters.maxRuntime) next.set('runtime', filters.maxRuntime);
    if (filters.lang) next.set('lang', filters.lang);
    if (filters.sort !== 'popularity') next.set('sort', filters.sort);
    setSearchParams(next, { replace: true });
  }, [debouncedQuery, tab, filters, setSearchParams]);

  const { data: genres = [] } = useQuery({
    queryKey: ['genres'],
    queryFn: fetchAllGenres,
    enabled: supabaseReady,
    staleTime: 1000 * 60 * 15,
  });

  const activeFilterCount = useMemo(() => {
    let count = filters.genreIds.length;
    if (filters.yearFrom) count++;
    if (filters.yearTo) count++;
    if (filters.minRating) count++;
    if (filters.maxRuntime) count++;
    if (filters.lang) count++;
    if (filters.sort !== 'popularity') count++;
    return count;
  }, [filters]);

  const moviesQuery = useInfiniteQuery({
    queryKey: ['search-movies', debouncedQuery, filters],
    enabled: supabaseReady && tab === 'movies',
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      searchMoviesRpc({
        q: debouncedQuery,
        genreIds: filters.genreIds,
        yearFrom: filters.yearFrom ? Number.parseInt(filters.yearFrom, 10) : null,
        yearTo: filters.yearTo ? Number.parseInt(filters.yearTo, 10) : null,
        minRating: filters.minRating ? Number.parseFloat(filters.minRating) : null,
        maxRuntime: filters.maxRuntime ? Number.parseInt(filters.maxRuntime, 10) : null,
        lang: filters.lang || null,
        sort: filters.sort,
        limit: PAGE_SIZE,
        offset: pageParam,
      }),
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.length < PAGE_SIZE) return undefined;
      return allPages.length * PAGE_SIZE;
    },
    staleTime: 1000 * 60 * 2,
  });

  const peopleQuery = useInfiniteQuery({
    queryKey: ['search-people', debouncedQuery],
    enabled: supabaseReady && tab === 'people',
    initialPageParam: 0,
    queryFn: ({ pageParam }) => searchPeopleRpc(debouncedQuery, PAGE_SIZE, pageParam),
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.length < PAGE_SIZE) return undefined;
      return allPages.length * PAGE_SIZE;
    },
    staleTime: 1000 * 60 * 2,
  });

  const movies = useMemo(() => moviesQuery.data?.pages.flat() || [], [moviesQuery.data]);
  const people = useMemo(() => peopleQuery.data?.pages.flat() || [], [peopleQuery.data]);

  const totalMovieCount = movies[0]?.total_count ?? 0;
  const totalPeopleCount = people[0]?.total_count ?? 0;

  const resetFilters = () =>
    setFilters({
      genreIds: [],
      yearFrom: '',
      yearTo: '',
      minRating: '',
      maxRuntime: '',
      lang: '',
      sort: 'popularity',
    });

  return (
    <>
      <Seo
        title={debouncedQuery ? `Search: ${debouncedQuery}` : 'Search Movies & People'}
        description="Search films and cast & crew with full-text search and filters on Reel."
      />

      <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Search
          </h1>
          <div className="inline-flex rounded-xl bg-[var(--bg-elevated)] p-1 self-start">
            <button
              type="button"
              onClick={() => setTab('movies')}
              className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'movies'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Movies
            </button>
            <button
              type="button"
              onClick={() => setTab('people')}
              className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'people'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              People
            </button>
          </div>
        </div>

        {/* Search Bar + Mobile Filter Trigger */}
        <div className="mt-5 flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--text-tertiary)]" />
            <input
              ref={inputRef}
              type="search"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder={tab === 'movies' ? 'Search titles, original titles, or plots…' : 'Search actors, directors, writers…'}
              aria-label="Search catalog"
              className="min-h-[50px] w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-12 pr-11 text-base text-[var(--text-primary)] shadow-[var(--shadow-card)] placeholder:text-[var(--text-tertiary)]"
            />
            {queryText && (
              <button
                type="button"
                onClick={() => setQueryText('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex min-h-[40px] min-w-[40px] -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {tab === 'movies' && (
            <button
              type="button"
              onClick={() => setMobileSheetOpen(true)}
              className="inline-flex min-h-[50px] items-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] shadow-[var(--shadow-card)] lg:hidden whitespace-nowrap"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>
          )}
        </div>

        {!supabaseReady ? (
          <div className="mt-10">
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title="Catalog not connected"
              description="Connect your Supabase project in Admin Settings to enable full-text search across movies and people."
              action={
                <Link
                  to="/admin/settings"
                  className="inline-flex min-h-[44px] items-center rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-white"
                >
                  Open Settings
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-8 flex gap-8">
            {/* Desktop Filter Sidebar */}
            {tab === 'movies' && (
              <aside className="hidden w-64 shrink-0 lg:block">
                <div className="sticky top-20 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
                  <h2 className="mb-4 font-display text-base font-semibold text-[var(--text-primary)]">
                    Filters
                  </h2>
                  <FilterPanelContent
                    genres={genres}
                    filters={filters}
                    onChange={setFilters}
                    onReset={resetFilters}
                  />
                </div>
              </aside>
            )}

            {/* Results Column */}
            <div className="min-w-0 flex-1">
              {tab === 'movies' ? (
                moviesQuery.isLoading ? (
                  <GridSkeleton count={10} />
                ) : movies.length === 0 ? (
                  <EmptyState
                    icon={<Search className="h-6 w-6" />}
                    title="No matching movies"
                    description={
                      debouncedQuery || activeFilterCount > 0
                        ? 'Try adjusting your search keywords or clearing active filters.'
                        : 'Import movies in the Admin area to populate search results.'
                    }
                    action={
                      activeFilterCount > 0 ? (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="min-h-[44px] rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white"
                        >
                          Clear filters
                        </button>
                      ) : undefined
                    }
                  />
                ) : (
                  <>
                    <p className="mb-4 text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                      Showing {movies.length} of {Number(totalMovieCount).toLocaleString()} films
                    </p>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                      {movies.map((m) => (
                        <MovieCard key={m.id} movie={m} />
                      ))}
                    </div>
                    {moviesQuery.hasNextPage && (
                      <div className="mt-8 flex justify-center">
                        <button
                          type="button"
                          onClick={() => moviesQuery.fetchNextPage()}
                          disabled={moviesQuery.isFetchingNextPage}
                          className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-8 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-50"
                        >
                          {moviesQuery.isFetchingNextPage ? 'Loading…' : 'Load more'}
                        </button>
                      </div>
                    )}
                  </>
                )
              ) : peopleQuery.isLoading ? (
                <GridSkeleton count={10} />
              ) : people.length === 0 ? (
                <EmptyState
                  icon={<User className="h-6 w-6" />}
                  title="No matching people"
                  description="Try searching another actor, director, or crew member name."
                />
              ) : (
                <>
                  <p className="mb-4 text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                    Showing {people.length} of {Number(totalPeopleCount).toLocaleString()} people
                  </p>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {people.map((person) => {
                      const imgUrl = tmdbImageUrl(person.profile_path, 'w185');
                      return (
                        <Link
                          key={person.id}
                          to={personPath(person.id, person.slug || person.name)}
                          className="group block"
                        >
                          <div className="aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[var(--bg-elevated)] shadow-[var(--shadow-card)]">
                            {imgUrl ? (
                              <img
                                src={imgUrl}
                                srcSet={profileSrcSet(person.profile_path)}
                                sizes="185px"
                                alt={person.name}
                                loading="lazy"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[var(--text-tertiary)]">
                                <User className="h-10 w-10" />
                              </div>
                            )}
                          </div>
                          <p className="mt-2 line-clamp-1 text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                            {person.name}
                          </p>
                          {person.known_for_department && (
                            <p className="text-xs text-[var(--text-secondary)]">{person.known_for_department}</p>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                  {peopleQuery.hasNextPage && (
                    <div className="mt-8 flex justify-center">
                      <button
                        type="button"
                        onClick={() => peopleQuery.fetchNextPage()}
                        disabled={peopleQuery.isFetchingNextPage}
                        className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-8 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-50"
                      >
                        {peopleQuery.isFetchingNextPage ? 'Loading…' : 'Load more'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <MobileFilterSheet
        open={mobileSheetOpen}
        onClose={() => setMobileSheetOpen(false)}
        genres={genres}
        filters={filters}
        onChange={setFilters}
        onReset={resetFilters}
      />
    </>
  );
}
