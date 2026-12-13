import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bookmark, Check, Eye, Film, Play, Share2, User, X } from 'lucide-react';
import { fetchMovieDetail, fetchSimilarMovies } from './api';
import { extractIdFromSlug, personPath } from '@/src/lib/slug';
import { backdropSrcSet, posterSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { formatRuntime, formatYear } from '@/src/lib/format';
import { extractYouTubeId, toYouTubeEmbedUrl } from '@/src/lib/youtube';
import { useWatchlist } from '@/src/hooks/useWatchlist';
import { WatchProviders } from '@/src/components/WatchProviders';
import { CastRail } from '@/src/components/CastRail';
import { PosterRail } from '@/src/components/PosterRail';
import { MovieDetailSkeleton } from '@/src/components/Skeletons';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Seo } from '@/src/components/ui/Seo';
import type { MovieVideoRow } from '@/src/types/database';

const movieDetailTabs = [
  { id: 'cast', label: 'Cast & Crew' },
  { id: 'similar', label: 'More Like This' },
  { id: 'watch', label: 'Where to Watch' },
] as const;

type MovieDetailTab = (typeof movieDetailTabs)[number]['id'];

export function MovieDetailPage() {
  const { id: param } = useParams();
  const movieId = extractIdFromSlug(param);
  const { isInWatchlist, toggleWatchlist, isWatched, toggleWatched } = useWatchlist();

  const [heroVideo, setHeroVideo] = useState<MovieVideoRow | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [failedLogoPath, setFailedLogoPath] = useState<string | null>(null);
  const [activeDetailTab, setActiveDetailTab] = useState<MovieDetailTab>('cast');
  const [overviewExpanded, setOverviewExpanded] = useState(false);
  const [crewExpanded, setCrewExpanded] = useState(false);

  useEffect(() => {
    setHeroVideo(null);
    setLightboxImage(null);
    setFailedLogoPath(null);
    setActiveDetailTab('cast');
    setOverviewExpanded(false);
    setCrewExpanded(false);
  }, [movieId]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['movie', movieId],
    queryFn: () => fetchMovieDetail(movieId!),
    enabled: movieId !== null,
    staleTime: 1000 * 60 * 5,
  });

  const { data: similar = [] } = useQuery({
    queryKey: ['similar-movies', movieId],
    queryFn: () => fetchSimilarMovies(movieId!, 12),
    enabled: movieId !== null && Boolean(data),
    staleTime: 1000 * 60 * 10,
  });

  const trailer = useMemo(() => {
    if (!data?.videos) return null;
    const yt = data.videos.filter(
      (v) => v.site?.toLowerCase() === 'youtube' && Boolean(extractYouTubeId(v.key))
    );
    return (
      yt.find((v) => v.id.startsWith('custom-trailer-')) ||
      yt.find((v) => v.type === 'Trailer' && v.official) ||
      yt.find((v) => v.type === 'Trailer') ||
      yt.find((v) => v.type === 'Teaser') ||
      yt[0] ||
      null
    );
  }, [data?.videos]);

  const directors = useMemo(
    () => (data?.crew || []).filter((c) => c.job === 'Director' && c.people),
    [data?.crew]
  );

  const writers = useMemo(
    () =>
      (data?.crew || []).filter(
        (c) => (c.job === 'Writer' || c.job === 'Screenplay' || c.job === 'Story') && c.people
      ),
    [data?.crew]
  );

  const keyCrew = useMemo(() => {
    const seen = new Set<string>();
    return (data?.crew || []).filter((c) => {
      if (!c.people) return false;
      const key = `${c.person_id}:${c.job}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [data?.crew]);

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

  const { movie, genres, cast, videos, images, providers, collectionMovies } = data;
  const backdropUrl = tmdbImageUrl(movie.backdrop_path, 'w1280');
  const posterUrl = tmdbImageUrl(movie.poster_path, 'w500');
  const logoUrl =
    movie.logo_path && failedLogoPath !== movie.logo_path
      ? tmdbImageUrl(movie.logo_path, 'w500')
      : null;
  const inWatchlist = isInWatchlist(movie.id);
  const watched = isWatched(movie.id);

  const year = formatYear(movie.release_date);
  const runtime = formatRuntime(movie.runtime);
  const rating = movie.vote_average && movie.vote_average > 0 ? movie.vote_average.toFixed(1) : null;

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: movie.title,
          text: movie.tagline || `Check out ${movie.title} on Reel`,
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        setShareToast('Link copied to clipboard');
        setTimeout(() => setShareToast(null), 2500);
      }
    } catch {
      // User cancelled share sheet
    }
  };

  const backdropPhotos = images.filter((img) => img.kind === 'backdrop').slice(0, 8);
  const youtubeVideos = videos
    .filter((v) => v.site?.toLowerCase() === 'youtube' && Boolean(extractYouTubeId(v.key)))
    .slice(0, 6);
  const heroEmbedUrl = heroVideo ? toYouTubeEmbedUrl(heroVideo.key, { autoplay: true }) : null;

  const playInHero = (video: MovieVideoRow) => {
    setHeroVideo(video);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <Seo
        title={`${movie.title}${year ? ` (${year})` : ''}`}
        description={movie.overview || movie.tagline || `Explore cast, trailers, and where to watch ${movie.title}.`}
        image={backdropUrl || posterUrl}
        type="video.movie"
      />

      <article className="pb-16">
        {/* Full-bleed hero backdrop or inline YouTube trailer */}
          <div className="relative h-[36vh] min-h-[180px] max-h-[420px] w-full overflow-hidden bg-[var(--bg-canvas)]">
            {heroEmbedUrl ? (
              <>
                <iframe
                  title={heroVideo?.name || `${movie.title} trailer`}
                  src={heroEmbedUrl}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
                <button
                  type="button"
                  onClick={() => setHeroVideo(null)}
                  aria-label="Close trailer player"
                  title="Close trailer"
                  className="absolute right-3 top-3 z-20 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-black/70 text-white backdrop-blur-md transition-colors hover:bg-black/90 sm:right-4 sm:top-4"
                >
                  <X className="h-5 w-5" />
                </button>
              </>
            ) : (
              <>
                {backdropUrl ? (
                  <img
                    src={backdropUrl}
                    srcSet={backdropSrcSet(movie.backdrop_path)}
                    sizes="(max-width: 1200px) 100vw, 1200px"
                    alt={`${movie.title} backdrop`}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center"
                  />
                ) : (
                  <div className="h-full w-full bg-[var(--bg-canvas)]" />
                )}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.2)_0%,transparent_30%,var(--bg-canvas)_100%)]"
                />

                {trailer && (
                  <button
                    type="button"
                    onClick={() => setHeroVideo(trailer)}
                    aria-label={`Play trailer for ${movie.title}`}
                    className="absolute left-1/2 top-1/2 z-20 inline-flex min-h-[44px] -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 rounded-xl border border-white/25 bg-black/65 px-5 py-2.5 text-sm font-semibold text-white shadow-xl backdrop-blur-md transition-transform duration-150 hover:scale-[1.03] hover:bg-black/85 active:scale-[0.98] whitespace-nowrap"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Play Trailer</span>
                  </button>
                )}
              </>
            )}
          </div>

        {/* Main Header (Left) & Compact Poster (Right) */}
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-col">
          <div className="relative z-10 order-1 mt-3 flex flex-row items-start justify-between gap-3 sm:mt-6 sm:gap-8">
            <div className="min-w-0 flex-1">
              {logoUrl ? (
                <>
                  <h1 className="sr-only">{movie.title}</h1>
                  <img
                    src={logoUrl}
                    alt={`${movie.title} logo`}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setFailedLogoPath(movie.logo_path)}
                    className="mt-1 max-h-14 w-auto max-w-full object-contain object-left drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)] dark:drop-shadow-none sm:max-h-20 sm:max-w-[320px]"
                  />
                </>
              ) : (
                <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] [text-wrap:balance] sm:text-5xl">
                  {movie.title}
                </h1>
              )}

              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-[var(--text-secondary)] tabular-nums sm:text-xs">
                {year && <span>{year}</span>}
                {runtime && (
                  <>
                    {year && <span aria-hidden="true">·</span>}
                    <span>{runtime}</span>
                  </>
                )}
                {movie.certification && (
                  <>
                    {(year || runtime) && <span aria-hidden="true">·</span>}
                    <span>{movie.certification}</span>
                  </>
                )}
                {rating && (
                  <>
                    {(year || runtime || movie.certification) && <span aria-hidden="true">·</span>}
                    <span className="font-semibold text-[var(--text-primary)]">
                      ★ {rating}
                    </span>
                  </>
                )}
              </div>

              {(movie.imdb_rating != null ||
                movie.rotten_tomatoes_rating != null ||
                movie.letterboxd_rating != null) && (
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-[var(--text-secondary)] sm:text-[11px]">
                  {movie.imdb_rating != null && (
                    <span className="inline-flex items-center gap-0.5">
                      <img src="/assets/imdb-logo.png" alt="IMDb" className="h-3 w-6 object-cover" />
                      <span>{movie.imdb_rating.toFixed(1)}</span>
                    </span>
                  )}
                  {movie.rotten_tomatoes_rating != null && (
                    <span className="inline-flex items-center gap-0.5">
                      <img
                        src="/assets/rotten-tomatoes-logo.png"
                        alt="Rotten Tomatoes"
                        className="h-3 w-3 object-contain"
                      />
                      <span>{movie.rotten_tomatoes_rating}%</span>
                    </span>
                  )}
                  {movie.letterboxd_rating != null && (
                    <span className="inline-flex items-center gap-0.5">
                      <img src="/assets/letterboxd-logo.png" alt="Letterboxd" className="h-3 w-3 object-contain" />
                      <span>{movie.letterboxd_rating.toFixed(1)}/5</span>
                    </span>
                  )}
                </div>
              )}

              {genres.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-x-2 text-xs text-[var(--text-secondary)] sm:text-sm">
                  {genres.map((g) => (
                    <Link
                      key={g.id}
                      to={`/search?genres=${g.id}`}
                      className="whitespace-nowrap transition-colors hover:text-[var(--text-primary)]"
                    >
                      {g.name}
                    </Link>
                  ))}
                </div>
              )}

              {movie.tagline && (
                <p className="mt-2 hidden text-sm italic text-[var(--text-secondary)] sm:block sm:text-base">
                  {movie.tagline}
                </p>
              )}
            </div>

            <div className="aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] shadow-[var(--shadow-card)] sm:w-32 md:w-36">
              {posterUrl ? (
                <img
                  src={posterUrl}
                  srcSet={posterSrcSet(movie.poster_path)}
                  sizes="(max-width: 640px) 96px, 144px"
                  alt={`${movie.title} poster`}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-zinc-900 p-3 text-center text-xs text-white/70">
                  {movie.title}
                </div>
              )}
            </div>
          </div>

          {/* Action Bar */}
          <div className="order-3 mt-5 w-full sm:mt-7">
            <div className="flex w-full flex-nowrap items-stretch gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => toggleWatchlist(movie.id)}
              className={`inline-flex min-h-8 min-w-0 flex-1 basis-0 items-center justify-center gap-1 rounded-md px-1 py-1.5 text-center text-[10px] font-semibold leading-tight transition-colors whitespace-normal sm:min-h-[44px] sm:gap-2 sm:rounded-xl sm:px-2 sm:py-2.5 sm:text-xs ${
                inWatchlist
                  ? 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]'
                  : 'bg-[var(--text-primary)] text-[var(--bg-canvas)] hover:opacity-90'
              }`}
            >
              {inWatchlist ? (
                <Check className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
              ) : (
                <Bookmark className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
              )}
              <span>{inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWatched(movie.id)}
              className={`inline-flex min-h-8 min-w-0 flex-1 basis-0 items-center justify-center gap-1 rounded-md border px-1 py-1.5 text-center text-[10px] font-medium leading-tight transition-colors whitespace-normal sm:min-h-[44px] sm:gap-2 sm:rounded-xl sm:px-2 sm:py-2.5 sm:text-xs ${
                watched
                  ? 'border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <Eye className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
              <span>{watched ? 'Watched' : 'Mark Watched'}</span>
            </button>

            {trailer && (
              <button
                type="button"
                onClick={() => (heroEmbedUrl ? setHeroVideo(null) : playInHero(trailer))}
                className={`inline-flex min-h-8 min-w-0 flex-1 basis-0 items-center justify-center gap-1 rounded-md border px-1 py-1.5 text-center text-[10px] font-medium leading-tight transition-colors whitespace-normal sm:min-h-[44px] sm:gap-2 sm:rounded-xl sm:px-2 sm:py-2.5 sm:text-xs ${
                  heroEmbedUrl
                    ? 'border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <Play className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
                <span>{heroEmbedUrl ? 'Close Trailer' : 'Watch Trailer'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex min-h-8 min-w-0 flex-1 basis-0 items-center justify-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1 py-1.5 text-center text-[10px] font-medium leading-tight text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] whitespace-normal sm:min-h-[44px] sm:gap-2 sm:rounded-xl sm:px-2 sm:py-2.5 sm:text-xs"
            >
              <Share2 className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
              <span>Share</span>
            </button>
            </div>
            {shareToast && (
              <span className="mt-2 block text-xs font-medium text-[var(--accent)]" role="status">
                {shareToast}
              </span>
            )}
          </div>

          {/* Overview & Key Facts */}
          <div className="order-2 mt-2 sm:mt-5">
            <div>
              <h2 className="font-display text-base font-semibold tracking-tight text-[var(--text-primary)] sm:text-xl">
                Overview
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-base">
                {!overviewExpanded && movie.overview && movie.overview.length > 220
                  ? `${movie.overview.slice(0, 220).trimEnd()}… `
                  : movie.overview || 'No synopsis available for this title.'}
                {movie.overview && movie.overview.length > 220 && (
                  <button
                    type="button"
                    aria-expanded={overviewExpanded}
                    onClick={() => setOverviewExpanded((expanded) => !expanded)}
                    className="ml-1 whitespace-nowrap font-semibold text-[var(--accent)] hover:underline"
                  >
                    {overviewExpanded ? 'Show less' : 'View more'}
                  </button>
                )}
              </p>

              {(directors.length > 0 || writers.length > 0) && (
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {directors.length > 0 && (
                    <div>
                      <span className="text-[10px] font-bold text-[var(--text-tertiary)] sm:text-[11px]">Director</span>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                        {directors.map((d) => (
                          <Link
                            key={d.person_id}
                            to={personPath(d.person_id, d.people?.slug || d.people?.name)}
                            className="text-xs font-normal text-[var(--text-primary)] hover:text-[var(--accent)] sm:text-[13px]"
                          >
                            {d.people?.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                  {writers.length > 0 && (
                    <div>
                      <span className="text-[10px] font-bold text-[var(--text-tertiary)] sm:text-[11px]">Writers</span>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                        {writers.slice(0, 4).map((w) => (
                          <Link
                            key={`${w.person_id}-${w.job}`}
                            to={personPath(w.person_id, w.people?.slug || w.people?.name)}
                            className="text-xs font-normal text-[var(--text-primary)] hover:text-[var(--accent)] sm:text-[13px]"
                          >
                            {w.people?.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

          </div>
          </div>

          <div className="mt-5">
            <div
              role="tablist"
              aria-label="Movie details"
              className="grid grid-cols-3 border-b border-[var(--border-hairline)]"
              onKeyDown={(event) => {
                const currentIndex = movieDetailTabs.findIndex((tab) => tab.id === activeDetailTab);
                let nextIndex = currentIndex;
                if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % movieDetailTabs.length;
                else if (event.key === 'ArrowLeft') {
                  nextIndex = (currentIndex - 1 + movieDetailTabs.length) % movieDetailTabs.length;
                } else if (event.key === 'Home') nextIndex = 0;
                else if (event.key === 'End') nextIndex = movieDetailTabs.length - 1;
                else return;

                event.preventDefault();
                const nextTab = movieDetailTabs[nextIndex];
                setActiveDetailTab(nextTab.id);
                document.getElementById(`movie-details-tab-${nextTab.id}`)?.focus();
              }}
            >
              {movieDetailTabs.map((tab) => (
                <button
                  key={tab.id}
                  id={`movie-details-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={activeDetailTab === tab.id}
                  aria-controls={`movie-details-panel-${tab.id}`}
                  tabIndex={activeDetailTab === tab.id ? 0 : -1}
                  onClick={() => setActiveDetailTab(tab.id)}
                  className={`flex min-h-10 w-full min-w-0 items-center justify-center whitespace-nowrap border-b-2 px-1 text-[11px] font-semibold transition-colors sm:text-sm ${
                    activeDetailTab === tab.id
                      ? 'border-[var(--accent)] text-[var(--text-primary)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div
              id="movie-details-panel-cast"
              role="tabpanel"
              aria-labelledby="movie-details-tab-cast"
              hidden={activeDetailTab !== 'cast'}
              className="pt-3"
            >
                <div className="mt-3">
            <CastRail cast={cast} />
          </div>

          {/* Key Crew */}
          {keyCrew.length > 0 && (
            <section className="py-6 border-t border-[var(--border-hairline)]">
              <h2 className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                Key Crew
              </h2>
              <ul className="mt-3 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
                {(crewExpanded ? keyCrew : keyCrew.slice(0, 12)).map((c) => {
                  const person = c.people;
                  if (!person) return null;
                  const imageUrl = tmdbImageUrl(person.profile_path, 'w185');
                  return (
                    <li key={`${c.person_id}-${c.job}`}>
                      <Link
                        to={personPath(c.person_id, person.slug || person.name)}
                        className="group flex items-center gap-2 py-2"
                      >
                        <div className="h-8 w-8 shrink-0 overflow-hidden bg-[var(--bg-elevated)]">
                          {imageUrl ? (
                            <img
                              src={imageUrl}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[var(--text-tertiary)]">
                              <User className="h-4 w-4" aria-hidden="true" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                            {person.name}
                          </p>
                          <p className="truncate text-[11px] text-[var(--text-secondary)]">{c.job}</p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {keyCrew.length > 12 && (
                <button
                  type="button"
                  onClick={() => setCrewExpanded((expanded) => !expanded)}
                  aria-expanded={crewExpanded}
                  className="mt-2 min-h-7 text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  {crewExpanded ? 'Show less' : 'View more'}
                </button>
              )}
            </section>
          )}

          {/* Videos */}
          {youtubeVideos.length > 0 && (
            <section className="py-6 border-t border-[var(--border-hairline)]">
              <h2 className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                Videos &amp; Trailers
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {youtubeVideos.map((vid) => (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => playInHero(vid)}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-left shadow-[var(--shadow-card)]"
                  >
                    <div className="relative aspect-video w-full bg-zinc-900">
                      <img
                        src={`https://i.ytimg.com/vi/${encodeURIComponent(vid.key)}/hqdefault.jpg`}
                        alt={vid.name || 'Trailer thumbnail'}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-zinc-950 shadow-lg">
                          <Play className="h-5 w-5 fill-current pl-0.5" />
                        </div>
                      </div>
                    </div>
                    <div className="p-3.5">
                      <p className="line-clamp-1 text-sm font-semibold text-[var(--text-primary)]">
                        {vid.name || vid.type}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{vid.type || 'Video'}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Photos Gallery */}
          {backdropPhotos.length > 0 && (
            <section className="py-6 border-t border-[var(--border-hairline)]">
              <h2 className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                Photos
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {backdropPhotos.map((img) => {
                  const thumb = tmdbImageUrl(img.file_path, 'w780');
                  const full = tmdbImageUrl(img.file_path, 'original');
                  if (!thumb || !full) return null;
                  return (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setLightboxImage(full)}
                      className="aspect-video overflow-hidden rounded-2xl bg-[var(--bg-elevated)]"
                    >
                      <img
                        src={thumb}
                        alt={`${movie.title} still`}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-200 hover:scale-[1.03]"
                      />
                    </button>
                  );
                })}
              </div>
            </section>
          )}

                {cast.length === 0 &&
                  keyCrew.length === 0 &&
                  youtubeVideos.length === 0 &&
                  backdropPhotos.length === 0 && (
                    <p className="py-4 text-sm text-[var(--text-secondary)]">
                      Cast and crew information is not available.
                    </p>
                  )}
            </div>

            <div
              id="movie-details-panel-similar"
              role="tabpanel"
              aria-labelledby="movie-details-tab-similar"
              hidden={activeDetailTab !== 'similar'}
              className="pt-2"
            >
                {movie.collection && collectionMovies.length > 0 && (
                  <div className="-mx-4 sm:-mx-6">
                    <PosterRail title={`Part of ${movie.collection.name}`} movies={collectionMovies} />
                  </div>
                )}
                {similar.length > 0 && (
                  <div className="-mx-4 sm:-mx-6">
                    <PosterRail title="More Like This" movies={similar} />
                  </div>
                )}
                {collectionMovies.length === 0 && similar.length === 0 && (
                  <p className="py-4 text-sm text-[var(--text-secondary)]">No related movies available.</p>
                )}
            </div>

            <div
              id="movie-details-panel-watch"
              role="tabpanel"
              aria-labelledby="movie-details-tab-watch"
              hidden={activeDetailTab !== 'watch'}
              className="pt-2"
            >
                <WatchProviders providers={providers} />
            </div>
          </div>
        </div>

        {/* Image Lightbox */}
        {lightboxImage && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            onClick={() => setLightboxImage(null)}
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label="Close image"
              className="absolute right-4 top-4 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={lightboxImage}
              alt={`${movie.title} gallery view`}
              referrerPolicy="no-referrer"
              className="max-h-[88dvh] max-w-full rounded-2xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}
      </article>
    </>
  );
}
