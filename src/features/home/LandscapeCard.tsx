import { useState } from 'react';
import { Link } from 'react-router-dom';
import { backdropSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { moviePath } from '@/src/lib/slug';
import { formatYear } from '@/src/lib/format';
import { useMoviePrefetch } from './useMoviePrefetch';
import type { HomeMovie } from './api';

interface LandscapeCardProps {
  movie: HomeMovie;
}

export function LandscapeCard({ movie }: LandscapeCardProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const prefetch = useMoviePrefetch(movie.id);
  const imagePath = movie.backdrop_path || movie.poster_path;
  const imageUrl = tmdbImageUrl(imagePath, 'w780');
  const logoUrl = !logoFailed ? tmdbImageUrl(movie.logo_path, 'w185') : null;
  const year = formatYear(movie.release_date);

  return (
    <article className="home-card-motion w-[300px] shrink-0 active:scale-[0.97] md:w-[380px]">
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
              sizes="(max-width: 640px) 300px, 380px"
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
          <div className="absolute inset-x-0 bottom-0 flex min-h-16 items-end p-3">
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
                  className="max-h-9 max-w-[72%] object-contain object-left drop-shadow-[0_1px_4px_rgba(0,0,0,.7)]"
                />
              </>
            ) : (
              <span className="line-clamp-2 text-base font-semibold leading-5 text-white [text-shadow:0_1px_4px_rgba(0,0,0,.75)]">
                {movie.title}
              </span>
            )}
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[var(--ink-dim)]">
          <span className="truncate">{movie.genres?.slice(0, 3).join(' · ') || 'Film'}</span>
          {year && <span className="shrink-0">{year}</span>}
        </div>
      </Link>
    </article>
  );
}
