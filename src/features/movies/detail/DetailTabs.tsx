import { useRef, type KeyboardEvent } from 'react';
import { CastShelf } from './CastShelf';
import { CrewList } from './CrewList';
import { MediaShelf } from './MediaShelf';
import { RelatedShelf } from './RelatedShelf';
import { WhereToWatch } from './WhereToWatch';
import type {
  MovieCardData,
  MovieCastWithPerson,
  MovieCrewWithPerson,
  MovieImageRow,
  MovieVideoRow,
  MovieWatchProviderWithDetails,
} from '@/src/types/database';

export type DetailTabId = 'cast' | 'related' | 'watch';

const tabs: Array<{ id: DetailTabId; label: string }> = [
  { id: 'cast', label: 'Cast & Crew' },
  { id: 'related', label: 'More Like This' },
  { id: 'watch', label: 'Where to Watch' },
];

interface DetailTabsProps {
  activeTab: DetailTabId;
  onSelectTab: (tab: DetailTabId) => void;
  cast: MovieCastWithPerson[];
  crew: MovieCrewWithPerson[];
  collectionMovies: MovieCardData[];
  similarMovies: MovieCardData[];
  providers: MovieWatchProviderWithDetails[];
  videos: MovieVideoRow[];
  images: MovieImageRow[];
  movieTitle: string;
  onPlayTrailer: (video: MovieVideoRow) => void;
}

export function DetailTabs({
  activeTab,
  onSelectTab,
  cast,
  crew,
  collectionMovies,
  similarMovies,
  providers,
  videos,
  images,
  movieTitle,
  onPlayTrailer,
}: DetailTabsProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = tabs.findIndex((tab) => tab.id === activeTab);

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = tabs.length - 1;
    else return;
    event.preventDefault();
    onSelectTab(tabs[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <section className="mx-auto mt-8 w-full max-w-[1200px] px-4 sm:px-6">
      <div className="relative grid grid-cols-3 rounded-full bg-[var(--bg-elevated)] p-1" role="tablist" aria-label="Movie details">
        <span
          aria-hidden="true"
          className="detail-tab-thumb absolute inset-y-1 left-1 rounded-full"
          style={{ width: 'calc((100% - 0.5rem) / 3)', transform: `translateX(${activeIndex * 100}%)` }}
        />
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            ref={(element) => { tabRefs.current[index] = element; }}
            id={`movie-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`movie-panel-${tab.id}`}
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => onSelectTab(tab.id)}
            onKeyDown={(event) => onTabKeyDown(event, index)}
            className={`relative z-10 min-h-11 rounded-full px-1 text-[11px] font-semibold leading-tight focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:outline-offset-2 sm:text-sm ${
              activeTab === tab.id ? 'text-[var(--ink)]' : 'text-[var(--ink-dim)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div
        key={activeTab}
        id={`movie-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`movie-tab-${activeTab}`}
        className="detail-panel mt-6 min-h-24"
      >
        {activeTab === 'cast' && (
          <>
            <CastShelf cast={cast} />
            <CrewList crew={crew} />
            <MediaShelf
              movieTitle={movieTitle}
              videos={videos}
              images={images}
              onPlayTrailer={onPlayTrailer}
            />
          </>
        )}
        {activeTab === 'related' && (
          <div className="space-y-8">
            {collectionMovies.length > 0 && <RelatedShelf title="More from this collection" movies={collectionMovies} />}
            <RelatedShelf title="You might also like" movies={similarMovies} />
          </div>
        )}
        {activeTab === 'watch' && <WhereToWatch providers={providers} />}
      </div>
    </section>
  );
}
