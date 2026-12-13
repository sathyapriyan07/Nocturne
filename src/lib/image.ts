const TMDB_IMG_BASE = 'https://image.tmdb.org/t/p';

export type PosterSize = 'w185' | 'w342' | 'w500' | 'w780' | 'original';
export type BackdropSize = 'w300' | 'w780' | 'w1280' | 'original';
export type ProfileSize = 'w185' | 'w342' | 'h632' | 'original';
export type LogoSize = 'w92' | 'w154' | 'w185' | 'original';

export function tmdbImageUrl(
  path: string | null | undefined,
  size: PosterSize | BackdropSize | ProfileSize | LogoSize = 'w500'
): string | null {
  if (!path) return null;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${TMDB_IMG_BASE}/${size}${normalized}`;
}

export function posterSrcSet(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  const sizes: Array<[PosterSize, number]> = [
    ['w185', 185],
    ['w342', 342],
    ['w500', 500],
    ['w780', 780],
  ];
  return sizes.map(([size, width]) => `${tmdbImageUrl(path, size)} ${width}w`).join(', ');
}

export function backdropSrcSet(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  const sizes: Array<[BackdropSize, number]> = [
    ['w780', 780],
    ['w1280', 1280],
    ['original', 2000],
  ];
  return sizes.map(([size, width]) => `${tmdbImageUrl(path, size)} ${width}w`).join(', ');
}

export function profileSrcSet(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  return `${tmdbImageUrl(path, 'w185')} 185w, ${tmdbImageUrl(path, 'w342')} 342w`;
}
