const YT_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

const ALLOWED_YT_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

export function customTrailerRowId(movieId: number): string {
  return `custom-trailer-${movieId}`;
}

/**
 * Extracts and strictly validates an 11-character YouTube video ID from a URL or raw ID.
 * Rejects non-HTTP(S) schemes and non-YouTube hosts.
 */
export function extractYouTubeId(input: string | null | undefined): string | null {
  const trimmed = (input || '').trim();
  if (!trimmed) return null;

  if (YT_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YT_HOSTS.has(host)) {
    return null;
  }

  let candidate: string | null = null;
  const segments = parsed.pathname.split('/').filter(Boolean);

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    candidate = segments[0] || null;
  } else if (parsed.pathname === '/watch' || parsed.searchParams.has('v')) {
    candidate = parsed.searchParams.get('v');
  } else if (
    segments.length >= 2 &&
    (segments[0] === 'embed' ||
      segments[0] === 'shorts' ||
      segments[0] === 'live' ||
      segments[0] === 'v')
  ) {
    candidate = segments[1];
  }

  return candidate && YT_ID_REGEX.test(candidate) ? candidate : null;
}

export function toYouTubeEmbedUrl(
  videoIdOrUrl: string | null | undefined,
  options: { autoplay?: boolean } = {}
): string | null {
  const id = extractYouTubeId(videoIdOrUrl);
  if (!id) return null;
  const params = new URLSearchParams({
    rel: '0',
    playsinline: '1',
  });
  if (options.autoplay !== false) {
    params.set('autoplay', '1');
  }
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?${params.toString()}`;
}

export function toYouTubeWatchUrl(videoIdOrUrl: string | null | undefined): string | null {
  const id = extractYouTubeId(videoIdOrUrl);
  if (!id) return null;
  return `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
}
