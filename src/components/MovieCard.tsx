import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Bookmark, Check, Film } from 'lucide-react';
import { posterSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { moviePath } from '@/src/lib/slug';
import { formatYear } from '@/src/lib/format';
import { fetchMovieDetail } from '@/src/features/movies/api';
import type { MovieCardData } from '@/src/types/database';

interface MovieCardProps {
  movie: MovieCardData;
  className?: string;
  showWatchlistToggle?: boolean;
  inWatchlist?: boolean;
  onToggleWatchlist?: (movieId: number) => void;
}

export function MovieCard({
  movie,
  className = '',
  showWatchlistToggle = false,
  inWatchlist = false,
  onToggleWatchlist,
}: MovieCardProps) {
  const queryClient = useQueryClient();
  const [loaded, setLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const src = tmdbImageUrl(movie.poster_path, 'w342');
  const srcSet = posterSrcSet(movie.poster_path);
  const year = formatYear(movie.release_date);
  const rating = movie.vote_average && movie.vote_average > 0 ? movie.vote_average.toFixed(1) : null;

  const handlePrefetch = () => {
    queryClient.prefetchQuery({
      queryKey: ['movie', movie.id],
      queryFn: () => fetchMovieDetail(movie.id),
      staleTime: 1000 * 60 * 5,
    });
  };

  return (
    <article className={`group relative flex flex-col ${className}`}>
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl bg-[var(--bg-elevated)] shadow-[var(--shadow-card)] transition-transform duration-200 ease-[var(--ease-spring)] group-hover:-translate-y-0.5">
        <Link
          to={moviePath(movie.id, movie.slug || movie.title)}
          onMouseEnter={handlePrefetch}
          onFocus={handlePrefetch}
          onTouchStart={handlePrefetch}
          className="block h-full w-full"
          aria-label={movie.title}
        >
          {src && !imgError ? (
            <img
              src={src}
              srcSet={srcSet}
              sizes="(max-width: 640px) 150px, 200px"
              alt={`${movie.title} poster`}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onLoad={() => setLoaded(true)}
              onError={() => setImgError(true)}
              className={`h-full w-full object-cover transition-opacity duration-300 ${
                loaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 p-4 text-center text-white">
              <Film className="mb-2 h-7 w-7 opacity-40" />
              <span className="line-clamp-3 text-xs font-medium leading-snug opacity-85">{movie.title}</span>
              {year && <span className="mt-1 text-[11px] opacity-55 tabular-nums">{year}</span>}
            </div>
          )}
        </Link>

        {showWatchlistToggle && onToggleWatchlist && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleWatchlist(movie.id);
            }}
            aria-label={inWatchlist ? `Remove ${movie.title} from watchlist` : `Add ${movie.title} to watchlist`}
            className={`absolute right-2 top-2 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full backdrop-blur-md transition-colors duration-150 ${
              inWatchlist
                ? 'bg-[var(--accent)] text-white'
                : 'bg-black/60 text-white hover:bg-black/80'
            }`}
          >
            {inWatchlist ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          </button>
        )}
      </div>

      <Link
        to={moviePath(movie.id, movie.slug || movie.title)}
        onMouseEnter={handlePrefetch}
        className="mt-2.5 block"
      >
        <h3 className="line-clamp-1 text-[14px] font-semibold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors sm:text-[15px]">
          {movie.title}
        </h3>
        {(year || rating) && (
          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--text-secondary)] tabular-nums">
            {year && <span>{year}</span>}
            {year && rating && <span aria-hidden="true">·</span>}
            {rating && <span>★ {rating}</span>}
          </div>
        )}
      </Link>
    </article>
  );
}
