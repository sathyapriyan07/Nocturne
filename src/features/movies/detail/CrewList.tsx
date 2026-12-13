import { useState } from 'react';
import { Link } from 'react-router-dom';
import { personPath } from '@/src/lib/slug';
import type { MovieCrewWithPerson } from '@/src/types/database';

interface CrewListProps {
  crew: MovieCrewWithPerson[];
}

export function CrewList({ crew }: CrewListProps) {
  const [expanded, setExpanded] = useState(false);
  const visibleCrew = expanded ? crew : crew.slice(0, 6);

  return (
    <section aria-labelledby="crew-heading" className="mt-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="crew-heading" className="text-base font-semibold tracking-tight text-[var(--ink)] sm:text-lg">
          Crew
        </h2>
        {crew.length > 6 && (
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className="min-h-10 rounded-full px-3 text-xs font-semibold text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2"
          >
            {expanded ? 'View less' : 'View more'}
          </button>
        )}
      </div>
      {crew.length === 0 ? (
        <p className="text-sm text-[var(--ink-dim)]">Crew information is not available.</p>
      ) : (
        <ul className="grid gap-x-8 sm:grid-cols-2">
          {visibleCrew.map((entry) => {
            const person = entry.people;
            if (!person) return null;
            return (
              <li key={`${entry.person_id}-${entry.job}`} className="flex min-h-11 items-center justify-between gap-4 border-b border-[var(--border-hairline)] py-2">
                <Link to={personPath(person.id, person.slug)} className="truncate text-sm font-medium text-[var(--ink)] hover:text-[var(--accent)]">
                  {person.name}
                </Link>
                <span className="shrink-0 text-xs text-[var(--ink-dim)]">{entry.job}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
