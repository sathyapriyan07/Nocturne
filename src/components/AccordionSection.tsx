import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AccordionGallery, {
  type AccordionGalleryItem,
} from '@/src/components/AccordionGallery/AccordionGallery';
import { tmdbImageUrl } from '@/src/lib/image';
import { moviePath } from '@/src/lib/slug';
import { formatYear } from '@/src/lib/format';
import { useTheme } from '@/src/hooks/useTheme';
import type { MovieCardData } from '@/src/types/database';

interface AccordionSectionProps {
  title: string;
  movies: MovieCardData[];
  seeAllTo?: string;
}

const FALLBACK_ARTWORK_DATA =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="#18181b"/></svg>'
  );

export function AccordionSection({ title, movies, seeAllTo }: AccordionSectionProps) {
  const navigate = useNavigate();
  const { isDark } = useTheme();

  const panelMovies = useMemo(() => movies.slice(0, 6), [movies]);

  const items = useMemo<AccordionGalleryItem[]>(
    () =>
      panelMovies.map((m) => {
        const year = formatYear(m.release_date);
        const rating = m.vote_average && m.vote_average > 0 ? `★ ${m.vote_average.toFixed(1)}` : null;
        const meta = [year, rating].filter(Boolean).join(' · ');
        return {
          image: tmdbImageUrl(m.backdrop_path || m.poster_path, 'w780') || FALLBACK_ARTWORK_DATA,
          label: meta ? `${m.title} · ${meta}` : m.title,
          alt: `${m.title} artwork`,
          link: moviePath(m.id, m.slug || m.title),
          id: m.id,
          slug: m.slug,
        };
      }),
    [panelMovies]
  );

  if (panelMovies.length === 0) return null;

  const defaultIndex = Math.min(2, Math.max(0, Math.floor((panelMovies.length - 1) / 2)));

  return (
    <section className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-4 flex items-baseline justify-between gap-4">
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
          Hover to preview · Click to open
        </span>
      </div>

      <AccordionGallery
        items={items}
        defaultIndex={defaultIndex}
        accentColor="#0071e3"
        overlayColor={isDark ? '#000000' : '#09090b'}
        textColor="#ffffff"
        expandRatio={0.52}
        height={400}
        gap={10}
        radius={16}
        trigger="hover"
        grayscale={true}
        onItemClick={(item) => {
          if (item.id != null) {
            navigate(moviePath(item.id, item.slug || item.label));
          }
        }}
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
