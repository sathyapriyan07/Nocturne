import { Link } from 'react-router-dom';
import { Film } from 'lucide-react';
import { Seo } from '@/src/components/ui/Seo';

export function NotFoundPage() {
  return (
    <>
      <Seo title="Page Not Found" description="The requested page could not be found on Reel." />
      <div className="mx-auto flex max-w-md flex-col items-center justify-center px-6 py-24 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
          <Film className="h-7 w-7" />
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          The page you are looking for does not exist or may have moved.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            Back to Home
          </Link>
          <Link
            to="/search"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)]"
          >
            Search
          </Link>
        </div>
      </div>
    </>
  );
}
