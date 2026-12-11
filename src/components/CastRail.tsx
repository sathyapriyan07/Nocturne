import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { User } from 'lucide-react';
import { profileSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { personPath } from '@/src/lib/slug';
import { fetchPersonDetail } from '@/src/features/people/api';
import { useMediaQuery } from '@/src/hooks/useMediaQuery';
import { AvatarStack, type Person } from '@/src/components/ui/xevrion-avatar-stack';
import type { MovieCastWithPerson } from '@/src/types/database';

interface CastRailProps {
  cast: MovieCastWithPerson[];
}

export function CastRail({ cast }: CastRailProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showAll, setShowAll] = useState(false);

  const isSmUp = useMediaQuery('(min-width: 640px)');
  const isLgUp = useMediaQuery('(min-width: 1024px)');
  const stackMax = isLgUp ? 10 : isSmUp ? 7 : 5;

  const validCast = useMemo(
    () => cast.filter((member) => Boolean(member.people)),
    [cast]
  );

  const stackPeople = useMemo<Person[]>(
    () =>
      validCast.map((member) => {
        const p = member.people!;
        return {
          id: p.id,
          name: p.name,
          avatar: tmdbImageUrl(p.profile_path, 'w185') ?? undefined,
          role: member.character || undefined,
        };
      }),
    [validCast]
  );

  if (validCast.length === 0) return null;

  const prefetchPerson = (personId: number) => {
    queryClient.prefetchQuery({
      queryKey: ['person', personId],
      queryFn: () => fetchPersonDetail(personId),
      staleTime: 1000 * 60 * 5,
    });
  };

  return (
    <section className="py-6">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Cast
          </h2>
          <span className="text-xs text-[var(--text-tertiary)] tabular-nums">
            {validCast.length}
          </span>
        </div>

        {(validCast.length > stackMax || showAll) && (
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="min-h-[44px] px-2 text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap"
          >
            {showAll ? 'Show compact stack' : `See all (${validCast.length})`}
          </button>
        )}
      </div>

      {/* Interactive Spring Avatar Stack */}
      <div className="flex flex-col items-center gap-3 rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 pt-9 pb-6 shadow-[var(--shadow-card)]">
        <AvatarStack
          people={stackPeople}
          max={stackMax}
          label="Movie cast"
          onPersonHover={(person) => {
            if (typeof person.id === 'number') {
              prefetchPerson(person.id);
            }
          }}
          onPersonClick={(person) => {
            if (typeof person.id === 'number') {
              const matched = validCast.find((m) => m.people?.id === person.id);
              navigate(personPath(person.id, matched?.people?.slug || person.name));
            }
          }}
          onOverflowClick={() => setShowAll((prev) => !prev)}
        />

        <p className="text-center text-xs text-[var(--text-secondary)]">
          {validCast
            .slice(0, 3)
            .map((m) => m.people!.name)
            .join(', ')}
          {validCast.length > 3 ? ` + ${validCast.length - 3} more` : ''}
        </p>
      </div>

      {/* Expanded Full Cast Grid */}
      {showAll && (
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
          {validCast.map((member) => {
            const person = member.people!;
            const imgUrl = tmdbImageUrl(person.profile_path, 'w185');
            const imgSet = profileSrcSet(person.profile_path);

            return (
              <Link
                key={`${member.person_id}-${member.character}`}
                to={personPath(person.id, person.slug || person.name)}
                onMouseEnter={() => prefetchPerson(person.id)}
                onFocus={() => prefetchPerson(person.id)}
                onTouchStart={() => prefetchPerson(person.id)}
                className="group block"
              >
                <div className="aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[var(--bg-elevated)] shadow-[var(--shadow-card)]">
                  {imgUrl ? (
                    <img
                      src={imgUrl}
                      srcSet={imgSet}
                      sizes="140px"
                      alt={person.name}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[var(--text-tertiary)]">
                      <User className="h-9 w-9" />
                    </div>
                  )}
                </div>
                <div className="mt-2">
                  <p className="line-clamp-1 text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                    {person.name}
                  </p>
                  {member.character && (
                    <p className="line-clamp-1 text-xs text-[var(--text-secondary)]">{member.character}</p>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
