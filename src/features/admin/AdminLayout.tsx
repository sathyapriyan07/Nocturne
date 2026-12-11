import { NavLink, Outlet } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAdminAuth } from './AdminAuthContext';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/import', label: 'Import', end: false },
  { to: '/admin/movies', label: 'Movies', end: false },
  { to: '/admin/people', label: 'People', end: false },
  { to: '/admin/genres', label: 'Genres', end: false },
  { to: '/admin/settings', label: 'Settings', end: false },
];

export function AdminLayout() {
  const { user, signOut } = useAdminAuth();

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-8 flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Admin Console
          </h1>
          {user?.email && <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{user.email}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <nav aria-label="Admin sections" className="flex flex-wrap items-center gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
            {ADMIN_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `min-h-[38px] inline-flex items-center rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => signOut()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      <Outlet />
    </div>
  );
}
