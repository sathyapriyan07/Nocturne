import { useCallback, useMemo } from 'react';
import { AlertCircle } from 'lucide-react';
import { FeaturedHero } from './FeaturedHero';
import { HomeLoadingState } from './HomeLoadingState';
import { LandscapeCard } from './LandscapeCard';
import { PosterCard } from './PosterCard';
import { SetupHero } from './SetupHero';
import { Shelf } from './Shelf';
import { Top10Shelf } from './Top10Shelf';
import { UpNextCard } from './UpNextCard';
import {
  fetchContinueWatchingMovies,
  fetchGenreMovies,
  fetchInTheaters,
  fetchRecentlyAdded,
  fetchTopRated,
  type HomeMovie,
} from './api';
import { useHomeData } from './useHomeData';
import { isSupabaseConfigured } from '@/src/lib/supabase';
import { backdropSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Seo } from '@/src/components/ui/Seo';

export function HomePage() {
  const supabaseReady = isSupabaseConfigured();
  const { bootstrap, continueEntries } = useHomeData(supabaseReady);
  const featured = bootstrap.data?.featured || [];
  const genres = bootstrap.data?.genres || [];
  const firstFeatured = featured[0];
  const featuredBackdrop = tmdbImageUrl(firstFeatured?.backdrop_path, 'w1280');
  const featuredImageSet = backdropSrcSet(firstFeatured?.backdrop_path);
  const continueIds = useMemo(
    () => continueEntries.map((entry) => entry.movieId),
    [continueEntries]
  );
  const continueQueryKey = useMemo(
    () => ['home-up-next', continueEntries.map((entry) => [entry.movieId, entry.addedAt])],
    [continueEntries]
  );
  const fetchContinue = useCallback(async () => {
    const movies = await fetchContinueWatchingMovies(continueIds);
    const moviesById = new Map(movies.map((movie) => [movie.id, movie]));
    return continueEntries
      .map((entry) => moviesById.get(entry.movieId))
      .filter((movie): movie is HomeMovie => Boolean(movie));
  }, [continueEntries, continueIds]);

  if (!supabaseReady) {
    return (
      <>
        <Seo title="Reel – Discover curated cinema" />
        <SetupHero supabaseReady={false} />
      </>
    );
  }

  if (bootstrap.isPending) {
    return (
      <>
        <Seo title="Reel – Discover curated cinema" />
        <HomeLoadingState />
      </>
    );
  }

  if (bootstrap.isError) {
    return (
      <>
        <Seo title="Reel – Discover curated cinema" />
        <EmptyState
          icon={<AlertCircle className="h-6 w-6" />}
          title="Unable to load catalog"
          description={bootstrap.error instanceof Error ? bootstrap.error.message : 'Please check your Supabase configuration.'}
          action={
            <button
              type="button"
              onClick={() => void bootstrap.refetch()}
              className="min-h-[44px] rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              Try again
            </button>
          }
        />
      </>
    );
  }

  if (!bootstrap.data?.hasMovies) {
    return (
      <>
        <Seo title="Reel – Discover curated cinema" />
        <SetupHero supabaseReady />
      </>
    );
  }

  const description =
    firstFeatured?.overview ||
    firstFeatured?.tagline ||
    'Explore curated cinema, cast filmographies, trailers, and local streaming availability on Reel.';

  return (
    <>
      <Seo
        title={firstFeatured ? `${firstFeatured.title} – Discover on Reel` : 'Reel – Discover curated cinema'}
        description={description}
        image={featuredBackdrop}
        preloadImage={featuredBackdrop}
        preloadImageSrcSet={featuredImageSet}
      />

      <div className="pb-28">
        <FeaturedHero movies={featured} />

        {continueEntries.length > 0 && (
          <Shelf<HomeMovie>
            title="Continue from your watchlist"
            href="/watchlist"
            queryKey={continueQueryKey}
            queryFn={fetchContinue}
            cardWidth={340}
            shape="landscape"
            overlap
            renderItem={(movie) => <UpNextCard movie={movie} />}
          />
        )}

        <Shelf<HomeMovie>
          title="Now in Theaters"
          href="/search?sort=release_date"
          queryKey={['home-in-theaters']}
          queryFn={fetchInTheaters}
          cardWidth={380}
          shape="landscape"
          overlap={continueEntries.length === 0}
          renderItem={(movie) => <LandscapeCard movie={movie} />}
        />

        <Top10Shelf />

        <Shelf<HomeMovie>
          title="Top Rated"
          href="/search?sort=rating"
          queryKey={['home-top-rated']}
          queryFn={fetchTopRated}
          cardWidth={168}
          shape="poster"
          renderItem={(movie) => <PosterCard movie={movie} showRating />}
        />

        <Shelf<HomeMovie>
          title="Recently Added"
          href="/search"
          queryKey={['home-recently-added']}
          queryFn={fetchRecentlyAdded}
          cardWidth={168}
          shape="poster"
          renderItem={(movie) => <PosterCard movie={movie} showNewBadge />}
        />

        {genres.map((genre, index) => {
          const shape = index % 2 === 0 ? 'poster' : 'landscape';
          return (
            <Shelf<HomeMovie>
              key={genre.id}
              title={genre.name}
              href={`/search?genres=${genre.id}`}
              queryKey={['home-genre', genre.id, shape]}
              queryFn={() => fetchGenreMovies(genre.id, shape)}
              cardWidth={shape === 'poster' ? 168 : 380}
              shape={shape}
              renderItem={(movie) =>
                shape === 'poster' ? <PosterCard movie={movie} /> : <LandscapeCard movie={movie} />
              }
            />
          );
        })}
      </div>
    </>
  );
}
