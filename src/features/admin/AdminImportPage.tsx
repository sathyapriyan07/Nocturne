import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  Check,
  CheckCircle2,
  Download,
  Film,
  Image as ImageIcon,
  KeyRound,
  Search,
  Sparkles,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { getSupabaseClient } from '@/src/lib/supabase';
import {
  fetchTmdbList,
  fetchTmdbMovieArtwork,
  getTmdbMovieSummary,
  getTmdbToken,
  importMovieById,
  parseTmdbMovieInput,
  searchTmdbMovies,
  setTmdbToken,
  testTmdbConnection,
  type TmdbImageItem,
  type TmdbListKind,
  type TmdbMovieArtwork,
  type TmdbMovieSearchItem,
} from '@/src/lib/tmdb';
import { tmdbImageUrl } from '@/src/lib/image';
import { formatYear } from '@/src/lib/format';
import { extractYouTubeId } from '@/src/lib/youtube';
import { Seo } from '@/src/components/ui/Seo';

interface ImportLogEntry {
  movieId: number;
  title: string;
  status: 'success' | 'error';
  message: string;
}

interface ArtworkOverride {
  posterPath?: string | null;
  backdropPath?: string | null;
  logoPath?: string | null;
  trailerUrl?: string | null;
}

export function AdminImportPage() {
  const queryClient = useQueryClient();
  const [hasToken, setHasToken] = useState(() => Boolean(getTmdbToken()));
  const [inlineKey, setInlineKey] = useState('');
  const [savingKey, setSavingKey] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);

  const [mode, setMode] = useState<'search' | 'id' | 'bulk'>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [idInput, setIdInput] = useState('');
  const [bulkKind, setBulkKind] = useState<TmdbListKind>('popular');
  const [pageStart, setPageStart] = useState(1);
  const [pageEnd, setPageEnd] = useState(2);

  const [results, setResults] = useState<TmdbMovieSearchItem[]>([]);
  const [existingIds, setExistingIds] = useState<Set<number>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Selective import toggles
  const [importVideos, setImportVideos] = useState(true);
  const [importPhotos, setImportPhotos] = useState(true);
  const [importLogo, setImportLogo] = useState(true);
  const [enrichPeople, setEnrichPeople] = useState(false);

  // Per-movie chosen poster / backdrop / logo overrides
  const [artworkOverrides, setArtworkOverrides] = useState<Record<number, ArtworkOverride>>({});

  // Import confirmation modal
  const [showImportModal, setShowImportModal] = useState(false);

  // Artwork & trailer picker modal state
  const [pickerMovie, setPickerMovie] = useState<TmdbMovieSearchItem | null>(null);
  const [pickerTab, setPickerTab] = useState<'posters' | 'backdrops' | 'logos' | 'trailer'>('posters');
  const [artworkCache, setArtworkCache] = useState<Record<number, TmdbMovieArtwork>>({});
  const [artworkLoading, setArtworkLoading] = useState(false);
  const [artworkError, setArtworkError] = useState<string | null>(null);

  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, currentTitle: '' });
  const [logs, setLogs] = useState<ImportLogEntry[]>([]);

  const handleSaveInlineKey = async (e: FormEvent) => {
    e.preventDefault();
    setKeyError(null);
    setSavingKey(true);
    try {
      await testTmdbConnection(inlineKey);
      setTmdbToken(inlineKey);
      setHasToken(true);
      setInlineKey('');
    } catch (err) {
      setKeyError(err instanceof Error ? err.message : 'Invalid TMDB API key.');
    } finally {
      setSavingKey(false);
    }
  };

  const checkExistingInSupabase = async (items: TmdbMovieSearchItem[]) => {
    const supabase = getSupabaseClient();
    if (!supabase || items.length === 0) {
      setExistingIds(new Set());
      return;
    }
    const ids = items.map((m) => m.id);
    const { data } = await supabase.from('movies').select('id').in('id', ids);
    setExistingIds(new Set((data || []).map((r) => r.id)));
  };

  const handleSearchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setFetching(true);
    setFetchError(null);
    try {
      const res = await searchTmdbMovies(searchQuery.trim(), 1);
      setResults(res.results);
      setSelectedIds(new Set());
      void checkExistingInSupabase(res.results);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setFetching(false);
    }
  };

  const handleIdLookup = async (e: FormEvent) => {
    e.preventDefault();
    const id = parseTmdbMovieInput(idInput);
    if (!id) {
      setFetchError('Enter a valid TMDB movie ID (e.g. 27205) or TMDB movie URL.');
      return;
    }
    setFetching(true);
    setFetchError(null);
    try {
      const movie = await getTmdbMovieSummary(id);
      setResults([movie]);
      setSelectedIds(new Set([movie.id]));
      void checkExistingInSupabase([movie]);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Movie lookup failed.');
    } finally {
      setFetching(false);
    }
  };

  const handleBulkFetch = async (e: FormEvent) => {
    e.preventDefault();
    const start = Math.max(1, Math.min(pageStart, 20));
    const end = Math.max(start, Math.min(pageEnd, start + 4));
    setFetching(true);
    setFetchError(null);
    try {
      const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);
      const responses = await Promise.all(pages.map((p) => fetchTmdbList(bulkKind, p)));
      const dedup = new Map<number, TmdbMovieSearchItem>();
      for (const res of responses) {
        for (const item of res.results) {
          if (!dedup.has(item.id)) dedup.set(item.id, item);
        }
      }
      const list = Array.from(dedup.values());
      setResults(list);
      setSelectedIds(new Set());
      void checkExistingInSupabase(list);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Bulk fetch failed.');
    } finally {
      setFetching(false);
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllNew = () => {
    const next = new Set<number>();
    for (const item of results) {
      if (!existingIds.has(item.id)) next.add(item.id);
    }
    setSelectedIds(next);
  };

  const selectAll = () => {
    setSelectedIds(new Set(results.map((r) => r.id)));
  };

  const selectedItems = useMemo(
    () => results.filter((r) => selectedIds.has(r.id)),
    [results, selectedIds]
  );

  const openArtworkPicker = async (
    movie: TmdbMovieSearchItem,
    initialTab: 'posters' | 'backdrops' | 'logos' | 'trailer' = 'posters'
  ) => {
    setPickerMovie(movie);
    setPickerTab(initialTab);
    setArtworkError(null);

    if (artworkCache[movie.id]) return;

    setArtworkLoading(true);
    try {
      const artwork = await fetchTmdbMovieArtwork(movie.id);
      setArtworkCache((prev) => ({ ...prev, [movie.id]: artwork }));
    } catch (err) {
      setArtworkError(err instanceof Error ? err.message : 'Failed to load artwork from TMDB.');
    } finally {
      setArtworkLoading(false);
    }
  };

  const setMovieArtworkField = (
    movieId: number,
    field: keyof ArtworkOverride,
    value: string | null | undefined
  ) => {
    setArtworkOverrides((prev) => {
      const current = { ...(prev[movieId] || {}) };
      if (value === undefined) {
        delete current[field];
      } else {
        current[field] = value;
      }
      return { ...prev, [movieId]: current };
    });
  };

  const handleImportQueue = async () => {
    if (selectedItems.length === 0 || importing) return;
    setShowImportModal(false);
    setImporting(true);
    setLogs([]);
    setProgress({ done: 0, total: selectedItems.length, currentTitle: selectedItems[0].title });

    const newlyImported = new Set(existingIds);

    for (let i = 0; i < selectedItems.length; i++) {
      const item = selectedItems[i];
      const override = artworkOverrides[item.id] || {};
      setProgress({ done: i, total: selectedItems.length, currentTitle: item.title });
      try {
        const res = await importMovieById(item.id, {
          enrichPeople,
          importVideos,
          importPhotos,
          importLogo,
          posterPath: override.posterPath,
          backdropPath: override.backdropPath,
          logoPath: override.logoPath,
          trailerUrl: override.trailerUrl,
        });
        newlyImported.add(item.id);
        setLogs((prev) => [
          {
            movieId: item.id,
            title: res.title,
            status: 'success',
            message: `Imported (${res.peopleCount} cast & crew)`,
          },
          ...prev,
        ]);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : typeof err === 'object' && err !== null && 'message' in err
              ? String((err as { message: unknown }).message)
              : 'Import failed';
        setLogs((prev) => [
          {
            movieId: item.id,
            title: item.title,
            status: 'error',
            message: msg,
          },
          ...prev,
        ]);
      }
    }

    setExistingIds(newlyImported);
    setProgress((p) => ({ ...p, done: selectedItems.length, currentTitle: 'Complete' }));
    setImporting(false);
    queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    queryClient.invalidateQueries({ queryKey: ['home-catalog'] });
    queryClient.invalidateQueries({ queryKey: ['movie'] });
  };

  const activeArtwork = pickerMovie ? artworkCache[pickerMovie.id] : undefined;
  const activeOverride = pickerMovie ? artworkOverrides[pickerMovie.id] || {} : {};

  return (
    <>
      <Seo title="TMDB Import" />

      <div className="space-y-6">
        {!hasToken && (
          <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-subtle)] text-[var(--accent)]">
                <KeyRound className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  Enter your TMDB API Key
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  Paste your TMDB v3 API Key or v4 Read Access Token below. It is saved only in this browser&apos;s
                  localStorage (no Supabase Edge Functions) and can also be updated in{' '}
                  <Link to="/admin/settings" className="font-semibold text-[var(--accent)] hover:underline">
                    Settings
                  </Link>
                  .
                </p>
                <form onSubmit={handleSaveInlineKey} className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <input
                    type="password"
                    required
                    value={inlineKey}
                    onChange={(e) => setInlineKey(e.target.value)}
                    placeholder="Paste your TMDB API Key or Read Access Token…"
                    className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm font-mono text-[var(--text-primary)]"
                  />
                  <button
                    type="submit"
                    disabled={savingKey}
                    className="min-h-[44px] rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 whitespace-nowrap"
                  >
                    {savingKey ? 'Verifying…' : 'Verify & Save Key'}
                  </button>
                </form>
                {keyError && <p className="mt-2 text-xs font-medium text-red-500">{keyError}</p>}
              </div>
            </div>
          </div>
        )}

        {/* Mode Switch */}
        <div className="inline-flex rounded-xl bg-[var(--bg-elevated)] p-1">
          {(
            [
              { id: 'search', label: 'Search Title' },
              { id: 'id', label: 'TMDB ID / URL' },
              { id: 'bulk', label: 'Bulk Lists' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === tab.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Lookup Forms */}
        <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
          {mode === 'search' && (
            <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search TMDB by movie title (e.g. Inception)…"
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] pl-10 pr-4 text-sm text-[var(--text-primary)]"
                />
              </div>
              <button
                type="submit"
                disabled={fetching || !hasToken}
                className="min-h-[44px] rounded-xl bg-[var(--accent)] px-6 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 whitespace-nowrap"
              >
                {fetching ? 'Searching…' : 'Search TMDB'}
              </button>
            </form>
          )}

          {mode === 'id' && (
            <form onSubmit={handleIdLookup} className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={idInput}
                onChange={(e) => setIdInput(e.target.value)}
                placeholder="Paste TMDB ID (27205) or URL (https://www.themoviedb.org/movie/27205-inception)"
                className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 text-sm text-[var(--text-primary)]"
              />
              <button
                type="submit"
                disabled={fetching || !hasToken}
                className="min-h-[44px] rounded-xl bg-[var(--accent)] px-6 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 whitespace-nowrap"
              >
                {fetching ? 'Looking up…' : 'Lookup Movie'}
              </button>
            </form>
          )}

          {mode === 'bulk' && (
            <form onSubmit={handleBulkFetch} className="flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor="bulk-list" className="block text-xs font-medium text-[var(--text-secondary)]">
                  List
                </label>
                <select
                  id="bulk-list"
                  value={bulkKind}
                  onChange={(e) => setBulkKind(e.target.value as TmdbListKind)}
                  className="mt-1 min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
                >
                  <option value="popular">Popular</option>
                  <option value="top_rated">Top Rated</option>
                  <option value="now_playing">Now Playing</option>
                  <option value="upcoming">Upcoming</option>
                  <option value="trending">Trending (Weekly)</option>
                </select>
              </div>
              <div>
                <label htmlFor="page-start" className="block text-xs font-medium text-[var(--text-secondary)]">
                  From page
                </label>
                <input
                  id="page-start"
                  type="number"
                  min={1}
                  max={20}
                  value={pageStart}
                  onChange={(e) => setPageStart(Number(e.target.value) || 1)}
                  className="mt-1 min-h-[44px] w-24 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="page-end" className="block text-xs font-medium text-[var(--text-secondary)]">
                  To page (max +4)
                </label>
                <input
                  id="page-end"
                  type="number"
                  min={1}
                  max={20}
                  value={pageEnd}
                  onChange={(e) => setPageEnd(Number(e.target.value) || 1)}
                  className="mt-1 min-h-[44px] w-24 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)] tabular-nums"
                />
              </div>
              <button
                type="submit"
                disabled={fetching || !hasToken}
                className="min-h-[44px] rounded-xl bg-[var(--accent)] px-6 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 whitespace-nowrap"
              >
                {fetching ? 'Fetching…' : 'Fetch List'}
              </button>
            </form>
          )}

          {fetchError && <p className="mt-3 text-xs font-medium text-red-500">{fetchError}</p>}
        </div>

        {/* Queue Progress & Logs */}
        {(importing || logs.length > 0) && (
          <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-[var(--text-primary)]">
                {importing ? `Importing: ${progress.currentTitle}` : 'Import Complete'}
              </span>
              <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                {progress.done} / {progress.total}
              </span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-200"
                style={{
                  width: `${progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0}%`,
                }}
              />
            </div>

            {logs.length > 0 && (
              <div className="mt-4 max-h-48 space-y-1.5 overflow-y-auto text-xs">
                {logs.map((entry, idx) => (
                  <div key={`${entry.movieId}-${idx}`} className="flex items-center gap-2">
                    {entry.status === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-red-500" />
                    )}
                    <span className="font-medium text-[var(--text-primary)]">{entry.title}</span>
                    <span className="text-[var(--text-secondary)]">— {entry.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Results Grid & Action Bar */}
        {results.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={selectAllNew}
                  className="min-h-[38px] rounded-xl border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  Select new only
                </button>
                <button
                  type="button"
                  onClick={selectAll}
                  className="min-h-[38px] rounded-xl border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                >
                  Select all ({results.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Clear
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={importVideos}
                    onChange={(e) => setImportVideos(e.target.checked)}
                    className="h-4 w-4 rounded"
                  />
                  <span>Videos</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={importPhotos}
                    onChange={(e) => setImportPhotos(e.target.checked)}
                    className="h-4 w-4 rounded"
                  />
                  <span>Photos</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={importLogo}
                    onChange={(e) => setImportLogo(e.target.checked)}
                    className="h-4 w-4 rounded"
                  />
                  <span>Title logo</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={enrichPeople}
                    onChange={(e) => setEnrichPeople(e.target.checked)}
                    className="h-4 w-4 rounded"
                  />
                  <span>Cast bios</span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowImportModal(true)}
                  disabled={selectedIds.size === 0 || importing}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 whitespace-nowrap"
                >
                  <Download className="h-4 w-4" />
                  <span>Import Selected ({selectedIds.size})</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((item) => {
                const isSelected = selectedIds.has(item.id);
                const alreadyImported = existingIds.has(item.id);
                const override = artworkOverrides[item.id];
                const effectivePoster =
                  override?.posterPath !== undefined ? override.posterPath : item.poster_path;
                const poster = tmdbImageUrl(effectivePoster, 'w185');
                const year = formatYear(item.release_date);
                const hasCustomArtwork = Boolean(
                  override &&
                    (override.posterPath !== undefined ||
                      override.backdropPath !== undefined ||
                      override.logoPath !== undefined ||
                      Boolean(override.trailerUrl?.trim()))
                );

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between gap-2.5 rounded-2xl border p-3 transition-colors ${
                      isSelected
                        ? 'border-[var(--accent)] bg-[var(--accent-subtle)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <label className="flex cursor-pointer gap-3.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(item.id)}
                        className="mt-1 h-4 w-4 shrink-0"
                      />
                      <div className="h-24 w-16 shrink-0 overflow-hidden rounded-xl bg-[var(--bg-elevated)]">
                        {poster && (
                          <img
                            src={poster}
                            alt={item.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm font-semibold text-[var(--text-primary)]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
                          {year || 'TBA'} · TMDB #{item.id}
                          {item.vote_average ? ` · ★ ${item.vote_average.toFixed(1)}` : ''}
                        </p>
                        {alreadyImported && (
                          <p className="mt-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                            Already imported
                          </p>
                        )}
                        {item.overview && (
                          <p className="mt-1 line-clamp-2 text-xs text-[var(--text-tertiary)]">
                            {item.overview}
                          </p>
                        )}
                      </div>
                    </label>

                    <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-2">
                      <span className="text-[11px] text-[var(--text-tertiary)]">
                        {hasCustomArtwork ? 'Custom poster / backdrop / logo' : 'Default TMDB artwork'}
                      </span>
                      <button
                        type="button"
                        onClick={() => openArtworkPicker(item, 'posters')}
                        className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                        <span>Select Artwork</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Pre-Import Options Confirmation Modal */}
      {showImportModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowImportModal(false)}
        >
          <div
            className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  Import {selectedItems.length} {selectedItems.length === 1 ? 'Movie' : 'Movies'}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Choose which media to include and customize poster, backdrop, or title logo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                aria-label="Close modal"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                  What to import
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
                    <input
                      type="checkbox"
                      checked={importVideos}
                      onChange={(e) => setImportVideos(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded"
                    />
                    <div className="min-w-0">
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
                        <Video className="h-3.5 w-3.5 text-[var(--accent)]" />
                        Videos &amp; Trailers
                      </span>
                      <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">
                        YouTube trailers, teasers &amp; clips
                      </span>
                    </div>
                  </label>

                  <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
                    <input
                      type="checkbox"
                      checked={importPhotos}
                      onChange={(e) => setImportPhotos(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded"
                    />
                    <div className="min-w-0">
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
                        <ImageIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
                        Photos Gallery
                      </span>
                      <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">
                        Stills, backdrops &amp; alt posters
                      </span>
                    </div>
                  </label>

                  <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
                    <input
                      type="checkbox"
                      checked={importLogo}
                      onChange={(e) => setImportLogo(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded"
                    />
                    <div className="min-w-0">
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
                        <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                        Title Logo
                      </span>
                      <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">
                        Official transparent title graphic
                      </span>
                    </div>
                  </label>

                  <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5">
                    <input
                      type="checkbox"
                      checked={enrichPeople}
                      onChange={(e) => setEnrichPeople(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded"
                    />
                    <div className="min-w-0">
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
                        <Film className="h-3.5 w-3.5 text-[var(--accent)]" />
                        Cast Biographies
                      </span>
                      <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">
                        Fetch bio &amp; birthday for cast
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                  Selected films &amp; artwork
                </h3>
                <div className="mt-3 max-h-60 space-y-2 overflow-y-auto pr-1">
                  {selectedItems.map((item) => {
                    const ov = artworkOverrides[item.id] || {};
                    const poster = tmdbImageUrl(
                      ov.posterPath !== undefined ? ov.posterPath : item.poster_path,
                      'w92'
                    );
                    const tags: string[] = [];
                    if (ov.posterPath !== undefined) tags.push('Poster');
                    if (ov.backdropPath !== undefined) tags.push('Backdrop');
                    if (ov.logoPath !== undefined) tags.push(ov.logoPath === null ? 'No Logo' : 'Logo');
                    if (ov.trailerUrl?.trim()) tags.push('Trailer');

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="h-12 w-8 shrink-0 overflow-hidden rounded-lg bg-[var(--bg-surface)]">
                            {poster && (
                              <img
                                src={poster}
                                alt={item.title}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                              {item.title}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)]">
                              {tags.length > 0 ? `Custom: ${tags.join(', ')}` : 'Auto-picked artwork'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openArtworkPicker(item, 'posters')}
                          className="shrink-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                        >
                          Poster / Backdrop / Logo
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[var(--border-hairline)] px-6 py-4">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="min-h-[44px] rounded-xl px-4 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImportQueue}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                <Download className="h-4 w-4" />
                <span>Start Import ({selectedItems.length})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Artwork Picker Modal (Poster / Backdrop / Title Logo) */}
      {pickerMovie && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          onClick={() => setPickerMovie(null)}
        >
          <div
            className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  Select Artwork — {pickerMovie.title}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Pick the exact poster, backdrop, and title logo to save when importing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerMovie(null)}
                aria-label="Close artwork picker"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-6 py-3">
              <div className="inline-flex flex-wrap rounded-xl bg-[var(--bg-elevated)] p-1">
                {(
                  [
                    {
                      id: 'posters',
                      label: `Posters${activeArtwork ? ` (${activeArtwork.posters.length})` : ''}`,
                    },
                    {
                      id: 'backdrops',
                      label: `Backdrops${activeArtwork ? ` (${activeArtwork.backdrops.length})` : ''}`,
                    },
                    {
                      id: 'logos',
                      label: `Title Logos${activeArtwork ? ` (${activeArtwork.logos.length})` : ''}`,
                    },
                    {
                      id: 'trailer',
                      label: 'Trailer Link',
                    },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPickerTab(t.id)}
                    className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      pickerTab === t.id
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  const field =
                    pickerTab === 'posters'
                      ? 'posterPath'
                      : pickerTab === 'backdrops'
                        ? 'backdropPath'
                        : pickerTab === 'logos'
                          ? 'logoPath'
                          : 'trailerUrl';
                  setMovieArtworkField(pickerMovie.id, field, undefined);
                }}
                className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)]"
              >
                {pickerTab === 'trailer'
                  ? 'Clear trailer link'
                  : `Reset ${pickerTab === 'posters' ? 'poster' : pickerTab === 'backdrops' ? 'backdrop' : 'logo'} to Auto`}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {pickerTab === 'trailer' && (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="import-trailer-url"
                      className="block text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      Custom YouTube Trailer URL or Video ID
                    </label>
                    <input
                      id="import-trailer-url"
                      type="text"
                      value={activeOverride.trailerUrl || ''}
                      onChange={(e) =>
                        setMovieArtworkField(
                          pickerMovie.id,
                          'trailerUrl',
                          e.target.value ? e.target.value : undefined
                        )
                      }
                      placeholder="https://www.youtube.com/watch?v=..."
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text-primary)]"
                    />
                    <p className="mt-1.5 text-xs text-[var(--text-tertiary)]">
                      Optional. Overrides TMDB&apos;s trailer as the primary YouTube embed on the movie detail page hero.
                    </p>
                  </div>

                  {activeOverride.trailerUrl?.trim() && (() => {
                    const ytId = extractYouTubeId(activeOverride.trailerUrl);
                    if (!ytId) {
                      return (
                        <p className="text-xs font-medium text-red-500">
                          Please enter a valid YouTube link (youtube.com or youtu.be) or 11-character video ID.
                        </p>
                      );
                    }
                    return (
                      <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-black">
                        <div className="aspect-video w-full max-w-md">
                          <img
                            src={`https://i.ytimg.com/vi/${encodeURIComponent(ytId)}/hqdefault.jpg`}
                            alt={`${pickerMovie.title} trailer preview`}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {pickerTab !== 'trailer' && artworkLoading && (
                <div className="py-12 text-center text-sm text-[var(--text-secondary)]">
                  Loading artwork options from TMDB…
                </div>
              )}

              {pickerTab !== 'trailer' && artworkError && (
                <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-500">
                  {artworkError}
                </div>
              )}

              {pickerTab !== 'trailer' && !artworkLoading && !artworkError && activeArtwork && (
                <>
                  {pickerTab === 'posters' && (
                    <ArtworkGrid
                      items={activeArtwork.posters}
                      selectedPath={
                        activeOverride.posterPath !== undefined
                          ? activeOverride.posterPath
                          : pickerMovie.poster_path
                      }
                      size="w342"
                      aspectClass="aspect-[2/3]"
                      gridClass="grid-cols-2 sm:grid-cols-4 md:grid-cols-5"
                      onSelect={(path) => setMovieArtworkField(pickerMovie.id, 'posterPath', path)}
                    />
                  )}

                  {pickerTab === 'backdrops' && (
                    <ArtworkGrid
                      items={activeArtwork.backdrops}
                      selectedPath={
                        activeOverride.backdropPath !== undefined
                          ? activeOverride.backdropPath
                          : pickerMovie.backdrop_path
                      }
                      size="w780"
                      aspectClass="aspect-video"
                      gridClass="grid-cols-1 sm:grid-cols-2 md:grid-cols-3"
                      onSelect={(path) => setMovieArtworkField(pickerMovie.id, 'backdropPath', path)}
                    />
                  )}

                  {pickerTab === 'logos' && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setMovieArtworkField(pickerMovie.id, 'logoPath', undefined)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                            activeOverride.logoPath === undefined
                              ? 'border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent)]'
                              : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                          }`}
                        >
                          Auto-pick best logo
                        </button>
                        <button
                          type="button"
                          onClick={() => setMovieArtworkField(pickerMovie.id, 'logoPath', null)}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                            activeOverride.logoPath === null
                              ? 'border-[var(--accent)] bg-[var(--accent-subtle)] text-[var(--accent)]'
                              : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                          }`}
                        >
                          No title logo
                        </button>
                      </div>

                      <ArtworkGrid
                        items={activeArtwork.logos}
                        selectedPath={activeOverride.logoPath}
                        size="w500"
                        aspectClass="aspect-[16/7]"
                        gridClass="grid-cols-1 sm:grid-cols-2 md:grid-cols-3"
                        darkSurface
                        onSelect={(path) => setMovieArtworkField(pickerMovie.id, 'logoPath', path)}
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center justify-end border-t border-[var(--border-hairline)] px-6 py-4">
              <button
                type="button"
                onClick={() => setPickerMovie(null)}
                className="min-h-[44px] rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

interface ArtworkGridProps {
  items: TmdbImageItem[];
  selectedPath?: string | null;
  size: 'w342' | 'w500' | 'w780';
  aspectClass: string;
  gridClass: string;
  darkSurface?: boolean;
  onSelect: (path: string) => void;
}

function ArtworkGrid({
  items,
  selectedPath,
  size,
  aspectClass,
  gridClass,
  darkSurface = false,
  onSelect,
}: ArtworkGridProps) {
  if (items.length === 0) {
    return <p className="py-8 text-center text-sm text-[var(--text-secondary)]">No options found on TMDB.</p>;
  }

  return (
    <div className={`grid gap-3 ${gridClass}`}>
      {items.slice(0, 30).map((img) => {
        const url = tmdbImageUrl(img.file_path, size);
        if (!url) return null;
        const active = selectedPath === img.file_path;

        return (
          <button
            key={img.file_path}
            type="button"
            onClick={() => onSelect(img.file_path)}
            className={`group relative overflow-hidden rounded-2xl border-2 text-left transition-all ${
              active
                ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/30'
                : 'border-transparent hover:border-[var(--border-hairline)]'
            }`}
          >
            <div
              className={`${aspectClass} w-full overflow-hidden ${
                darkSurface ? 'bg-zinc-900 p-4 flex items-center justify-center' : 'bg-[var(--bg-elevated)]'
              }`}
            >
              <img
                src={url}
                alt="TMDB artwork option"
                loading="lazy"
                referrerPolicy="no-referrer"
                className={darkSurface ? 'max-h-full max-w-full object-contain' : 'h-full w-full object-cover'}
              />
            </div>

            {active && (
              <div className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-md">
                <Check className="h-3.5 w-3.5" />
              </div>
            )}

            <div className="bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
              {img.width}×{img.height}
              {img.iso_639_1 ? ` · ${img.iso_639_1.toUpperCase()}` : ''}
            </div>
          </button>
        );
      })}
    </div>
  );
}
