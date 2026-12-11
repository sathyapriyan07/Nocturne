import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, Eye, EyeOff, Search, Star, Trash2 } from 'lucide-react';
import { getSupabaseClient } from '@/src/lib/supabase';
import { tmdbImageUrl } from '@/src/lib/image';
import { formatYear } from '@/src/lib/format';
import { useDebounce } from '@/src/hooks/useDebounce';
import { Seo } from '@/src/components/ui/Seo';
import type { MovieRow } from '@/src/types/database';

const PAGE_SIZE = 25;

export function AdminMoviesPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);

  const debouncedSearch = useDebounce(search, 250);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-movies', debouncedSearch, page],
    queryFn: async () => {
      const supabase = getSupabaseClient();
      if (!supabase) return { rows: [], total: 0 };

      let query = supabase
        .from('movies')
        .select('id, slug, title, release_date, vote_average, popularity, poster_path, is_featured, is_hidden, imported_at', {
          count: 'exact',
        })
        .order('imported_at', { ascending: false })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

      if (debouncedSearch.trim()) {
        query = query.ilike('title', `%${debouncedSearch.trim()}%`);
      }

      const { data: rows, count, error } = await query;
      if (error) throw error;
      return { rows: (rows || []) as MovieRow[], total: count ?? 0 };
    },
    staleTime: 1000 * 15,
  });

  const rows = data?.rows || [];
  const total = data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const toggleSelect = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllVisible = () => {
    if (selected.size === rows.length && rows.length > 0) {
      setSelected(new Set());
    } else {
      setSelected(new Set(rows.map((r) => r.id)));
    }
  };

  const updateSingleFlag = async (id: number, patch: Partial<Pick<MovieRow, 'is_featured' | 'is_hidden'>>) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.from('movies').update(patch).eq('id', id);
    await refetch();
    queryClient.invalidateQueries({ queryKey: ['home-catalog'] });
    queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
  };

  const runBulkAction = async (action: 'feature' | 'unfeature' | 'hide' | 'unhide' | 'delete') => {
    const supabase = getSupabaseClient();
    if (!supabase || selected.size === 0) return;
    const ids = Array.from(selected);
    setBusy(true);
    try {
      if (action === 'delete') {
        await supabase.from('movies').delete().in('id', ids);
      } else if (action === 'feature') {
        await supabase.from('movies').update({ is_featured: true }).in('id', ids);
      } else if (action === 'unfeature') {
        await supabase.from('movies').update({ is_featured: false }).in('id', ids);
      } else if (action === 'hide') {
        await supabase.from('movies').update({ is_hidden: true }).in('id', ids);
      } else if (action === 'unhide') {
        await supabase.from('movies').update({ is_hidden: false }).in('id', ids);
      }
      setSelected(new Set());
      await refetch();
      queryClient.invalidateQueries({ queryKey: ['home-catalog'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Seo title="Manage Movies" />

      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Filter movies by title…"
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-10 pr-4 text-sm text-[var(--text-primary)]"
            />
          </div>

          <Link
            to="/admin/import"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] whitespace-nowrap"
          >
            + Import Movies
          </Link>
        </div>

        {selected.size > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
            <span className="px-2 text-xs font-semibold text-[var(--text-primary)] tabular-nums">
              {selected.size} selected
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => runBulkAction('feature')}
              className="min-h-[36px] rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium hover:bg-[var(--bg-elevated)]"
            >
              Feature
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => runBulkAction('unfeature')}
              className="min-h-[36px] rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium hover:bg-[var(--bg-elevated)]"
            >
              Unfeature
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => runBulkAction('hide')}
              className="min-h-[36px] rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium hover:bg-[var(--bg-elevated)]"
            >
              Hide
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => runBulkAction('unhide')}
              className="min-h-[36px] rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium hover:bg-[var(--bg-elevated)]"
            >
              Unhide
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => runBulkAction('delete')}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-500/30 px-3 text-xs font-medium text-red-500 hover:bg-red-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
          </div>
        )}

        <div className="overflow-x-auto rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-secondary)]">
                <th className="p-4 w-10">
                  <input
                    type="checkbox"
                    aria-label="Select all movies on page"
                    checked={rows.length > 0 && selected.size === rows.length}
                    onChange={toggleAllVisible}
                    className="h-4 w-4"
                  />
                </th>
                <th className="p-4">Movie</th>
                <th className="p-4">Year</th>
                <th className="p-4">Rating</th>
                <th className="p-4">Featured</th>
                <th className="p-4">Visibility</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-sm text-[var(--text-secondary)]">
                    Loading movies…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-sm text-[var(--text-secondary)]">
                    No movies found.
                  </td>
                </tr>
              ) : (
                rows.map((m) => {
                  const thumb = tmdbImageUrl(m.poster_path, 'w185');
                  return (
                    <tr key={m.id} className="hover:bg-[var(--bg-elevated)]/50">
                      <td className="p-4">
                        <input
                          type="checkbox"
                          checked={selected.has(m.id)}
                          onChange={() => toggleSelect(m.id)}
                          aria-label={`Select ${m.title}`}
                          className="h-4 w-4"
                        />
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-8 shrink-0 overflow-hidden rounded-lg bg-[var(--bg-elevated)]">
                            {thumb && (
                              <img
                                src={thumb}
                                alt={m.title}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            )}
                          </div>
                          <div>
                            <Link
                              to={`/admin/movies/${m.id}`}
                              className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                            >
                              {m.title}
                            </Link>
                            <p className="text-xs text-[var(--text-tertiary)] tabular-nums">ID #{m.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-[var(--text-secondary)] tabular-nums">
                        {formatYear(m.release_date) || '—'}
                      </td>
                      <td className="p-4 text-[var(--text-secondary)] tabular-nums">
                        {m.vote_average ? `★ ${m.vote_average.toFixed(1)}` : '—'}
                      </td>
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() => updateSingleFlag(m.id, { is_featured: !m.is_featured })}
                          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                            m.is_featured
                              ? 'bg-[var(--accent-subtle)] text-[var(--accent)]'
                              : 'border border-[var(--border-hairline)] text-[var(--text-secondary)]'
                          }`}
                        >
                          <Star className="h-3.5 w-3.5" />
                          <span>{m.is_featured ? 'Featured' : 'Standard'}</span>
                        </button>
                      </td>
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() => updateSingleFlag(m.id, { is_hidden: !m.is_hidden })}
                          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                            m.is_hidden
                              ? 'bg-red-500/10 text-red-500'
                              : 'border border-[var(--border-hairline)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {m.is_hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          <span>{m.is_hidden ? 'Hidden' : 'Public'}</span>
                        </button>
                      </td>
                      <td className="p-4 text-right">
                        <Link
                          to={`/admin/movies/${m.id}`}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] tabular-nums">
          <span>
            {total.toLocaleString()} total movies · Page {page + 1} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 font-medium text-[var(--text-primary)] disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 font-medium text-[var(--text-primary)] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
