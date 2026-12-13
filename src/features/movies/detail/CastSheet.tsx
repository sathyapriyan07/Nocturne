import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { profileSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { personPath } from '@/src/lib/slug';
import type { MovieCastWithPerson } from '@/src/types/database';

interface CastSheetProps {
  cast: MovieCastWithPerson[];
  onClose: () => void;
}

export default function CastSheet({ cast, onClose }: CastSheetProps) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-5"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="cast-sheet-title"
        className="flex max-h-[88dvh] w-full max-w-2xl flex-col rounded-t-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-elevated)] sm:rounded-3xl sm:p-7"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="cast-sheet-title" className="text-xl font-semibold text-[var(--ink)]">Cast</h2>
            <p className="mt-1 text-sm text-[var(--ink-dim)]">{cast.length} cast members</p>
          </div>
          <button
            type="button"
            aria-label="Close cast list"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4 overflow-y-auto overscroll-contain">
          <ul className="divide-y divide-[var(--border-hairline)]">
            {cast.map((entry) => {
              const person = entry.people;
              if (!person) return null;
              const profileUrl = tmdbImageUrl(person.profile_path, 'w185');
              return (
                <li key={`${entry.person_id}-${entry.cast_order}`} className="py-2">
                  <Link
                    to={personPath(person.id, person.slug)}
                    onClick={onClose}
                    className="flex min-h-[64px] items-center gap-3 rounded-xl px-1 hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                  >
                    {profileUrl ? (
                      <img
                        src={profileUrl}
                        srcSet={profileSrcSet(person.profile_path)}
                        sizes="48px"
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-12 w-12 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-sm font-semibold text-[var(--ink-dim)]">
                        {person.name.slice(0, 1)}
                      </div>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-[var(--ink)]">{person.name}</span>
                      <span className="mt-0.5 block truncate text-xs text-[var(--ink-dim)]">{entry.character || 'Cast'}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
