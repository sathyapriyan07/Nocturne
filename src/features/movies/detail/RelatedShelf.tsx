import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { fetchMovieDetail } from '@/src/features/movies/api';
import { formatYear } from '@/src/lib/format';
import { posterSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { moviePath } from '@/src/lib/slug';
import type { MovieCardData } from '@/src/types/database';

interface RelatedShelfProps {
  title: string;
  movies: MovieCardData[];
}

export function RelatedShelf({ title, movies }: RelatedShelfProps) {
  const queryClient = useQueryClient();

  const prefetch = (movieId: number) => {
    void queryClient.prefetchQuery({
      queryKey: ['movie', movieId],
      queryFn: () => fetchMovieDetail(movieId),
      staleTime: 1000 * 60 * 5,
    });
  };

  if (movies.length === 0) {
    return <p className="text-sm text-[var(--ink-dim)]">No related titles are available.</p>;
  }

  return (
    <section aria-label={title}>
      <h2 className="mb-3 text-base font-semibold tracking-tight text-[var(--ink)] sm:text-lg">{title}</h2>
      <div className="-mx-4 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6">
        <ul className="flex w-max gap-3 sm:gap-4">
          {movies.map((movie) => {
            const poster = tmdbImageUrl(movie.poster_path, 'w342');
            return (
              <li key={movie.id} className="w-[126px] shrink-0 sm:w-[154px]">
                <Link
                  to={moviePath(movie.id, movie.slug || movie.title)}
                  onPointerEnter={() => prefetch(movie.id)}
                  onFocus={() => prefetch(movie.id)}
                  onTouchStart={() => prefetch(movie.id)}
                  className="group block focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                >
                  <div className="aspect-[2/3] overflow-hidden rounded-xl bg-[var(--bg-elevated)]">
                    {poster ? (
                      <img
                        src={poster}
                        srcSet={posterSrcSet(movie.poster_path)}
                        sizes="(max-width: 640px) 126px, 154px"
                        alt={`${movie.title} poster`}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:transition-none"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center p-3 text-center text-xs text-[var(--ink-dim)]">
                        No poster
                      </div>
                    )}
                  </div>
                  <span className="mt-2 block line-clamp-2 text-sm font-semibold leading-5 text-[var(--ink)]">{movie.title}</span>
                  <span className="mt-0.5 block text-xs text-[var(--ink-dim)]">{formatYear(movie.release_date)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
