import { X } from 'lucide-react';
import type { GenreRow } from '@/src/types/database';

export interface SearchFiltersState {
  genreIds: number[];
  yearFrom: string;
  yearTo: string;
  minRating: string;
  maxRuntime: string;
  lang: string;
  sort: 'popularity' | 'rating' | 'release_date' | 'title';
}

interface FilterPanelContentProps {
  genres: GenreRow[];
  filters: SearchFiltersState;
  onChange: (next: SearchFiltersState) => void;
  onReset: () => void;
}

const LANGUAGES = [
  { code: '', label: 'Any language' },
  { code: 'en', label: 'English' },
  { code: 'ja', label: 'Japanese' },
  { code: 'ko', label: 'Korean' },
  { code: 'fr', label: 'French' },
  { code: 'es', label: 'Spanish' },
  { code: 'de', label: 'German' },
  { code: 'hi', label: 'Hindi' },
  { code: 'it', label: 'Italian' },
];

export function FilterPanelContent({ genres, filters, onChange, onReset }: FilterPanelContentProps) {
  const toggleGenre = (id: number) => {
    const exists = filters.genreIds.includes(id);
    const nextGenres = exists ? filters.genreIds.filter((g) => g !== id) : [...filters.genreIds, id];
    onChange({ ...filters, genreIds: nextGenres });
  };

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="sort-select" className="block text-xs font-semibold text-[var(--text-secondary)]">
          Sort by
        </label>
        <select
          id="sort-select"
          value={filters.sort}
          onChange={(e) => onChange({ ...filters, sort: e.target.value as SearchFiltersState['sort'] })}
          className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
        >
          <option value="popularity">Popularity</option>
          <option value="rating">Highest Rated</option>
          <option value="release_date">Release Date</option>
          <option value="title">Title (A–Z)</option>
        </select>
      </div>

      {genres.length > 0 && (
        <div>
          <span className="block text-xs font-semibold text-[var(--text-secondary)]">Genres</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {genres.map((g) => {
              const selected = filters.genreIds.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGenre(g.id)}
                  className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-[var(--accent)] text-white'
                      : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  {g.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <span className="block text-xs font-semibold text-[var(--text-secondary)]">Release Year</span>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <input
            type="number"
            inputMode="numeric"
            placeholder="From (e.g. 1990)"
            min={1900}
            max={2035}
            value={filters.yearFrom}
            onChange={(e) => onChange({ ...filters, yearFrom: e.target.value })}
            aria-label="Year from"
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] tabular-nums"
          />
          <input
            type="number"
            inputMode="numeric"
            placeholder="To (e.g. 2026)"
            min={1900}
            max={2035}
            value={filters.yearTo}
            onChange={(e) => onChange({ ...filters, yearTo: e.target.value })}
            aria-label="Year to"
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] tabular-nums"
          />
        </div>
      </div>

      <div>
        <label htmlFor="rating-select" className="block text-xs font-semibold text-[var(--text-secondary)]">
          Minimum Rating
        </label>
        <select
          id="rating-select"
          value={filters.minRating}
          onChange={(e) => onChange({ ...filters, minRating: e.target.value })}
          className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
        >
          <option value="">Any rating</option>
          <option value="8">8.0+ Exceptional</option>
          <option value="7">7.0+ Great</option>
          <option value="6">6.0+ Good</option>
          <option value="5">5.0+ Fair</option>
        </select>
      </div>

      <div>
        <label htmlFor="runtime-select" className="block text-xs font-semibold text-[var(--text-secondary)]">
          Maximum Runtime
        </label>
        <select
          id="runtime-select"
          value={filters.maxRuntime}
          onChange={(e) => onChange({ ...filters, maxRuntime: e.target.value })}
          className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
        >
          <option value="">Any length</option>
          <option value="90">Under 90 min</option>
          <option value="120">Under 2 hours</option>
          <option value="150">Under 2h 30m</option>
          <option value="180">Under 3 hours</option>
        </select>
      </div>

      <div>
        <label htmlFor="lang-select" className="block text-xs font-semibold text-[var(--text-secondary)]">
          Language
        </label>
        <select
          id="lang-select"
          value={filters.lang}
          onChange={(e) => onChange({ ...filters, lang: e.target.value })}
          className="mt-2 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={onReset}
        className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        Reset all filters
      </button>
    </div>
  );
}

interface MobileFilterSheetProps extends FilterPanelContentProps {
  open: boolean;
  onClose: () => void;
}

export function MobileFilterSheet({
  open,
  onClose,
  genres,
  filters,
  onChange,
  onReset,
}: MobileFilterSheetProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end lg:hidden" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-[var(--bg-surface)] px-5 pb-8 pt-3 shadow-2xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[var(--border-strong)]" />
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">Filters</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <FilterPanelContent genres={genres} filters={filters} onChange={onChange} onReset={onReset} />
        <div className="mt-6 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] w-full rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            Apply filters
          </button>
        </div>
      </div>
    </div>
  );
}
