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
    <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-[var(--text-primary)]">
            Where to Watch
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">Powered by JustWatch</p>
        </div>

        <div className="flex items-center gap-3">
          <label htmlFor="watch-country" className="sr-only">
            Country
          </label>
          <select
            id="watch-country"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-sm font-medium text-[var(--text-primary)]"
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
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium text-[var(--accent)] hover:bg-[var(--bg-elevated)] whitespace-nowrap"
            >
              <span>TMDB Watch</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Tabs: Stream, Rent, Buy */}
      <div className="mt-5 inline-flex rounded-xl bg-[var(--bg-elevated)] p-1">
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
            className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
              activeTab === tab.key
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      <div className="mt-5">
        {currentList.length === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl bg-[var(--bg-elevated)] px-4 py-5 text-sm text-[var(--text-secondary)]">
            <Tv className="h-5 w-5 shrink-0 opacity-60" />
            <span>
              No {activeTab === 'stream' ? 'streaming' : activeTab} info available in {countryLabel}.
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {currentList.map((entry) => {
              const provider = entry.watch_providers;
              if (!provider) return null;
              const logoUrl = tmdbImageUrl(provider.logo_path, 'w154');
              return (
                <div
                  key={`${entry.provider_id}-${entry.type}`}
                  className="flex items-center gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5"
                >
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={provider.name}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-10 w-10 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-xs font-bold">
                      {provider.name.slice(0, 2)}
                    </div>
                  )}
                  <span className="line-clamp-2 text-xs font-medium text-[var(--text-primary)]">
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
