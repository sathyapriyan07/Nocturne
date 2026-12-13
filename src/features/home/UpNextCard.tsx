import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatRuntime, formatYear } from '@/src/lib/format';
import { backdropSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { moviePath } from '@/src/lib/slug';
import { useMoviePrefetch } from './useMoviePrefetch';
import type { HomeMovie } from './api';

interface UpNextCardProps {
  movie: HomeMovie;
}

export function UpNextCard({ movie }: UpNextCardProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const prefetch = useMoviePrefetch(movie.id);
  const imagePath = movie.backdrop_path || movie.poster_path;
  const imageUrl = tmdbImageUrl(imagePath, 'w780');
  const logoUrl = !logoFailed ? tmdbImageUrl(movie.logo_path, 'w185') : null;
  const year = formatYear(movie.release_date);
  const runtime = formatRuntime(movie.runtime);

  return (
    <article className="home-card-motion w-[280px] shrink-0 active:scale-[0.97] md:w-[340px]">
      <Link
        to={moviePath(movie.id, movie.slug || movie.title)}
        onPointerEnter={prefetch}
        onFocus={prefetch}
        onTouchStart={prefetch}
        aria-label={`${movie.title}${year ? `, ${year}` : ''}`}
        className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
      >
        <div className="relative aspect-video overflow-hidden rounded-xl bg-[var(--bg-elevated)]">
          {imageUrl ? (
            <img
              src={imageUrl}
              srcSet={movie.backdrop_path ? backdropSrcSet(movie.backdrop_path) : undefined}
              sizes="(max-width: 640px) 280px, 340px"
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[var(--bg-elevated)] to-[var(--bg-subtle)]" />
          )}
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-3">
            {logoUrl ? (
              <>
                <span className="sr-only">{movie.title}</span>
                <img
                  src={logoUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoFailed(true)}
                  className="max-h-8 max-w-[72%] object-contain object-left drop-shadow-[0_1px_4px_rgba(0,0,0,.7)]"
                />
              </>
            ) : (
              <span className="line-clamp-1 text-sm font-semibold text-white [text-shadow:0_1px_4px_rgba(0,0,0,.75)]">
                {movie.title}
              </span>
            )}
          </div>
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-[var(--ink-dim)]">
          {year && <span>{year}</span>}
          {year && runtime && <span aria-hidden="true">·</span>}
          {runtime && <span>{runtime}</span>}
        </div>
      </Link>
    </article>
  );
}
