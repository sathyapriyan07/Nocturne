import { useMemo, useState } from 'react';
import { ExternalLink, Tv } from 'lucide-react';
import { SUPPORTED_REGIONS, useRegion } from '@/src/hooks/useRegion';
import { tmdbImageUrl } from '@/src/lib/image';
import { isSafeHttpUrl } from '@/src/lib/format';
import type { MovieWatchProviderWithDetails } from '@/src/types/database';

interface WatchProvidersProps {
  providers: MovieWatchProviderWithDetails[];
}

type ProviderTab = 'stream' | 'rent' | 'buy';

export function WatchProviders({ providers }: WatchProvidersProps) {
  const { region, setRegion } = useRegion();
  const [activeTab, setActiveTab] = useState<ProviderTab>('stream');

  const countryProviders = useMemo(() => {
    return providers.filter((p) => p.country_code?.toUpperCase() === region.toUpperCase());
  }, [providers, region]);

  const grouped = useMemo(() => {
    const streamMap = new Map<number, MovieWatchProviderWithDetails>();
    const rentMap = new Map<number, MovieWatchProviderWithDetails>();
    const buyMap = new Map<number, MovieWatchProviderWithDetails>();
    let watchLink: string | null = null;

    for (const row of countryProviders) {
      if (!watchLink && isSafeHttpUrl(row.link)) {
        watchLink = row.link;
      }
      if (row.type === 'flatrate' || row.type === 'free' || row.type === 'ads') {
        if (!streamMap.has(row.provider_id)) streamMap.set(row.provider_id, row);
      } else if (row.type === 'rent') {
        if (!rentMap.has(row.provider_id)) rentMap.set(row.provider_id, row);
      } else if (row.type === 'buy') {
        if (!buyMap.has(row.provider_id)) buyMap.set(row.provider_id, row);
      }
    }

    return {
      stream: Array.from(streamMap.values()),
      rent: Array.from(rentMap.values()),
      buy: Array.from(buyMap.values()),
      watchLink,
    };
  }, [countryProviders]);

  const currentList = grouped[activeTab];
  const countryLabel = SUPPORTED_REGIONS.find((r) => r.code === region)?.label || region;

  return (
    <section className="py-2 sm:py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div>
          <h2 className="font-display text-sm font-semibold tracking-tight text-[var(--text-primary)] sm:text-lg">
            Where to Watch
          </h2>
          <p className="mt-0.5 text-[10px] text-[var(--text-secondary)] sm:text-xs">Powered by JustWatch</p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <label htmlFor="watch-country" className="sr-only">
            Country
          </label>
          <select
            id="watch-country"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="min-h-8 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] sm:min-h-[44px] sm:rounded-xl sm:px-3 sm:py-2 sm:text-sm"
          >
            {SUPPORTED_REGIONS.map((r) => (
              <option key={r.code} value={r.code}>
                {r.label} ({r.code})
              </option>
            ))}
          </select>

          {grouped.watchLink && (
            <a
              href={grouped.watchLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-8 items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2 py-1 text-[11px] font-medium text-[var(--accent)] hover:bg-[var(--bg-elevated)] whitespace-nowrap sm:min-h-[44px] sm:gap-1.5 sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-xs"
            >
              <span>TMDB Watch</span>
              <ExternalLink className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Tabs: Stream, Rent, Buy */}
      <div className="mt-3 inline-flex rounded-lg bg-[var(--bg-elevated)] p-0.5 sm:mt-5 sm:rounded-xl sm:p-1">
        {(
          [
            { key: 'stream', label: 'Stream', count: grouped.stream.length },
            { key: 'rent', label: 'Rent', count: grouped.rent.length },
            { key: 'buy', label: 'Buy', count: grouped.buy.length },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`min-h-8 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap tabular-nums sm:min-h-[40px] sm:rounded-lg sm:px-4 sm:py-1.5 sm:text-xs ${
              activeTab === tab.key
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      <div className="mt-3 sm:mt-5">
        {currentList.length === 0 ? (
          <div className="flex items-center gap-2 rounded-lg bg-[var(--bg-elevated)] px-3 py-3 text-xs text-[var(--text-secondary)] sm:gap-3 sm:rounded-2xl sm:px-4 sm:py-5 sm:text-sm">
            <Tv className="h-4 w-4 shrink-0 opacity-60 sm:h-5 sm:w-5" />
            <span>
              No {activeTab === 'stream' ? 'streaming' : activeTab} info available in {countryLabel}.
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4">
            {currentList.map((entry) => {
              const provider = entry.watch_providers;
              if (!provider) return null;
              const logoUrl = tmdbImageUrl(provider.logo_path, 'w154');
              return (
                <div
                  key={`${entry.provider_id}-${entry.type}`}
                  className="flex items-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1.5 sm:gap-3 sm:rounded-2xl sm:p-2.5"
                >
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={provider.name}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-7 w-7 shrink-0 rounded object-cover sm:h-10 sm:w-10 sm:rounded-xl"
                    />
                  ) : (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[var(--bg-elevated)] text-[10px] font-bold sm:h-10 sm:w-10 sm:rounded-xl sm:text-xs">
                      {provider.name.slice(0, 2)}
                    </div>
                  )}
                  <span className="line-clamp-2 text-[11px] font-medium leading-tight text-[var(--text-primary)] sm:text-xs sm:leading-normal">
                    {provider.name}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
