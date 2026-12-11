import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchHomeCatalog, fetchMoviesByIds } from './api';
import { isSupabaseConfigured } from '@/src/lib/supabase';
import { useWatchlist } from '@/src/hooks/useWatchlist';
import { EmptyCatalogHero, Hero } from '@/src/components/Hero';
import { AccordionSection } from '@/src/components/AccordionSection';
import { HeroSkeleton, RailSkeleton } from '@/src/components/Skeletons';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Seo } from '@/src/components/ui/Seo';
import { AlertCircle } from 'lucide-react';

export function HomePage() {
  const supabaseReady = isSupabaseConfigured();
  const { watchlist } = useWatchlist();
  const watchlistIds = useMemo(() => watchlist.map((w) => w.movieId), [watchlist]);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['home-catalog'],
    queryFn: fetchHomeCatalog,
    enabled: supabaseReady,
    staleTime: 1000 * 60 * 5,
  });

  const { data: watchlistMovies = [] } = useQuery({
    queryKey: ['watchlist-rail', watchlistIds],
    queryFn: () => fetchMoviesByIds(watchlistIds),
    enabled: supabaseReady && watchlistIds.length > 0,
    staleTime: 1000 * 60 * 2,
  });

  const orderedWatchlistMovies = useMemo(() => {
    if (watchlistMovies.length === 0) return [];
    const map = new Map(watchlistMovies.map((m) => [m.id, m]));
    return watchlistIds.map((id) => map.get(id)).filter((m): m is NonNullable<typeof m> => Boolean(m));
  }, [watchlistIds, watchlistMovies]);

  const hasAnyMovies = Boolean(
    data &&
      (data.featured.length > 0 ||
        data.trending.length > 0 ||
        data.recentlyAdded.length > 0 ||
        data.topRated.length > 0)
  );

  return (
    <>
      <Seo
        title="Reel – Curated Movie Discovery & Catalog"
        description="Explore curated cinema, cast filmographies, trailers, and local streaming availability on Reel."
      />

      <div className="pb-12">
        {!supabaseReady ? (
          <EmptyCatalogHero supabaseReady={false} />
        ) : isLoading ? (
          <>
            <HeroSkeleton />
            <RailSkeleton />
            <RailSkeleton />
          </>
        ) : isError ? (
          <EmptyState
            icon={<AlertCircle className="h-6 w-6" />}
            title="Unable to load catalog"
            description={error instanceof Error ? error.message : 'Please check your Supabase configuration.'}
            action={
              <button
                type="button"
                onClick={() => refetch()}
                className="min-h-[44px] rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
              >
                Try again
              </button>
            }
          />
        ) : !hasAnyMovies ? (
          <EmptyCatalogHero supabaseReady={true} />
        ) : (
          <>
            <Hero movies={data!.featured} />

            {orderedWatchlistMovies.length > 0 && (
              <AccordionSection
                title="Continue from your watchlist"
                movies={orderedWatchlistMovies}
                seeAllTo="/watchlist"
              />
            )}

            <AccordionSection
              title="Now in Theaters"
              movies={data!.nowInTheaters}
              seeAllTo="/search?sort=release_date"
            />

            <AccordionSection title="Trending" movies={data!.trending} seeAllTo="/search?sort=popularity" />

            <AccordionSection title="Top Rated" movies={data!.topRated} seeAllTo="/search?sort=rating" />

            <AccordionSection title="Recently Added" movies={data!.recentlyAdded} seeAllTo="/search" />

            {data!.genreRails.map(({ genre, movies }) => (
              <AccordionSection
                key={genre.id}
                title={genre.name}
                movies={movies}
                seeAllTo={`/search?genres=${genre.id}`}
              />
            ))}
          </>
        )}
      </div>
    </>
  );
}
