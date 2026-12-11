import { Suspense, lazy, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, User } from 'lucide-react';
import { fetchPersonDetail, fetchPersonKnownFor } from './api';
import { extractIdFromSlug, moviePath } from '@/src/lib/slug';
import { profileSrcSet, tmdbImageUrl } from '@/src/lib/image';
import { calculateAge, formatDate, formatYear } from '@/src/lib/format';
import { PosterRail } from '@/src/components/PosterRail';
import { PersonDetailSkeleton } from '@/src/components/Skeletons';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';
import { Seo } from '@/src/components/ui/Seo';
import type { MovieCardData, PersonFilmographyRow } from '@/src/types/database';

const KnownForFolder = lazy(() => import('./KnownForFolder'));

function KnownForFolderSkeleton() {
  return (
    <div className="flex items-center justify-center py-10">
      <div
        aria-hidden="true"
        className="h-[200px] w-[224px] animate-pulse rounded-2xl bg-[var(--bg-elevated)]"
      />
    </div>
  );
}

export function PersonPage() {
  const { id: param } = useParams();
  const personId = extractIdFromSlug(param);
  const [tab, setTab] = useState<'known' | 'filmography'>('known');
  const [bioExpanded, setBioExpanded] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['person', personId],
    queryFn: () => fetchPersonDetail(personId!),
    enabled: personId !== null,
    staleTime: 1000 * 60 * 5,
  });

  const { data: knownForMovies = [], isLoading: knownForLoading } = useQuery({
    queryKey: ['person-known-for', personId],
    queryFn: () => fetchPersonKnownFor(personId!, 6),
    enabled: personId !== null,
    staleTime: 1000 * 60 * 10,
  });

  const totalUniqueCatalogMovies = useMemo(() => {
    if (!data?.filmography) return 0;
    return new Set(data.filmography.map((row) => row.movie_id)).size;
  }, [data?.filmography]);

  const fallbackPosterMovies = useMemo<MovieCardData[]>(
    () =>
      knownForMovies.map((m) => ({
        id: m.id,
        slug: m.slug,
        title: m.title,
        release_date: m.release_date,
        runtime: null,
        vote_average: null,
        popularity: null,
        poster_path: m.poster_path,
        backdrop_path: null,
        logo_path: null,
        certification: null,
      })),
    [knownForMovies]
  );

  const groupedByYear = useMemo(() => {
    if (!data?.filmography) return [];
    const groups = new Map<string, PersonFilmographyRow[]>();
    for (const row of data.filmography) {
      const yr = formatYear(row.release_date) || 'Upcoming / TBA';
      const arr = groups.get(yr) || [];
      arr.push(row);
      groups.set(yr, arr);
    }
    return Array.from(groups.entries());
  }, [data?.filmography]);

  if (personId === null) {
    return (
      <EmptyState
        icon={<User className="h-6 w-6" />}
        title="Person not found"
        description="The requested profile link is invalid."
      />
    );
  }

  if (isLoading) return <PersonDetailSkeleton />;

  if (isError || !data) {
    return (
      <EmptyState
        icon={<User className="h-6 w-6" />}
        title="Profile unavailable"
        description="This person is not in our catalog or is currently hidden."
        action={
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center rounded-xl bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-white"
          >
            Back to Discover
          </Link>
        }
      />
    );
  }

  const { person } = data;
  const photoUrl = tmdbImageUrl(person.profile_path, 'h632');
  const age = calculateAge(person.birthday, person.deathday);
  const bio = person.biography?.trim() || '';
  const shouldTruncateBio = bio.length > 420;
  const displayedBio = shouldTruncateBio && !bioExpanded ? `${bio.slice(0, 420)}…` : bio;

  return (
    <>
      <Seo
        title={person.name}
        description={bio ? bio.slice(0, 155) : `Explore ${person.name}'s filmography on Reel.`}
        image={photoUrl}
        type="profile"
      />

      <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-col gap-8 md:flex-row">
          <div className="aspect-[3/4] w-44 shrink-0 overflow-hidden rounded-3xl bg-[var(--bg-elevated)] shadow-[var(--shadow-elevated)] sm:w-56">
            {photoUrl ? (
              <img
                src={photoUrl}
                srcSet={profileSrcSet(person.profile_path)}
                sizes="(max-width: 640px) 176px, 224px"
                alt={person.name}
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[var(--text-tertiary)]">
                <User className="h-14 w-14" />
              </div>
            )}
          </div>

          <div className="flex-1">
            {person.known_for_department && (
              <p className="text-xs font-medium text-[var(--text-secondary)]">{person.known_for_department}</p>
            )}
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl">
              {person.name}
            </h1>

            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--text-secondary)] tabular-nums">
              {person.birthday && (
                <div>
                  <span className="text-[var(--text-tertiary)]">Born </span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {formatDate(person.birthday)}
                    {!person.deathday && age !== null ? ` (age ${age})` : ''}
                  </span>
                </div>
              )}
              {person.deathday && (
                <div>
                  <span className="text-[var(--text-tertiary)]">Died </span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {formatDate(person.deathday)}
                    {age !== null ? ` (age ${age})` : ''}
                  </span>
                </div>
              )}
              {person.place_of_birth && (
                <div>
                  <span className="text-[var(--text-tertiary)]">From </span>
                  <span className="font-medium text-[var(--text-primary)]">{person.place_of_birth}</span>
                </div>
              )}
            </div>

            {bio ? (
              <div className="mt-6">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">Biography</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                  {displayedBio}
                </p>
                {shouldTruncateBio && (
                  <button
                    type="button"
                    onClick={() => setBioExpanded((prev) => !prev)}
                    className="mt-2 min-h-[44px] text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    {bioExpanded ? 'Show less' : 'Read more'}
                  </button>
                )}
              </div>
            ) : (
              <p className="mt-6 text-sm text-[var(--text-tertiary)]">
                No biography recorded yet for this person.
              </p>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-10 border-b border-[var(--border-hairline)]">
          <div className="flex gap-6">
            <button
              type="button"
              onClick={() => setTab('known')}
              className={`min-h-[44px] border-b-2 pb-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                tab === 'known'
                  ? 'border-[var(--accent)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Known For
            </button>
            <button
              type="button"
              onClick={() => setTab('filmography')}
              className={`min-h-[44px] border-b-2 pb-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                tab === 'filmography'
                  ? 'border-[var(--accent)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Filmography ({data.filmography.length})
            </button>
          </div>
        </div>

        <div className="mt-8">
          {tab === 'known' ? (
            <section aria-labelledby="known-for-heading" className="space-y-6">
              <div>
                <h2
                  id="known-for-heading"
                  className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl"
                >
                  Known For
                </h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Top titles from {person.name} in our catalog
                </p>
              </div>

              {knownForLoading ? (
                <KnownForFolderSkeleton />
              ) : knownForMovies.length === 0 ? (
                <p className="py-8 text-sm text-[var(--text-secondary)]">
                  No known titles in our catalog yet.
                </p>
              ) : (
                <>
                  <ErrorBoundary
                    fallback={<PosterRail title="Known For" movies={fallbackPosterMovies} />}
                  >
                    <Suspense fallback={<KnownForFolderSkeleton />}>
                      <KnownForFolder movies={knownForMovies} />
                    </Suspense>
                  </ErrorBoundary>

                  {/* Visually quiet accessible fallback & SEO list */}
                  <div className="mx-auto max-w-2xl pt-2">
                    <ul
                      aria-label={`Top ${knownForMovies.length} titles for ${person.name}`}
                      className="divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                    >
                      {knownForMovies.map((m) => {
                        const thumbUrl = tmdbImageUrl(m.poster_path, 'w92');
                        const year = formatYear(m.release_date);
                        return (
                          <li key={m.id}>
                            <Link
                              to={moviePath(m.id, m.slug || m.title)}
                              className="group flex min-h-[56px] items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-[var(--bg-elevated)]"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="h-12 w-8 shrink-0 overflow-hidden rounded-md bg-[var(--bg-elevated)]">
                                  {thumbUrl && (
                                    <img
                                      src={thumbUrl}
                                      alt={`${m.title} poster`}
                                      loading="lazy"
                                      decoding="async"
                                      referrerPolicy="no-referrer"
                                      className="h-full w-full object-cover"
                                    />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                                    {m.title}
                                  </p>
                                  {year && (
                                    <p className="text-xs text-[var(--text-tertiary)] tabular-nums">{year}</p>
                                  )}
                                </div>
                              </div>
                              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-tertiary)] transition-transform group-hover:translate-x-0.5" />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>

                    {totalUniqueCatalogMovies > 6 && (
                      <div className="mt-4 flex justify-center">
                        <button
                          type="button"
                          onClick={() => setTab('filmography')}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-medium text-[var(--accent)] hover:underline"
                        >
                          <span>See full filmography ({totalUniqueCatalogMovies})</span>
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>
          ) : data.filmography.length === 0 ? (
            <EmptyState
              title="No catalog appearances"
              description="No non-hidden films in our catalog currently list this person."
            />
          ) : (
            <div className="space-y-8">
              {groupedByYear.map(([year, entries]) => (
                <div key={year}>
                  <h3 className="mb-3 text-sm font-semibold text-[var(--text-secondary)] tabular-nums">{year}</h3>
                  <div className="divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                    {entries.map((entry, idx) => (
                      <Link
                        key={`${entry.movie_id}-${entry.role_type}-${entry.job || entry.character}-${idx}`}
                        to={moviePath(entry.movie_id, entry.slug || entry.title)}
                        className="flex min-h-[56px] items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-[var(--bg-elevated)]"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[var(--text-primary)]">{entry.title}</p>
                          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                            {entry.role_type === 'cast'
                              ? entry.character
                                ? `as ${entry.character}`
                                : 'Cast'
                              : entry.job || entry.department || 'Crew'}
                          </p>
                        </div>
                        {entry.vote_average && entry.vote_average > 0 && (
                          <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                            ★ {Number(entry.vote_average).toFixed(1)}
                          </span>
                        )}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
