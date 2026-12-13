import { ExternalLink } from 'lucide-react';
import { formatCurrency, formatDate, formatRuntime, getLanguageName, isSafeHttpUrl } from '@/src/lib/format';
import type { MovieRow } from '@/src/types/database';

interface InfoListProps {
  movie: MovieRow;
}

export function InfoList({ movie }: InfoListProps) {
  const rows: Array<{ label: string; value: string; href?: string }> = [];
  if (movie.release_date) rows.push({ label: 'Released', value: formatDate(movie.release_date) });
  if (movie.runtime) rows.push({ label: 'Runtime', value: formatRuntime(movie.runtime) });
  if (movie.status) rows.push({ label: 'Status', value: movie.status });
  if (movie.original_language) rows.push({ label: 'Original language', value: getLanguageName(movie.original_language) });
  if (movie.production_countries?.length) {
    rows.push({ label: 'Countries', value: movie.production_countries.map((country) => country.name).join(', ') });
  }
  if (movie.budget && movie.budget > 0) rows.push({ label: 'Budget', value: formatCurrency(movie.budget) });
  if (movie.revenue && movie.revenue > 0) rows.push({ label: 'Revenue', value: formatCurrency(movie.revenue) });
  const studios = movie.production_companies?.map((company) => company.name).filter(Boolean) || [];
  if (studios.length) rows.push({ label: 'Studios', value: [...new Set(studios)].join(', ') });

  const tmdbUrl = `https://www.themoviedb.org/movie/${movie.id}`;
  if (isSafeHttpUrl(tmdbUrl)) rows.push({ label: 'TMDB', value: 'View movie page', href: tmdbUrl });
  const imdbUrl = movie.imdb_id ? `https://www.imdb.com/title/${movie.imdb_id}/` : null;
  if (isSafeHttpUrl(imdbUrl)) rows.push({ label: 'IMDb', value: 'View movie page', href: imdbUrl || undefined });

  return (
    <section aria-labelledby="movie-info-heading" className="mx-auto mt-10 w-full max-w-[1200px] px-4 sm:px-6">
      <h2 id="movie-info-heading" className="mb-3 text-base font-semibold text-[var(--ink)] sm:text-lg">Information</h2>
      <dl className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
        {rows.map((row) => (
          <div key={row.label} className="grid min-h-12 grid-cols-[minmax(110px,0.7fr)_minmax(0,1.3fr)] items-center gap-4 py-2 text-sm">
            <dt className="text-[var(--ink-dim)]">{row.label}</dt>
            <dd className="min-w-0 text-[var(--ink)]">
              {row.href ? (
                <a href={row.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-[var(--accent)]">
                  {row.value}<ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : row.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
