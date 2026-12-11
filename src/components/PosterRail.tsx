import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MovieCard } from './MovieCard';
import type { MovieCardData } from '@/src/types/database';

interface PosterRailProps {
  title: string;
  movies: MovieCardData[];
  seeAllTo?: string;
}

export function PosterRail({ title, movies, seeAllTo }: PosterRailProps) {
  const railRef = useRef<HTMLDivElement>(null);

  if (movies.length === 0) return null;

  const scrollByAmount = (direction: 'left' | 'right') => {
    const el = railRef.current;
    if (!el) return;
    const distance = Math.max(300, el.clientWidth * 0.8);
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <section className="mx-auto max-w-[1200px] py-5 sm:py-7">
      <div className="mb-3.5 flex items-baseline justify-between px-4 sm:px-6">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            {title}
          </h2>
          {seeAllTo && (
            <Link
              to={seeAllTo}
              className="text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap"
            >
              See all
            </Link>
          )}
        </div>

        <div className="hidden items-center gap-1.5 md:flex">
          <button
            type="button"
            onClick={() => scrollByAmount('left')}
            aria-label={`Scroll ${title} left`}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount('right')}
            aria-label={`Scroll ${title} right`}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div ref={railRef} className="rail-scroll gap-3.5 px-4 sm:gap-4 sm:px-6">
        {movies.map((movie) => (
          <div key={movie.id} className="rail-item w-[144px] shrink-0 sm:w-[172px] md:w-[184px]">
            <MovieCard movie={movie} />
          </div>
        ))}
      </div>
    </section>
  );
}
