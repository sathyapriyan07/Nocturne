import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { formatRuntime, formatYear } from '@/src/lib/format';
import { tmdbImageUrl } from '@/src/lib/image';
import type { GenreRow, MovieRow } from '@/src/types/database';

interface TitleBlockProps {
  movie: MovieRow;
  genres: GenreRow[];
  hasTrailer: boolean;
  onPrimaryAction: () => void;
  onWhereToWatch: () => void;
}

export function TitleBlock({
  movie,
  genres,
  hasTrailer,
  onPrimaryAction,
  onWhereToWatch,
}: TitleBlockProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const titleRef = useRef<HTMLDivElement>(null);
  const [showMiniHeader, setShowMiniHeader] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const year = formatYear(movie.release_date);
  const runtime = formatRuntime(movie.runtime);
  const logoUrl = !logoFailed ? tmdbImageUrl(movie.logo_path, 'w500') : null;
  const posterUrl = tmdbImageUrl(movie.poster_path, 'w342');

  useEffect(() => {
    setLogoFailed(false);
  }, [movie.id]);

  useEffect(() => {
    const title = titleRef.current;
    if (!title) return;

    const observer = new IntersectionObserver(([entry]) => {
      setShowMiniHeader(!entry.isIntersecting);
    });
    observer.observe(title);
    return () => observer.disconnect();
  }, [movie.id]);

  const goBack = () => {
    if (location.key !== 'default') navigate(-1);
    else navigate('/');
  };

  return (
    <>
      <div
        ref={titleRef}
        className="relative z-10 mx-auto -mt-24 w-full max-w-[1200px] px-4 sm:px-6 md:-mt-32"
      >
        <div className="flex flex-col items-center text-center md:flex-row md:items-end md:gap-7 md:text-left">
          <div className="order-2 mt-5 w-24 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[var(--bg-elevated)] shadow-[0_12px_36px_rgba(0,0,0,.24)] sm:w-28 md:order-1 md:mt-0 md:w-36 md:rounded-2xl">
            {posterUrl ? (
              <img
                src={posterUrl}
                alt={`${movie.title} poster`}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="aspect-[2/3] w-full object-cover"
              />
            ) : (
              <div className="aspect-[2/3] w-full bg-[var(--bg-subtle)]" />
            )}
          </div>

          <div className="order-1 min-w-0 flex-1 md:order-2 md:pb-1">
            {logoUrl ? (
              <>
                <h1 className="sr-only">{movie.title}</h1>
                <img
                  src={logoUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoFailed(true)}
                  className="mx-auto max-h-24 max-w-[min(84vw,620px)] object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,.4)] md:mx-0 md:max-h-36 md:max-w-[min(68vw,760px)] md:object-left"
                />
              </>
            ) : (
              <h1 className="font-display text-[clamp(2rem,8vw,3.5rem)] font-bold leading-[0.98] tracking-[-0.035em] text-[var(--ink)] [text-wrap:balance] md:text-[clamp(3rem,6vw,5.25rem)]">
                {movie.title}
              </h1>
            )}

            {movie.tagline && (
              <p className="mt-2 line-clamp-1 text-sm text-[var(--ink-dim)] md:text-base">
                {movie.tagline}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-medium text-[var(--ink-dim)] md:justify-start md:text-sm">
              {genres.slice(0, 3).map((genre, index) => (
                <span key={genre.id} className="inline-flex items-center gap-2">
                  {index > 0 && <span aria-hidden="true">·</span>}
                  {genre.name}
                </span>
              ))}
              {year && <span aria-hidden="true">·</span>}
              {year && <span>{year}</span>}
              {runtime && <span aria-hidden="true">·</span>}
              {runtime && <span>{runtime}</span>}
            </div>

            <div className="mt-3 flex max-w-full items-center justify-center gap-2 overflow-x-auto pb-1 md:justify-start">
              {movie.certification && (
                <span className="shrink-0 rounded-md border border-[var(--border-strong)] px-2 py-1 text-[11px] font-semibold leading-none text-[var(--ink)]">
                  {movie.certification}
                </span>
              )}
              {movie.vote_average != null && movie.vote_average > 0 && (
                <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-[var(--bg-elevated)] px-2 text-[11px] font-semibold tabular-nums text-[var(--ink)]">
                  <span aria-hidden="true" className="text-amber-500">★</span>
                  {movie.vote_average.toFixed(1)}
                  <span className="font-normal text-[var(--ink-dim)]">TMDB</span>
                </span>
              )}
              {movie.imdb_rating != null && (
                <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-[var(--bg-elevated)] px-2 text-[11px] font-medium tabular-nums text-[var(--ink)]">
                  <img src="/assets/imdb-logo.png" alt="IMDb" className="h-3.5 w-7 object-contain" />
                  {movie.imdb_rating.toFixed(1)}
                </span>
              )}
              {movie.rotten_tomatoes_rating != null && (
                <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-[var(--bg-elevated)] px-2 text-[11px] font-medium tabular-nums text-[var(--ink)]">
                  <img src="/assets/rotten-tomatoes-logo.png" alt="Rotten Tomatoes" className="h-3.5 w-3.5 object-contain" />
                  {movie.rotten_tomatoes_rating}%
                </span>
              )}
              {movie.letterboxd_rating != null && (
                <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-[var(--bg-elevated)] px-2 text-[11px] font-medium tabular-nums text-[var(--ink)]">
                  <img src="/assets/letterboxd-logo.png" alt="Letterboxd" className="h-3.5 w-3.5 object-contain" />
                  {movie.letterboxd_rating.toFixed(1)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div
        className={`liquid-glass fixed inset-x-4 top-[max(env(safe-area-inset-top),12px)] z-40 mx-auto flex max-w-3xl items-center gap-3 rounded-full px-3 py-2 transition-[opacity,transform] duration-200 md:inset-x-6 ${
          showMiniHeader ? 'translate-y-0 opacity-100' : '-translate-y-4 pointer-events-none opacity-0'
        }`}
        aria-hidden={!showMiniHeader}
      >
        <button
          type="button"
          aria-label="Go back"
          tabIndex={showMiniHeader ? 0 : -1}
          onClick={goBack}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--lg-ink)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[var(--lg-ink)]">{movie.title}</span>
        <button
          type="button"
          tabIndex={showMiniHeader ? 0 : -1}
          onClick={hasTrailer ? onPrimaryAction : onWhereToWatch}
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-[var(--ink)] px-4 text-xs font-semibold text-[var(--page-bg)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
        >
          {hasTrailer && <Play className="h-3.5 w-3.5 fill-current" />}
          {hasTrailer ? 'Watch' : 'Where to Watch'}
        </button>
      </div>
    </>
  );
}
