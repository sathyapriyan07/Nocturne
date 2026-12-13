import { ExternalLink } from 'lucide-react';
import { useMemo } from 'react';
import { SUPPORTED_REGIONS, useRegion } from '@/src/hooks/useRegion';
import { isSafeHttpUrl } from '@/src/lib/format';
import { tmdbImageUrl } from '@/src/lib/image';
import type { MovieWatchProviderWithDetails } from '@/src/types/database';

interface WhereToWatchProps {
  providers: MovieWatchProviderWithDetails[];
}

const providerGroups = [
  { id: 'stream', title: 'Stream', types: new Set(['flatrate', 'free', 'ads']) },
  { id: 'rent', title: 'Rent', types: new Set(['rent']) },
  { id: 'buy', title: 'Buy', types: new Set(['buy']) },
] as const;

export function WhereToWatch({ providers }: WhereToWatchProps) {
  const { region, setRegion } = useRegion();
  const regionalProviders = useMemo(
    () => providers.filter((provider) => provider.country_code?.toUpperCase() === region.toUpperCase()),
    [providers, region]
  );
  const countryLabel = SUPPORTED_REGIONS.find((item) => item.code === region)?.label || region;

  return (
    <section aria-labelledby="where-to-watch-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="where-to-watch-heading" className="text-base font-semibold text-[var(--ink)] sm:text-lg">Where to Watch</h2>
          <p className="mt-1 text-xs text-[var(--ink-dim)]">Availability in {countryLabel}</p>
        </div>
        <label className="flex items-center gap-2 text-xs text-[var(--ink-dim)]">
          Region
          <select
            value={region}
            onChange={(event) => setRegion(event.target.value)}
            className="min-h-10 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            {SUPPORTED_REGIONS.map((item) => (
              <option key={item.code} value={item.code}>{item.label}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-5 space-y-6">
        {providerGroups.map((group) => {
          const seen = new Set<number>();
          const rows = regionalProviders.filter((provider) => {
            if (!group.types.has(provider.type) || seen.has(provider.provider_id)) return false;
            seen.add(provider.provider_id);
            return true;
          });
          if (rows.length === 0) return null;

          return (
            <section key={group.id} aria-label={group.title}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--ink-dim)]">{group.title}</h3>
              <ul className="divide-y divide-[var(--border-hairline)] overflow-hidden rounded-2xl border border-[var(--border-hairline)]">
                {rows.map((entry) => {
                  const provider = entry.watch_providers;
                  if (!provider) return null;
                  const logoUrl = tmdbImageUrl(provider.logo_path, 'w92');
                  const providerLink = isSafeHttpUrl(entry.link) ? entry.link ?? undefined : undefined;
                  const content = (
                    <>
                      {logoUrl ? (
                        <img
                          src={logoUrl}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-9 w-9 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--ink-dim)]">
                          {provider.name.slice(0, 2)}
                        </span>
                      )}
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--ink)]">{provider.name}</span>
                      {providerLink && <ExternalLink className="h-4 w-4 shrink-0 text-[var(--ink-dim)]" />}
                    </>
                  );
                  return (
                    <li key={`${group.id}-${entry.provider_id}`}>
                      {providerLink ? (
                        <a
                          href={providerLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex min-h-14 items-center gap-3 bg-[var(--bg-surface)] px-3 py-2 hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                        >
                          {content}
                        </a>
                      ) : (
                        <div className="flex min-h-14 items-center gap-3 bg-[var(--bg-surface)] px-3 py-2">{content}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        {regionalProviders.length === 0 && (
          <p className="rounded-2xl bg-[var(--bg-elevated)] px-4 py-5 text-sm text-[var(--ink-dim)]">
            No streaming, rental, or purchase information is available for {countryLabel}.
          </p>
        )}
      </div>
    </section>
  );
}
