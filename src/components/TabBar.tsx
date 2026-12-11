import { NavLink } from 'react-router-dom';
import { Bookmark, Film, Search } from 'lucide-react';
import { useWatchlist } from '@/src/hooks/useWatchlist';

export function TabBar() {
  const { watchlist } = useWatchlist();

  const tabs = [
    { to: '/', label: 'Home', icon: Film, end: true, count: 0 },
    { to: '/search', label: 'Search', icon: Search, end: false, count: 0 },
    { to: '/watchlist', label: 'Watchlist', icon: Bookmark, end: false, count: watchlist.length },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border-hairline)] glass-surface pb-safe md:hidden"
    >
      <div className="grid h-[60px] grid-cols-3 items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium tracking-tight transition-colors duration-150 ${
                  isActive ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className="h-[21px] w-[21px]" strokeWidth={isActive ? 2.25 : 1.75} />
                  <span className="whitespace-nowrap">
                    {tab.label}
                    {tab.count > 0 ? ` (${tab.count})` : ''}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
