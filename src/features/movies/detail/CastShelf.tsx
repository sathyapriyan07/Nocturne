import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { profileSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { personPath } from '@/src/lib/slug';
import type { MovieCastWithPerson } from '@/src/types/database';

const CastSheet = lazy(() => import('./CastSheet'));

interface CastShelfProps {
  cast: MovieCastWithPerson[];
}

export function CastShelf({ cast }: CastShelfProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const visibleCast = cast.slice(0, 15);

  return (
    <section aria-labelledby="cast-heading">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="cast-heading" className="text-base font-semibold tracking-tight text-[var(--ink)] sm:text-lg">
          Cast
        </h2>
        {cast.length > 15 && (
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="min-h-10 rounded-full px-3 text-xs font-semibold text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
          >
            See all
          </button>
        )}
      </div>

      {visibleCast.length === 0 ? (
        <p className="text-sm text-[var(--ink-dim)]">Cast information is not available.</p>
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6">
          <ul className="flex w-max gap-4">
            {visibleCast.map((entry) => {
              const person = entry.people;
              if (!person) return null;
              const profileUrl = tmdbImageUrl(person.profile_path, 'w185');
              return (
                <li key={`${entry.person_id}-${entry.cast_order}`} className="w-[92px] shrink-0 sm:w-[104px]">
                  <Link to={personPath(person.id, person.slug)} className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--accent)]">
                    {profileUrl ? (
                      <img
                        src={profileUrl}
                        srcSet={profileSrcSet(person.profile_path)}
                        sizes="(max-width: 640px) 92px, 104px"
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-[92px] w-[92px] rounded-full bg-[var(--bg-elevated)] object-cover transition-transform group-hover:scale-[1.03] sm:h-[104px] sm:w-[104px]"
                      />
                    ) : (
                      <div className="flex h-[92px] w-[92px] items-center justify-center rounded-full bg-[var(--bg-elevated)] text-2xl font-semibold text-[var(--ink-dim)] sm:h-[104px] sm:w-[104px]">
                        {person.name.slice(0, 1)}
                      </div>
                    )}
                    <span className="mt-2 block line-clamp-2 text-xs font-semibold leading-4 text-[var(--ink)]">
                      {person.name}
                    </span>
                    <span className="mt-0.5 block line-clamp-2 text-[11px] leading-4 text-[var(--ink-dim)]">
                      {entry.character || 'Cast'}
                    </span>
                  </Link>
                </li>
              );
            })}
            {cast.length > 15 && (
              <li className="flex w-[92px] shrink-0 items-center sm:w-[104px]">
                <button
                  type="button"
                  onClick={() => setSheetOpen(true)}
                  className="flex min-h-[92px] w-full flex-col items-center justify-center gap-2 rounded-full bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] sm:min-h-[104px]"
                >
                  <span className="text-xl leading-none">+</span>
                  See all
                </button>
              </li>
            )}
          </ul>
        </div>
      )}

      {sheetOpen && (
        <Suspense fallback={null}>
          <CastSheet cast={cast} onClose={() => setSheetOpen(false)} />
        </Suspense>
      )}
    </section>
  );
}
