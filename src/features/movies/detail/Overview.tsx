import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { personPath } from '@/src/lib/slug';
import type { MovieCrewWithPerson } from '@/src/types/database';

interface OverviewProps {
  overview: string | null;
  directors: MovieCrewWithPerson[];
  writers: MovieCrewWithPerson[];
}

function CreditLine({ label, credits }: { label: string; credits: MovieCrewWithPerson[] }) {
  if (credits.length === 0) return null;
  return (
    <p className="text-xs leading-5 text-[var(--ink-dim)] sm:text-sm">
      <span className="font-semibold text-[var(--ink)]">{label}: </span>
      {credits.slice(0, 3).map((credit, index) => (
        <span key={`${credit.person_id}-${credit.job}`}>
          {index > 0 && ', '}
          {credit.people ? (
            <Link to={personPath(credit.person_id, credit.people.slug)} className="hover:text-[var(--accent)]">
              {credit.people.name}
            </Link>
          ) : null}
        </span>
      ))}
    </p>
  );
}

export function Overview({ overview, directors, writers }: OverviewProps) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    setExpanded(false);
  }, [overview]);

  useEffect(() => {
    const text = textRef.current;
    if (!text) return;

    const measure = () => {
      if (!expanded) setOverflows(text.scrollHeight > text.clientHeight + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(text);
    return () => observer.disconnect();
  }, [expanded, overview]);

  return (
    <section className="mx-auto mt-6 w-full max-w-[1200px] px-4 sm:px-6 md:mt-7">
      {overview && (
        <div className="relative">
          <p
            ref={textRef}
            className={`text-sm leading-6 text-[var(--ink-dim)] transition-[max-height] duration-200 sm:text-base sm:leading-7 motion-reduce:transition-none ${
              expanded ? '' : 'line-clamp-3'
            }`}
          >
            {overview}
          </p>
          {overflows && (
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              className={
                expanded
                  ? 'mt-1 block text-sm font-semibold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2'
                  : 'absolute bottom-0 right-0 bg-[var(--page-bg)] pl-2 text-sm font-semibold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2'
              }
            >
              {expanded ? 'less' : 'more'}
            </button>
          )}
        </div>
      )}

      {(directors.length > 0 || writers.length > 0) && (
        <div className="mt-3 space-y-0.5">
          <CreditLine label="Directed by" credits={directors} />
          <CreditLine label="Written by" credits={writers} />
        </div>
      )}
    </section>
  );
}
