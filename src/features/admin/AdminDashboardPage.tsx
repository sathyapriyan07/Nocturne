import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { DownloadCloud, Film, Layers, Settings, Users } from 'lucide-react';
import { getSupabaseClient } from '@/src/lib/supabase';
import { formatDate } from '@/src/lib/format';
import { Seo } from '@/src/components/ui/Seo';

async function fetchAdminStats() {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase not configured');

  const [moviesRes, featuredRes, peopleRes, genresRes, lastImportRes] = await Promise.all([
    supabase.from('movies').select('*', { count: 'exact', head: true }),
    supabase.from('movies').select('*', { count: 'exact', head: true }).eq('is_featured', true),
    supabase.from('people').select('*', { count: 'exact', head: true }),
    supabase.from('genres').select('*', { count: 'exact', head: true }),
    supabase.from('movies').select('imported_at').order('imported_at', { ascending: false }).limit(1).maybeSingle(),
  ]);

  return {
    moviesCount: moviesRes.count ?? 0,
    featuredCount: featuredRes.count ?? 0,
    peopleCount: peopleRes.count ?? 0,
    genresCount: genresRes.count ?? 0,
    lastImportAt: lastImportRes.data?.imported_at || null,
  };
}

export function AdminDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: fetchAdminStats,
    staleTime: 1000 * 30,
  });

  const stats = [
    { label: 'Total Movies', value: data?.moviesCount ?? 0, to: '/admin/movies' },
    { label: 'Featured Films', value: data?.featuredCount ?? 0, to: '/admin/movies' },
    { label: 'People', value: data?.peopleCount ?? 0, to: '/admin/people' },
    { label: 'Genres', value: data?.genresCount ?? 0, to: '/admin/genres' },
  ];

  return (
    <>
      <Seo title="Admin Dashboard" />

      <div className="space-y-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] transition-colors hover:border-[var(--accent)]"
            >
              <p className="text-xs font-medium text-[var(--text-secondary)]">{item.label}</p>
              <p className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                {isLoading ? '—' : item.value.toLocaleString()}
              </p>
            </Link>
          ))}
        </div>

        <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)]">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Quick Actions
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Last import: {data?.lastImportAt ? formatDate(data.lastImportAt) : 'No imports yet'}
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              to="/admin/import"
              className="flex min-h-[56px] items-center gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              <DownloadCloud className="h-5 w-5 text-[var(--accent)]" />
              <span>Import from TMDB</span>
            </Link>
            <Link
              to="/admin/movies"
              className="flex min-h-[56px] items-center gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              <Film className="h-5 w-5 text-[var(--accent)]" />
              <span>Manage Movies</span>
            </Link>
            <Link
              to="/admin/people"
              className="flex min-h-[56px] items-center gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              <Users className="h-5 w-5 text-[var(--accent)]" />
              <span>Manage People</span>
            </Link>
            <Link
              to="/admin/genres"
              className="flex min-h-[56px] items-center gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              <Layers className="h-5 w-5 text-[var(--accent)]" />
              <span>Configure Genres</span>
            </Link>
          </div>

          <div className="mt-4">
            <Link
              to="/admin/settings"
              className="inline-flex min-h-[44px] items-center gap-2 text-xs font-medium text-[var(--accent)] hover:underline"
            >
              <Settings className="h-4 w-4" />
              <span>Configure TMDB Read Token &amp; Region Settings</span>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
