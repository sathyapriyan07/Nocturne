import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] pb-24 pt-10 sm:pb-24">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <Link to="/" className="font-display text-base font-semibold tracking-tight text-[var(--text-primary)]">
              Reel
            </Link>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
              This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability data
              powered by JustWatch.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[var(--text-secondary)]">
            <Link to="/" className="hover:text-[var(--text-primary)] whitespace-nowrap">
              Discover
            </Link>
            <Link to="/search" className="hover:text-[var(--text-primary)] whitespace-nowrap">
              Search
            </Link>
            <Link to="/watchlist" className="hover:text-[var(--text-primary)] whitespace-nowrap">
              Watchlist
            </Link>
            <Link to="/admin" className="hover:text-[var(--text-primary)] whitespace-nowrap">
              Admin
            </Link>
          </div>
        </div>
        <div className="mt-6 border-t border-[var(--border-hairline)] pt-5 text-xs text-[var(--text-tertiary)]">
          © {new Date().getFullYear()} Reel Catalog. Personal watchlists are stored locally in your browser.
        </div>
      </div>
    </footer>
  );
}
