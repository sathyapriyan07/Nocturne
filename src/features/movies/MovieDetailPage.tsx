import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Film } from 'lucide-react';
import { fetchMovieDetail, fetchSimilarMovies } from './api';
import { ActionRow } from './detail/ActionRow';
import { DetailTabs, type DetailTabId } from './detail/DetailTabs';
import { Hero } from './detail/Hero';
import { InfoList } from './detail/InfoList';
import { Overview } from './detail/Overview';
import { TitleBlock } from './detail/TitleBlock';
import { useAmbientColor } from '@/src/hooks/useAmbientColor';
import { extractIdFromSlug } from '@/src/lib/slug';
import { backdropSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { extractYouTubeId } from '@/src/lib/youtube';
import { formatYear } from '@/src/lib/format';
import { useWatchlist } from '@/src/hooks/useWatchlist';
import { MovieDetailSkeleton } from '@/src/components/Skeletons';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Seo } from '@/src/components/ui/Seo';
import type { MovieCrewWithPerson, MovieVideoRow } from '@/src/types/database';

const TrailerModal = lazy(() => import('./detail/TrailerModal'));

function getTabFromHash(hash: string): DetailTabId | null {
  const tab = hash.replace(/^#/, '');
  return tab === 'cast' || tab === 'related' || tab === 'watch' ? tab : null;
}

export function MovieDetailPage() {
  const { id: param } = useParams();
  const movieId = extractIdFromSlug(param);
  const location = useLocation();
  const navigate = useNavigate();
  const tabsRef = useRef<HTMLDivElement>(null);
  const { isInWatchlist, toggleWatchlist, isWatched, toggleWatched } = useWatchlist();
  const [activeTrailer, setActiveTrailer] = useState<MovieVideoRow | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['movie', movieId],
    queryFn: () => fetchMovieDetail(movieId!),
    enabled: movieId !== null,
    staleTime: 1000 * 60 * 5,
  });

  const { data: similarMovies = [] } = useQuery({
    queryKey: ['similar-movies', movieId],
    queryFn: () => fetchSimilarMovies(movieId!, 12),
    enabled: movieId !== null && Boolean(data),
    staleTime: 1000 * 60 * 10,
  });

  const ambientColor = useAmbientColor(data?.movie.id ?? movieId ?? 0, data?.movie.poster_path ?? null);
  const directors = useMemo(
    () => (data?.crew || []).filter((entry) => entry.job === 'Director' && entry.people),
    [data?.crew]
  );
  const writers = useMemo(
    () =>
      (data?.crew || []).filter(
        (entry) =>
          (entry.job === 'Writer' || entry.job === 'Screenplay' || entry.job === 'Story') &&
          entry.people
      ),
    [data?.crew]
  );
  const keyCrew = useMemo(() => {
    const seen = new Set<string>();
    return (data?.crew || []).filter((entry: MovieCrewWithPerson) => {
      if (!entry.people) return false;
      const key = `${entry.person_id}:${entry.job}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [data?.crew]);

  const youtubeVideos = useMemo(
    () =>
      (data?.videos || [])
        .filter((video) => video.site?.toLowerCase() === 'youtube' && Boolean(extractYouTubeId(video.key)))
        .slice(0, 6),
    [data?.videos]
  );
  const trailer = useMemo(
    () =>
      youtubeVideos.find((video) => video.id.startsWith('custom-trailer-')) ||
      youtubeVideos.find((video) => video.type === 'Trailer' && video.official) ||
      youtubeVideos.find((video) => video.type === 'Trailer') ||
      youtubeVideos.find((video) => video.type === 'Teaser') ||
      youtubeVideos[0] ||
      null,
    [youtubeVideos]
  );

  const activeTab = getTabFromHash(location.hash) || 'cast';
  useEffect(() => {
    if (movieId !== null && !getTabFromHash(location.hash)) {
      navigate(
        { pathname: location.pathname, search: location.search, hash: '#cast' },
        { replace: true }
      );
    }
  }, [location.hash, location.pathname, location.search, movieId, navigate]);

  useEffect(() => {
    setActiveTrailer(null);
  }, [movieId]);

  if (movieId === null) {
    return (
      <EmptyState
        icon={<Film className="h-6 w-6" />}
        title="Movie not found"
        description="The requested movie link is invalid."
        action={
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-white"
          >
            Back to Discover
          </Link>
        }
      />
    );
  }

  if (isLoading) return <MovieDetailSkeleton />;

  if (isError || !data) {
    return (
      <EmptyState
        icon={<Film className="h-6 w-6" />}
        title="Movie unavailable"
        description="This title is not in the catalog or is currently hidden."
        action={
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-white"
          >
            Back to Discover
          </Link>
        }
      />
    );
  }

  const { movie, genres, cast, crew, videos, images, providers, collectionMovies } = data;
  const year = formatYear(movie.release_date);
  const backdropUrl = tmdbImageUrl(movie.backdrop_path, 'w1280');
  const posterUrl = tmdbImageUrl(movie.poster_path, 'w500');
  const inWatchlist = isInWatchlist(movie.id);
  const watched = isWatched(movie.id);

  const selectTab = (tab: DetailTabId) => {
    navigate(
      { pathname: location.pathname, search: location.search, hash: `#${tab}` },
      { replace: true }
    );
  };
  const showWhereToWatch = () => {
    selectTab('watch');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.requestAnimationFrame(() => {
      tabsRef.current?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  };
  const openTrailer = (video: MovieVideoRow | null) => {
    if (video) setActiveTrailer(video);
  };

  return (
    <>
      <Seo
        title={`${movie.title}${year ? ` (${year})` : ''}`}
        description={
          movie.overview ||
          movie.tagline ||
          `Explore cast, trailers, and where to watch ${movie.title}.`
        }
        image={backdropUrl || posterUrl}
        preloadImage={backdropUrl}
        preloadImageSrcSet={backdropSrcSet(movie.backdrop_path)}
        type="video.movie"
      />

      <article className="pb-32">
        <Hero
          movie={movie}
          ambientColor={ambientColor}
          hasTrailer={Boolean(trailer)}
          onPlayTrailer={() => openTrailer(trailer)}
        />
        <TitleBlock
          movie={movie}
          genres={genres}
          hasTrailer={Boolean(trailer)}
          onPrimaryAction={() => openTrailer(trailer)}
          onWhereToWatch={showWhereToWatch}
        />
        <ActionRow
          movie={movie}
          hasTrailer={Boolean(trailer)}
          inWatchlist={inWatchlist}
          watched={watched}
          onToggleWatchlist={() => toggleWatchlist(movie.id)}
          onToggleWatched={() => toggleWatched(movie.id)}
          onPlayTrailer={() => openTrailer(trailer)}
          onWhereToWatch={showWhereToWatch}
        />
        <Overview overview={movie.overview} directors={directors} writers={writers} />
        <div ref={tabsRef} className="scroll-mt-24">
          <DetailTabs
            activeTab={activeTab}
            onSelectTab={selectTab}
            cast={cast}
            crew={keyCrew}
            collectionMovies={collectionMovies}
            similarMovies={similarMovies}
            providers={providers}
            videos={youtubeVideos}
            images={images}
            movieTitle={movie.title}
            onPlayTrailer={openTrailer}
          />
        </div>
        <InfoList movie={movie} />
      </article>

      {activeTrailer && (
        <Suspense fallback={null}>
          <TrailerModal
            video={activeTrailer}
            movieTitle={movie.title}
            onClose={() => setActiveTrailer(null)}
          />
        </Suspense>
      )}
    </>
  );
}
