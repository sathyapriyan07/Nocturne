import { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Bookmark, Clapperboard, Moon, Search, SlidersHorizontal, Sun } from 'lucide-react';
import { useTheme } from '@/src/hooks/useTheme';
import { useWatchlist } from '@/src/hooks/useWatchlist';
import { useAdminAuth } from '@/src/features/admin/AdminAuthContext';

export function DockNav() {
  const { isDark, toggleTheme } = useTheme();
  const { watchlist } = useWatchlist();
  const { isAdmin } = useAdminAuth();
  const { pathname } = useLocation();
  const [canRefract, setCanRefract] = useState(false);

  const navItems = useMemo(
    () => [
      { to: '/', label: 'Discover', icon: Clapperboard, end: true, count: 0 },
      { to: '/search', label: 'Search', icon: Search, end: false, count: 0 },
      { to: '/watchlist', label: 'Watchlist', icon: Bookmark, end: false, count: watchlist.length },
      ...(isAdmin ? [{ to: '/admin', label: 'Admin', icon: SlidersHorizontal, end: false, count: 0 }] : []),
    ],
    [isAdmin, watchlist.length]
  );
  const columnCount = navItems.length + 1;
  const activeIndex = navItems.findIndex((item) =>
    item.to === '/' ? pathname === '/' : pathname === item.to || pathname.startsWith(`${item.to}/`)
  );

  useEffect(() => {
    const userAgent = navigator.userAgent;
    const isIOS =
      /iPad|iPhone|iPod/.test(userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isChromium = /Chrome|Chromium|CriOS|Edg/.test(userAgent);
    setCanRefract(isChromium && !isIOS);
  }, []);

  return (
    <nav
      aria-label="Primary"
      className="bottom-dock-position fixed inset-x-0 z-50 flex justify-center px-4 pointer-events-none"
    >
      <div
        className="liquid-glass relative grid w-full max-w-md items-center rounded-full p-1.5 pointer-events-auto"
        data-refract={canRefract ? '' : undefined}
        style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
      >
        {activeIndex >= 0 && (
          <span
            aria-hidden="true"
            className="dock-indicator absolute inset-y-1.5 left-1.5 z-0 rounded-full"
            style={{
              width: `calc((100% - 0.75rem) / ${columnCount})`,
              transform: `translateX(${activeIndex * 100}%)`,
            }}
          />
        )}

        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className="relative z-10 flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-full whitespace-nowrap text-[11px] font-medium tracking-tight transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
              style={({ isActive }) => ({
                color: isActive ? 'var(--lg-ink)' : 'var(--lg-ink-dim)',
              })}
            >
              {({ isActive }) => (
                <>
                  <Icon aria-hidden="true" className="h-[22px] w-[22px]" strokeWidth={isActive ? 2.2 : 1.7} />
                  <span>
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

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="relative z-10 flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-full whitespace-nowrap text-[11px] font-medium tracking-tight transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
          style={{ color: 'var(--lg-ink-dim)' }}
        >
          {isDark ? (
            <Sun aria-hidden="true" className="h-[22px] w-[22px]" strokeWidth={1.7} />
          ) : (
            <Moon aria-hidden="true" className="h-[22px] w-[22px]" strokeWidth={1.7} />
          )}
          <span>{isDark ? 'Light' : 'Dark'}</span>
        </button>
      </div>
    </nav>
  );
}
