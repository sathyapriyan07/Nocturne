import { Link, NavLink } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/src/hooks/useTheme';

const NAV_LINKS = [
  { to: '/', label: 'Discover', end: true },
  { to: '/search', label: 'Search', end: false },
  { to: '/watchlist', label: 'Watchlist', end: false },
  { to: '/admin', label: 'Admin', end: false },
];

export function TopNav() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] glass-surface">
      <div className="mx-auto flex h-[52px] max-w-[1200px] items-center justify-between gap-8 px-4 sm:h-14 sm:px-6">
        {/* Zone 1: Brand Wordmark */}
        <Link
          to="/"
          className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
        >
          Reel
        </Link>

        {/* Zone 2: Desktop Navigation Links */}
        <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'text-[var(--text-primary)] underline decoration-[var(--accent)] decoration-2 underline-offset-8'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action (Theme Toggle) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>
        </div>
      </div>
    </header>
  );
}
