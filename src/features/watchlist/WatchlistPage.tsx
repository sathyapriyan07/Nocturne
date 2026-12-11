import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bookmark, Check, Download, Eye, Trash2, Upload } from 'lucide-react';
import { fetchAllGenres, fetchMovieGenresMap, fetchMoviesByIds } from '@/src/features/movies/api';
import { isSupabaseConfigured } from '@/src/lib/supabase';
import { useWatchlist } from '@/src/hooks/useWatchlist';
import { MovieCard } from '@/src/components/MovieCard';
import { GridSkeleton } from '@/src/components/Skeletons';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Seo } from '@/src/components/ui/Seo';

export function WatchlistPage() {
  const supabaseReady = isSupabaseConfigured();
  const {
    watchlist,
    watched,
    isWatched,
    removeFromWatchlist,
    toggleWatched,
    exportJson,
    importJson,
  } = useWatchlist();

  const [statusFilter, setStatusFilter] = useState<'all' | 'unwatched' | 'watched'>('all');
  const [genreFilter, setGenreFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<'added' | 'title'>('added');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const ids = useMemo(() => watchlist.map((w) => w.movieId), [watchlist]);

  const { data: movies = [], isLoading } = useQuery({
    queryKey: ['watchlist-movies', ids],
    queryFn: () => fetchMoviesByIds(ids),
    enabled: supabaseReady && ids.length > 0,
    staleTime: 1000 * 60 * 2,
  });

  const { data: genreMap = {} } = useQuery({
    queryKey: ['watchlist-genres-map', ids],
    queryFn: () => fetchMovieGenresMap(ids),
    enabled: supabaseReady && ids.length > 0,
    staleTime: 1000 * 60 * 5,
  });

  const { data: genres = [] } = useQuery({
    queryKey: ['genres'],
    queryFn: fetchAllGenres,
    enabled: supabaseReady,
    staleTime: 1000 * 60 * 15,
  });

  const addedAtMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const item of watchlist) {
      map.set(item.movieId, item.addedAt);
    }
    return map;
  }, [watchlist]);

  const filteredMovies = useMemo(() => {
    let list = [...movies];

    if (statusFilter === 'watched') {
      list = list.filter((m) => isWatched(m.id));
    } else if (statusFilter === 'unwatched') {
      list = list.filter((m) => !isWatched(m.id));
    }

    if (genreFilter) {
      const gId = Number.parseInt(genreFilter, 10);
      list = list.filter((m) => (genreMap[m.id] || []).includes(gId));
    }

    if (sortBy === 'title') {
      list.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      list.sort((a, b) => {
        const da = addedAtMap.get(a.id) || '';
        const db = addedAtMap.get(b.id) || '';
        return db.localeCompare(da);
      });
    }

    return list;
  }, [movies, statusFilter, genreFilter, sortBy, isWatched, genreMap, addedAtMap]);

  const handleExport = () => {
    const json = exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reel-watchlist-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const result = importJson(text);
      setImportFeedback(
        `Imported ${result.watchlistCount} watchlist and ${result.watchedCount} watched items.`
      );
      setTimeout(() => setImportFeedback(null), 4000);
    } catch {
      setImportFeedback('Invalid JSON file. Please export a valid Reel watchlist file.');
    }
  };

  return (
    <>
      <Seo title="Watchlist" description="Your personal saved movies and watched history stored locally in your browser." />

      <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Watchlist
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)] tabular-nums">
              {watchlist.length} saved · {watched.length} watched · Synced locally across tabs
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              disabled={watchlist.length === 0 && watched.length === 0}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-40 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] whitespace-nowrap"
            >
              <Upload className="h-4 w-4" />
              <span>Import JSON</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                handleImportFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        {importFeedback && (
          <div
            role="status"
            className="mt-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-sm text-[var(--accent)]"
          >
            {importFeedback}
          </div>
        )}

        {watchlist.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              icon={<Bookmark className="h-6 w-6" />}
              title="Your watchlist is empty"
              description="Save films as you browse to keep track of what you want to watch next. Everything stays private in your browser."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Link
                    to="/"
                    className="inline-flex min-h-[44px] items-center rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white"
                  >
                    Explore Movies
                  </Link>
                  <Link
                    to="/search"
                    className="inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)]"
                  >
                    Search Catalog
                  </Link>
                </div>
              }
            />
          </div>
        ) : (
          <>
            {/* Filter & Sort Controls */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="inline-flex self-start rounded-xl bg-[var(--bg-elevated)] p-1">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'unwatched', label: 'To Watch' },
                    { id: 'watched', label: 'Watched' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStatusFilter(item.id)}
                    className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      statusFilter === item.id
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {genres.length > 0 && (
                  <select
                    aria-label="Filter by genre"
                    value={genreFilter}
                    onChange={(e) => setGenreFilter(e.target.value)}
                    className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
                  >
                    <option value="">All genres</option>
                    {genres.map((g) => (
                      <option key={g.id} value={String(g.id)}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                )}

                <select
                  aria-label="Sort watchlist"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'added' | 'title')}
                  className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
                >
                  <option value="added">Sort: Date Added</option>
                  <option value="title">Sort: Title (A–Z)</option>
                </select>
              </div>
            </div>

            <div className="mt-6">
              {!supabaseReady ? (
                <EmptyState
                  title="Connect Supabase to view saved titles"
                  description={`You have ${watchlist.length} saved movie IDs in localStorage. Configure Supabase in Admin Settings to display posters and titles.`}
                />
              ) : isLoading ? (
                <GridSkeleton count={6} />
              ) : filteredMovies.length === 0 ? (
                <EmptyState
                  title="No movies match this filter"
                  description="Try switching back to All or clearing the genre filter."
                />
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {filteredMovies.map((movie) => {
                    const watchedFlag = isWatched(movie.id);
                    return (
                      <div key={movie.id} className="flex flex-col">
                        <MovieCard movie={movie} />
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleWatched(movie.id)}
                            className={`flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                              watchedFlag
                                ? 'border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent)]'
                                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {watchedFlag ? <Check className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            <span>{watchedFlag ? 'Watched' : 'Mark'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromWatchlist(movie.id)}
                            aria-label={`Remove ${movie.title} from watchlist`}
                            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
