import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Search, Sparkles, User, X } from 'lucide-react';
import { getSupabaseClient } from '@/src/lib/supabase';
import { enrichPersonById, getTmdbToken } from '@/src/lib/tmdb';
import { tmdbImageUrl } from '@/src/lib/image';
import { useDebounce } from '@/src/hooks/useDebounce';
import { Seo } from '@/src/components/ui/Seo';
import type { PersonRow } from '@/src/types/database';

const PAGE_SIZE = 25;

export function AdminPeoplePage() {
  const queryClient = useQueryClient();
  const hasToken = Boolean(getTmdbToken());
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<PersonRow | null>(null);
  const [enrichProgress, setEnrichProgress] = useState<{ running: boolean; done: number; total: number }>({
    running: false,
    done: 0,
    total: 0,
  });

  const debouncedSearch = useDebounce(search, 250);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-people', debouncedSearch, page],
    queryFn: async () => {
      const supabase = getSupabaseClient();
      if (!supabase) return { rows: [], total: 0 };

      let query = supabase
        .from('people')
        .select('*', { count: 'exact' })
        .order('popularity', { ascending: false, nullsFirst: false })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

      if (debouncedSearch.trim()) {
        query = query.ilike('name', `%${debouncedSearch.trim()}%`);
      }

      const { data: rows, count, error } = await query;
      if (error) throw error;
      return { rows: (rows || []) as PersonRow[], total: count ?? 0 };
    },
    staleTime: 1000 * 15,
  });

  const rows = data?.rows || [];
  const total = data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const toggleHidden = async (person: PersonRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.from('people').update({ is_hidden: !person.is_hidden }).eq('id', person.id);
    await refetch();
    queryClient.invalidateQueries({ queryKey: ['person', person.id] });
  };

  const handleSavePerson = async (e: FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase || !editing) return;
    await supabase
      .from('people')
      .update({
        name: editing.name,
        biography: editing.biography,
        profile_path: editing.profile_path,
        known_for_department: editing.known_for_department,
        is_hidden: editing.is_hidden,
      })
      .eq('id', editing.id);
    setEditing(null);
    await refetch();
    queryClient.invalidateQueries({ queryKey: ['person', editing.id] });
  };

  const handleEnrichMissing = async () => {
    const supabase = getSupabaseClient();
    if (!supabase || enrichProgress.running || !hasToken) return;
    const { data: missing } = await supabase
      .from('people')
      .select('id')
      .is('biography', null)
      .order('popularity', { ascending: false, nullsFirst: false })
      .limit(40);

    const list = missing || [];
    if (list.length === 0) return;

    setEnrichProgress({ running: true, done: 0, total: list.length });
    for (let i = 0; i < list.length; i++) {
      try {
        await enrichPersonById(list[i].id);
      } catch {
        // continue batch
      }
      setEnrichProgress({ running: true, done: i + 1, total: list.length });
    }
    setEnrichProgress({ running: false, done: list.length, total: list.length });
    await refetch();
  };

  return (
    <>
      <Seo title="Manage People" />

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
              placeholder="Search people by name…"
              className="min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-10 pr-4 text-sm text-[var(--text-primary)]"
            />
          </div>

          <button
            type="button"
            disabled={!hasToken || enrichProgress.running}
            onClick={handleEnrichMissing}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {enrichProgress.running
                ? `Enriching ${enrichProgress.done}/${enrichProgress.total}…`
                : 'Enrich Missing Biographies'}
            </span>
          </button>
        </div>

        <div className="overflow-x-auto rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-secondary)]">
                <th className="p-4">Person</th>
                <th className="p-4">Department</th>
                <th className="p-4">Bio</th>
                <th className="p-4">Visibility</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-sm text-[var(--text-secondary)]">
                    Loading people…
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-sm text-[var(--text-secondary)]">
                    No people found.
                  </td>
                </tr>
              ) : (
                rows.map((p) => {
                  const thumb = tmdbImageUrl(p.profile_path, 'w185');
                  return (
                    <tr key={p.id} className="hover:bg-[var(--bg-elevated)]/50">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={p.name}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[var(--text-tertiary)]">
                                <User className="h-5 w-5" />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-[var(--text-primary)]">{p.name}</p>
                            <p className="text-xs text-[var(--text-tertiary)] tabular-nums">ID #{p.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-[var(--text-secondary)]">{p.known_for_department || '—'}</td>
                      <td className="p-4 text-xs text-[var(--text-secondary)]">
                        {p.biography ? 'Complete' : 'Missing'}
                      </td>
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() => toggleHidden(p)}
                          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium whitespace-nowrap ${
                            p.is_hidden
                              ? 'bg-red-500/10 text-red-500'
                              : 'border border-[var(--border-hairline)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {p.is_hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          <span>{p.is_hidden ? 'Hidden' : 'Public'}</span>
                        </button>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          type="button"
                          onClick={() => setEditing(p)}
                          className="min-h-[38px] rounded-xl border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] tabular-nums">
          <span>
            {total.toLocaleString()} total people · Page {page + 1} of {totalPages}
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

      {/* Edit Person Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSavePerson}
            className="w-full max-w-lg space-y-4 rounded-3xl bg-[var(--bg-surface)] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Edit Person
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full hover:bg-[var(--bg-elevated)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">Name</label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">Department</label>
              <input
                type="text"
                value={editing.known_for_department || ''}
                onChange={(e) => setEditing({ ...editing, known_for_department: e.target.value })}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">Biography</label>
              <textarea
                rows={4}
                value={editing.biography || ''}
                onChange={(e) => setEditing({ ...editing, biography: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-white"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
