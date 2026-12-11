import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Download } from 'lucide-react';
import { getSupabaseClient } from '@/src/lib/supabase';
import { fetchAllGenres } from '@/src/features/movies/api';
import { Seo } from '@/src/components/ui/Seo';
import type { GenreRow } from '@/src/types/database';

export function AdminGenresPage() {
  const queryClient = useQueryClient();
  const [exporting, setExporting] = useState(false);

  const { data: genres = [], isLoading, refetch } = useQuery({
    queryKey: ['admin-genres'],
    queryFn: fetchAllGenres,
    staleTime: 1000 * 30,
  });

  const toggleHome = async (genre: GenreRow) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.from('genres').update({ show_on_home: !genre.show_on_home }).eq('id', genre.id);
    await refetch();
    queryClient.invalidateQueries({ queryKey: ['home-catalog'] });
  };

  const moveOrder = async (index: number, direction: -1 | 1) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= genres.length) return;

    const current = genres[index];
    const swap = genres[targetIndex];

    await Promise.all([
      supabase.from('genres').update({ sort_order: targetIndex }).eq('id', current.id),
      supabase.from('genres').update({ sort_order: index }).eq('id', swap.id),
    ]);
    await refetch();
    queryClient.invalidateQueries({ queryKey: ['home-catalog'] });
  };

  const handleExportCatalog = async (format: 'json' | 'csv') => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    setExporting(true);
    try {
      const { data: movies } = await supabase
        .from('movies')
        .select('id, title, release_date, runtime, vote_average, popularity, is_featured, is_hidden')
        .order('popularity', { ascending: false });

      const rows = movies || [];
      let content = '';
      let mime = 'application/json';
      let ext = 'json';

      if (format === 'json') {
        content = JSON.stringify(rows, null, 2);
      } else {
        mime = 'text/csv';
        ext = 'csv';
        const header = 'id,title,release_date,runtime,vote_average,popularity,is_featured,is_hidden';
        const lines = rows.map((r) =>
          [
            r.id,
            `"${String(r.title || '').replace(/"/g, '""')}"`,
            r.release_date || '',
            r.runtime ?? '',
            r.vote_average ?? '',
            r.popularity ?? '',
            r.is_featured,
            r.is_hidden,
          ].join(',')
        );
        content = [header, ...lines].join('\n');
      }

      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `reel-catalog-${new Date().toISOString().slice(0, 10)}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <Seo title="Genres & Export" />

      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
              Homepage Genre Rails
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Toggle which genres appear as rails on the homepage and adjust their display order.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={() => handleExportCatalog('json')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => handleExportCatalog('csv')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-[var(--text-secondary)]">Loading genres…</div>
          ) : genres.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
              No genres yet. Import movies or run <code className="font-mono text-xs">supabase/seed.sql</code>.
            </div>
          ) : (
            genres.map((g, idx) => (
              <div key={g.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">{g.name}</p>
                  <p className="text-xs text-[var(--text-tertiary)] tabular-nums">
                    TMDB #{g.id} · Order {g.sort_order}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveOrder(idx, -1)}
                    aria-label={`Move ${g.name} up`}
                    className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === genres.length - 1}
                    onClick={() => moveOrder(idx, 1)}
                    aria-label={`Move ${g.name} down`}
                    className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleHome(g)}
                    className={`min-h-[38px] rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                      g.show_on_home
                        ? 'bg-[var(--accent)] text-white'
                        : 'border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {g.show_on_home ? 'Shown on Home' : 'Hidden on Home'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
