import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bookmark, Check, Eye, Film, Play, Share2, X } from 'lucide-react';
import { fetchMovieDetail, fetchSimilarMovies } from './api';
import { extractIdFromSlug, personPath } from '@/src/lib/slug';
import { backdropSrcSet, posterSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { formatCurrency, formatDate, formatRuntime, formatYear, getLanguageName } from '@/src/lib/format';
import { extractYouTubeId, toYouTubeEmbedUrl } from '@/src/lib/youtube';
import { useWatchlist } from '@/src/hooks/useWatchlist';
import { WatchProviders } from '@/src/components/WatchProviders';
import { CastRail } from '@/src/components/CastRail';
import { PosterRail } from '@/src/components/PosterRail';
import { MovieDetailSkeleton } from '@/src/components/Skeletons';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Seo } from '@/src/components/ui/Seo';
import type { MovieVideoRow } from '@/src/types/database';

export function MovieDetailPage() {
  const { id: param } = useParams();
  const movieId = extractIdFromSlug(param);
  const { isInWatchlist, toggleWatchlist, isWatched, toggleWatched } = useWatchlist();

  const [heroVideo, setHeroVideo] = useState<MovieVideoRow | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [failedLogoPath, setFailedLogoPath] = useState<string | null>(null);

  useEffect(() => {
    setHeroVideo(null);
    setLightboxImage(null);
    setFailedLogoPath(null);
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
        <div className="mx-auto max-w-[1200px] px-4 pt-6 sm:px-6 sm:pt-8">
          {/* Hero Card: Backdrop Image or Inline YouTube Trailer Embed */}
          <div className="relative aspect-video max-h-[540px] w-full overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-zinc-950 shadow-[var(--shadow-elevated)]">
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
                  <div className="h-full w-full bg-zinc-900" />
                )}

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
        </div>

        {/* Main Header (Left) & Compact Poster (Right) */}
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-col">
          <div className="relative z-10 order-1 mt-6 flex flex-row items-start justify-between gap-4 sm:gap-8">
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
                    className="mt-2.5 max-h-14 w-auto max-w-full object-contain object-left drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)] dark:drop-shadow-none sm:max-h-20 sm:max-w-[320px]"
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
                      {movie.vote_count ? ` (${movie.vote_count.toLocaleString()})` : ''}
                    </span>
                  </>
                )}
              </div>

              {genres.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-x-2 text-xs text-[var(--text-secondary)] sm:text-sm">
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

            <div className="aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] shadow-[var(--shadow-card)] sm:w-32 md:w-36">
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
          <div className="order-3 mt-4 flex flex-wrap items-center gap-2 sm:mt-6 sm:gap-3">
            <button
              type="button"
              onClick={() => toggleWatchlist(movie.id)}
              className={`inline-flex min-h-8 items-center gap-1 rounded-md px-2 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap sm:min-h-[44px] sm:gap-2 sm:rounded-xl sm:px-5 sm:py-2.5 sm:text-sm ${
                inWatchlist
                  ? 'bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]'
                  : 'bg-[var(--text-primary)] text-[var(--bg-canvas)] hover:opacity-90'
              }`}
            >
              {inWatchlist ? (
                <Check className="h-3 w-3 sm:h-4 sm:w-4" />
              ) : (
                <Bookmark className="h-3 w-3 sm:h-4 sm:w-4" />
              )}
              <span>{inWatchlist ? 'In Watchlist' : 'Add to Watchlist'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWatched(movie.id)}
              className={`inline-flex min-h-8 items-center gap-1 rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap sm:min-h-[44px] sm:gap-2 sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-sm ${
                watched
                  ? 'border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <Eye className="h-3 w-3 sm:h-4 sm:w-4" />
              <span>{watched ? 'Watched' : 'Mark Watched'}</span>
            </button>

            {trailer && (
              <button
                type="button"
                onClick={() => (heroEmbedUrl ? setHeroVideo(null) : playInHero(trailer))}
                className={`inline-flex min-h-8 items-center gap-1 rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap sm:min-h-[44px] sm:gap-2 sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-sm ${
                  heroEmbedUrl
                    ? 'border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <Play className="h-3 w-3 sm:h-4 sm:w-4" />
                <span>{heroEmbedUrl ? 'Close Trailer' : 'Watch Trailer'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex min-h-8 items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1.5 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] whitespace-nowrap sm:min-h-[44px] sm:gap-2 sm:rounded-xl sm:px-4 sm:py-2.5 sm:text-sm"
            >
              <Share2 className="h-3 w-3 sm:h-4 sm:w-4" />
              <span>Share</span>
            </button>

            {shareToast && (
              <span className="text-xs font-medium text-[var(--accent)]" role="status">
                {shareToast}
              </span>
            )}
          </div>

          {/* Overview & Key Facts */}
          <div className="order-2 mt-6 grid grid-cols-1 gap-10 lg:grid-cols-3 sm:mt-10">
            <div className="lg:col-span-2">
              <h2 className="font-display text-base font-semibold tracking-tight text-[var(--text-primary)] sm:text-xl">
                Overview
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-base">
                {movie.overview || 'No synopsis available for this title.'}
              </p>

              {(directors.length > 0 || writers.length > 0) && (
                <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[var(--border-hairline)] pt-6 sm:grid-cols-2">
                  {directors.length > 0 && (
                    <div>
                      <span className="text-xs font-medium text-[var(--text-tertiary)]">Director</span>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                        {directors.map((d) => (
                          <Link
                            key={d.person_id}
                            to={personPath(d.person_id, d.people?.slug || d.people?.name)}
                            className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                          >
                            {d.people?.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                  {writers.length > 0 && (
                    <div>
                      <span className="text-xs font-medium text-[var(--text-tertiary)]">Writers</span>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                        {writers.slice(0, 4).map((w) => (
                          <Link
                            key={`${w.person_id}-${w.job}`}
                            to={personPath(w.person_id, w.people?.slug || w.people?.name)}
                            className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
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

            <aside className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)]">
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">Details</h2>
              <dl className="mt-4 space-y-3 text-sm tabular-nums">
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--text-secondary)]">Release Date</dt>
                  <dd className="font-medium text-[var(--text-primary)] text-right">
                    {formatDate(movie.release_date)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--text-secondary)]">Status</dt>
                  <dd className="font-medium text-[var(--text-primary)] text-right">{movie.status || '—'}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--text-secondary)]">Language</dt>
                  <dd className="font-medium text-[var(--text-primary)] text-right">
                    {getLanguageName(movie.original_language)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--text-secondary)]">Budget</dt>
                  <dd className="font-medium text-[var(--text-primary)] text-right">
                    {formatCurrency(movie.budget)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--text-secondary)]">Revenue</dt>
                  <dd className="font-medium text-[var(--text-primary)] text-right">
                    {formatCurrency(movie.revenue)}
                  </dd>
                </div>
                {movie.production_countries && movie.production_countries.length > 0 && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-[var(--text-secondary)]">Countries</dt>
                    <dd className="font-medium text-[var(--text-primary)] text-right">
                      {movie.production_countries.map((c) => c.name).join(', ')}
                    </dd>
                  </div>
                )}
              </dl>
            </aside>
          </div>
          </div>

          {/* Where to Watch */}
          <div className="mt-10">
            <WatchProviders providers={providers} />
          </div>

          {/* Cast Rail */}
          <div className="mt-6">
            <CastRail cast={cast} />
          </div>

          {/* Key Crew */}
          {keyCrew.length > 0 && (
            <section className="py-6 border-t border-[var(--border-hairline)]">
              <h2 className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                Key Crew
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {keyCrew.slice(0, 12).map((c) => (
                  <Link
                    key={`${c.person_id}-${c.job}`}
                    to={personPath(c.person_id, c.people?.slug || c.people?.name)}
                    className="group rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--accent)]"
                  >
                    <p className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                      {c.people?.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{c.job}</p>
                  </Link>
                ))}
              </div>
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
        </div>

        {/* Collection Rail */}
        {movie.collection && collectionMovies.length > 0 && (
          <div className="mt-4">
            <PosterRail title={`Part of ${movie.collection.name}`} movies={collectionMovies} />
          </div>
        )}

        {/* Similar Movies Rail */}
        {similar.length > 0 && (
          <div className="mt-2">
            <PosterRail title="More Like This" movies={similar} />
          </div>
        )}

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
