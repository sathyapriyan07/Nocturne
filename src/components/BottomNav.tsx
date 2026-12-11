import { Link, NavLink } from 'react-router-dom';
import { Bookmark, Film, Moon, Search, SlidersHorizontal, Sun } from 'lucide-react';
import { useTheme } from '@/src/hooks/useTheme';
import { useWatchlist } from '@/src/hooks/useWatchlist';

export function BottomNav() {
  const { isDark, toggleTheme } = useTheme();
  const { watchlist } = useWatchlist();

  const navItems = [
    { to: '/', label: 'Discover', icon: Film, end: true, count: 0 },
    { to: '/search', label: 'Search', icon: Search, end: false, count: 0 },
    { to: '/watchlist', label: 'Watchlist', icon: Bookmark, end: false, count: watchlist.length },
    { to: '/admin', label: 'Admin', icon: SlidersHorizontal, end: false, count: 0 },
  ];

  return (
    <header className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border-hairline)] glass-surface pb-safe">
      <div className="mx-auto grid h-[58px] max-w-[1200px] grid-cols-5 items-center px-1 md:flex md:h-[60px] md:justify-between md:gap-8 md:px-6">
        {/* Desktop Brand Wordmark */}
        <Link
          to="/"
          className="hidden font-display text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 md:inline-flex"
        >
          Reel
        </Link>

        {/* Primary Navigation Links */}
        <nav
          aria-label="Primary"
          className="col-span-4 grid grid-cols-4 items-center md:flex md:items-center md:justify-center md:gap-7"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium tracking-tight transition-colors duration-150 whitespace-nowrap shrink-0 md:flex-row md:gap-1.5 md:px-0 md:text-sm ${
                    isActive
                      ? 'text-[var(--accent)] md:text-[var(--text-primary)] md:underline md:decoration-[var(--accent)] md:decoration-2 md:underline-offset-8'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className="h-[19px] w-[19px] md:h-4 md:w-4"
                      strokeWidth={isActive ? 2.25 : 1.75}
                    />
                    <span className="whitespace-nowrap">
                      {item.label}
                      {item.count > 0 && (
                        <span className="hidden tabular-nums min-[420px]:inline"> ({item.count})</span>
                      )}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="col-span-1 flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium tracking-tight text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 md:h-11 md:w-11 md:rounded-full md:p-0 md:hover:bg-[var(--bg-elevated)]"
        >
          {isDark ? (
            <Sun className="h-[19px] w-[19px] md:h-[18px] md:w-[18px]" strokeWidth={1.75} />
          ) : (
            <Moon className="h-[19px] w-[19px] md:h-[18px] md:w-[18px]" strokeWidth={1.75} />
          )}
          <span className="whitespace-nowrap md:hidden">{isDark ? 'Light' : 'Dark'}</span>
        </button>
      </div>
    </header>
  );
}
