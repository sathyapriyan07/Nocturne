import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatYear } from '@/src/lib/format';
import { posterSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { moviePath } from '@/src/lib/slug';
import { useMoviePrefetch } from './useMoviePrefetch';
import type { HomeMovie } from './api';

interface PosterCardProps {
  movie: HomeMovie;
  showRating?: boolean;
  showNewBadge?: boolean;
}

export function PosterCard({ movie, showRating = false, showNewBadge = false }: PosterCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const prefetch = useMoviePrefetch(movie.id);
  const posterUrl = !imageFailed ? tmdbImageUrl(movie.poster_path, 'w342') : null;
  const year = formatYear(movie.release_date);
  const rating = movie.vote_average != null && movie.vote_average > 0
    ? movie.vote_average.toFixed(1)
    : null;
  const addedAt = movie.imported_at ? Date.parse(movie.imported_at) : Number.NaN;
  const age = Date.now() - addedAt;
  const recentlyAdded = showNewBadge && Number.isFinite(addedAt) && age >= 0 && age < 7 * 86400_000;

  return (
    <article className="home-card-motion w-[140px] shrink-0 active:scale-[0.97] md:w-[168px]">
      <Link
        to={moviePath(movie.id, movie.slug || movie.title)}
        onPointerEnter={prefetch}
        onFocus={prefetch}
        onTouchStart={prefetch}
        aria-label={`${movie.title}${year ? `, ${year}` : ''}`}
        className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
      >
        <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-[var(--bg-elevated)]">
          {posterUrl ? (
            <img
              src={posterUrl}
              srcSet={posterSrcSet(movie.poster_path)}
              sizes="(max-width: 640px) 140px, 168px"
              alt={`${movie.title} poster`}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--bg-elevated)] to-[var(--bg-subtle)] p-3 text-center text-xs font-medium text-[var(--ink-dim)]">
              {movie.title}
            </div>
          )}
          {recentlyAdded && (
            <span className="absolute left-2 top-2 rounded-full bg-[var(--accent)] px-2 py-1 text-[10px] font-semibold text-white shadow-sm">
              New
            </span>
          )}
        </div>
        <h3 className="mt-2 line-clamp-1 text-[13px] font-semibold leading-4 text-[var(--ink)]">{movie.title}</h3>
        {(year || (showRating && rating)) && (
          <div className="mt-1 flex min-h-4 items-center gap-1.5 text-xs text-[var(--ink-dim)]">
            {year && <span>{year}</span>}
            {year && showRating && rating && <span aria-hidden="true">·</span>}
            {showRating && rating && <span>★ {rating}</span>}
          </div>
        )}
      </Link>
    </article>
  );
}
