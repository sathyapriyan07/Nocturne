import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { tmdbImageUrl } from '@/src/lib/image';
import { moviePath } from '@/src/lib/slug';
import { formatYear } from '@/src/lib/format';
import { CoverflowCarousel, type CoverflowSlide } from '@/src/components/ui/coverflow-carousel';
import type { MovieCardData } from '@/src/types/database';

interface CoverflowSectionProps {
  title: string;
  movies: MovieCardData[];
  seeAllTo?: string;
}

const FALLBACK_POSTER_DATA =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600"><rect width="400" height="600" fill="#18181b"/></svg>'
  );

export function CoverflowSection({ title, movies, seeAllTo }: CoverflowSectionProps) {
  const navigate = useNavigate();

  const slides = useMemo<CoverflowSlide[]>(
    () =>
      movies.map((m) => {
        const year = formatYear(m.release_date);
        const rating = m.vote_average && m.vote_average > 0 ? `★ ${m.vote_average.toFixed(1)}` : null;
        const subtitle = [year, rating].filter(Boolean).join(' · ') || undefined;
        return {
          src: tmdbImageUrl(m.poster_path || m.backdrop_path, 'w500') || FALLBACK_POSTER_DATA,
          alt: `${m.title} poster`,
          title: m.title,
          subtitle,
        };
      }),
    [movies]
  );

  if (movies.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1200px] py-6 sm:py-8">
      <div className="mb-2 flex items-baseline justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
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
        <span className="hidden text-xs text-[var(--text-tertiary)] sm:inline">
          Drag or click a poster
        </span>
      </div>

      <CoverflowCarousel
        slides={slides}
        cardWidth="clamp(132px, 21vw, 196px)"
        cardAspect={2 / 3}
        rotate={40}
        depth={0.56}
        perspective={3}
        gap={0.08}
        showCaption
        showNavigation={movies.length > 1}
        label={title}
        onSlideClick={(_, idx) => {
          const target = movies[idx];
          if (target) {
            navigate(moviePath(target.id, target.slug || target.title));
          }
        }}
        cardClassName="border border-[var(--border-hairline)]"
      />

      {/* Screen-reader & crawler accessible links */}
      <ul className="sr-only" aria-label={`${title} movies`}>
        {movies.map((m) => (
          <li key={m.id}>
            <Link to={moviePath(m.id, m.slug || m.title)}>{m.title}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
