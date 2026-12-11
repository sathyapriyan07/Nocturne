import { useCallback, useEffect, useState } from 'react';

const REGION_KEY = 'reel:region';
const REGION_SYNC_EVENT = 'reel:region-sync';

export const SUPPORTED_REGIONS: Array<{ code: string; label: string }> = [
  { code: 'US', label: 'United States' },
  { code: 'IN', label: 'India' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'CA', label: 'Canada' },
  { code: 'AU', label: 'Australia' },
  { code: 'DE', label: 'Germany' },
  { code: 'FR', label: 'France' },
  { code: 'JP', label: 'Japan' },
  { code: 'KR', label: 'South Korea' },
  { code: 'BR', label: 'Brazil' },
  { code: 'ES', label: 'Spain' },
  { code: 'IT', label: 'Italy' },
];

function detectDefaultRegion(): string {
  try {
    const saved = localStorage.getItem(REGION_KEY);
    if (saved && /^[A-Z]{2}$/.test(saved)) return saved;
    const lang = navigator.language || '';
    const region = lang.split('-')[1]?.toUpperCase();
    if (region && SUPPORTED_REGIONS.some((r) => r.code === region)) {
      return region;
    }
  } catch {
    // ignore
  }
  return 'US';
}

export function useRegion() {
  const [region, setRegionState] = useState<string>(detectDefaultRegion);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === REGION_KEY && e.newValue) {
        setRegionState(e.newValue);
      }
    };
    const onSync = () => {
      const saved = localStorage.getItem(REGION_KEY);
      if (saved) setRegionState(saved);
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(REGION_SYNC_EVENT, onSync);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(REGION_SYNC_EVENT, onSync);
    };
  }, []);

  const setRegion = useCallback((code: string) => {
    const normalized = code.toUpperCase();
    localStorage.setItem(REGION_KEY, normalized);
    setRegionState(normalized);
    window.dispatchEvent(new CustomEvent(REGION_SYNC_EVENT));
  }, []);

  return { region, setRegion };
}
