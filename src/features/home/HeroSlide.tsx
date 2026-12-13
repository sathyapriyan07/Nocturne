import { useState, type CSSProperties, type RefCallback } from 'react';
import { Check, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatRuntime, formatYear } from '@/src/lib/format';
import { backdropSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { moviePath } from '@/src/lib/slug';
import type { FeaturedMovie } from './api';

interface HeroSlideProps {
  movie: FeaturedMovie;
  index: number;
  total: number;
  first: boolean;
  active: boolean;
  ambientColor: string;
  inWatchlist: boolean;
  onToggleWatchlist: (movieId: number) => void;
  imageRef: RefCallback<HTMLImageElement>;
}

export function HeroSlide({
  movie,
  index,
  total,
  first,
  active,
  ambientColor,
  inWatchlist,
  onToggleWatchlist,
  imageRef,
}: HeroSlideProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const logoUrl = !logoFailed ? tmdbImageUrl(movie.logo_path, 'w500') : null;
  const backdropUrl = tmdbImageUrl(movie.backdrop_path, 'w1280');
  const year = formatYear(movie.release_date);
  const runtime = formatRuntime(movie.runtime);
  const genres = movie.genres.slice(0, 2);

  return (
    <article
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${total}: ${movie.title}`}
      className="relative h-full w-full shrink-0 snap-center snap-always overflow-hidden bg-[var(--bg-elevated)]"
      style={{ '--ambient': ambientColor } as CSSProperties}
    >
      {backdropUrl && (
        <img
          ref={imageRef}
          src={backdropUrl}
          srcSet={backdropSrcSet(movie.backdrop_path)}
          sizes="100vw"
          alt=""
          aria-hidden="true"
          fetchPriority={first ? 'high' : 'auto'}
          loading={first ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full scale-[1.08] object-cover object-[center_20%]"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,.24)_0%,transparent_24%,transparent_42%,var(--page-bg)_100%)]"
      />
      <div aria-hidden="true" className="home-hero-ambient pointer-events-none absolute inset-0" />

      <div
        className={`absolute inset-x-0 bottom-4 z-10 px-4 sm:bottom-7 sm:px-6 md:bottom-8 ${
          total > 1 ? 'pb-12 sm:pb-14' : 'pb-4'
        }`}
        style={{
          paddingBottom: `calc(${total > 1 ? '3rem' : '1rem'} + env(safe-area-inset-bottom))`,
        }}
      >
        <div className="mx-auto flex max-w-[1200px] flex-col items-center text-center md:items-start md:text-left">
          {logoUrl ? (
            <>
              <h2 className="sr-only">{movie.title}</h2>
              <img
                src={logoUrl}
                alt={movie.title}
                loading={first ? 'eager' : 'lazy'}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="max-h-[88px] max-w-[78%] object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,.6)] md:max-h-32 md:object-left"
              />
            </>
          ) : (
            <h2 className="line-clamp-3 max-w-3xl font-display text-[clamp(2.2rem,8vw,4.5rem)] font-bold leading-[0.98] tracking-[-0.03em] text-white [text-wrap:balance] drop-shadow-[0_2px_8px_rgba(0,0,0,.65)]">
              {movie.title}
            </h2>
          )}

          <div className="mt-2 flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[13px] font-medium text-white/85 [text-shadow:0_1px_5px_rgba(0,0,0,.7)] md:justify-start">
            {genres.map((genre, genreIndex) => (
              <span key={genre} className="inline-flex items-center gap-2">
                {genreIndex > 0 && <span aria-hidden="true">·</span>}
                {genre}
              </span>
            ))}
            {year && <span aria-hidden="true">·</span>}
            {year && <span>{year}</span>}
            {runtime && <span aria-hidden="true">·</span>}
            {runtime && <span>{runtime}</span>}
            {movie.certification && (
              <span className="rounded border border-white/45 px-1.5 py-0.5 text-[10px] leading-none text-white">
                {movie.certification}
              </span>
            )}
          </div>

          {(movie.tagline || movie.overview) && (
            <p className="mt-2 line-clamp-2 max-w-[520px] text-[15px] leading-5 text-white [text-shadow:0_1px_5px_rgba(0,0,0,.7)]">
              {movie.tagline || movie.overview}
            </p>
          )}

          <div className="mt-4 flex w-full items-center justify-center gap-3 md:justify-start">
            <Link
              to={moviePath(movie.id, movie.slug || movie.title)}
              className="inline-flex min-h-[52px] min-w-[164px] items-center justify-center rounded-full bg-[var(--ink)] px-7 text-sm font-bold text-[var(--page-bg)] shadow-lg transition-transform active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
            >
              View Film
            </Link>
            <button
              type="button"
              aria-label={inWatchlist ? `Remove ${movie.title} from watchlist` : `Add ${movie.title} to watchlist`}
              aria-pressed={inWatchlist}
              onClick={() => onToggleWatchlist(movie.id)}
              className="liquid-glass flex h-12 w-12 min-h-11 min-w-11 items-center justify-center rounded-full text-[var(--lg-ink)] transition-transform active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
            >
              <span className="relative flex h-5 w-5 items-center justify-center">
                <Plus className={`absolute h-5 w-5 transition-[transform,opacity] duration-200 motion-reduce:transition-none ${inWatchlist ? 'scale-50 opacity-0' : 'scale-100 opacity-100'}`} />
                <Check className={`absolute h-5 w-5 transition-[transform,opacity] duration-200 motion-reduce:transition-none ${inWatchlist ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`} />
              </span>
            </button>
          </div>
          <span className="sr-only" aria-live="polite">
            {active ? `${movie.title}, slide ${index + 1} of ${total}` : ''}
          </span>
        </div>
      </div>
    </article>
  );
}
