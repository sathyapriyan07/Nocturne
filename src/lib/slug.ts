export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

export function moviePath(id: number, slugOrTitle?: string | null): string {
  const cleanSlug = slugOrTitle ? toSlug(slugOrTitle) : 'movie';
  return `/movie/${cleanSlug}-${id}`;
}

export function personPath(id: number, slugOrName?: string | null): string {
  const cleanSlug = slugOrName ? toSlug(slugOrName) : 'person';
  return `/person/${cleanSlug}-${id}`;
}

export function extractIdFromSlug(param: string | undefined): number | null {
  if (!param) return null;
  if (/^\d+$/.test(param)) {
    const parsed = Number.parseInt(param, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }
  const match = param.match(/-(\d+)$/);
  if (!match) return null;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
