import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { User } from 'lucide-react';
import { profileSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { personPath } from '@/src/lib/slug';
import { fetchPersonDetail } from '@/src/features/people/api';
import type { MovieCastWithPerson } from '@/src/types/database';

interface CastRailProps {
  cast: MovieCastWithPerson[];
}

export function CastRail({ cast }: CastRailProps) {
  const queryClient = useQueryClient();
  const [showAll, setShowAll] = useState(false);

  const validCast = useMemo(
    () => cast.filter((member) => Boolean(member.people)),
    [cast]
  );

  if (validCast.length === 0) return null;

  const prefetchPerson = (personId: number) => {
    queryClient.prefetchQuery({
      queryKey: ['person', personId],
      queryFn: () => fetchPersonDetail(personId),
      staleTime: 1000 * 60 * 5,
    });
  };

  const visibleCast = showAll ? validCast : validCast.slice(0, 5);

  return (
    <section className="py-3">
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-base font-semibold tracking-tight text-[var(--text-primary)]">
            Cast
          </h2>
          <span className="text-xs text-[var(--text-tertiary)] tabular-nums">
            {validCast.length}
          </span>
        </div>
      </div>

      <ul className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
        {visibleCast.map((member) => {
          const person = member.people!;
          const imgUrl = tmdbImageUrl(person.profile_path, 'w185');
          const imgSet = profileSrcSet(person.profile_path);

          return (
            <li key={`${member.person_id}-${member.character}`}>
              <Link
                to={personPath(person.id, person.slug || person.name)}
                onMouseEnter={() => prefetchPerson(person.id)}
                onFocus={() => prefetchPerson(person.id)}
                onTouchStart={() => prefetchPerson(person.id)}
                className="group flex items-center gap-2 py-2"
              >
                <div className="h-8 w-8 shrink-0 overflow-hidden bg-[var(--bg-elevated)]">
                  {imgUrl ? (
                    <img
                      src={imgUrl}
                      srcSet={imgSet}
                      sizes="32px"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[var(--text-tertiary)]">
                      <User className="h-4 w-4" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                    {person.name}
                  </p>
                  {member.character && (
                    <p className="truncate text-[11px] text-[var(--text-secondary)]">{member.character}</p>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      {validCast.length > 5 && (
        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className="mt-2 min-h-7 text-xs font-medium text-[var(--accent)] hover:underline"
          aria-expanded={showAll}
        >
          {showAll ? 'Show less' : 'View more'}
        </button>
      )}
    </section>
  );
}
