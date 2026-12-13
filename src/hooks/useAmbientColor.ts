import { useEffect, useState } from 'react';
import { tmdbImageUrl } from '@/src/lib/image';

const colorCache = new Map<number, string>();
const ACCENT_FALLBACK = 'var(--accent)';

function extractColor(image: HTMLImageElement): string {
  const canvas = document.createElement('canvas');
  canvas.width = 24;
  canvas.height = 24;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas is unavailable.');

  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  let red = 0;
  let green = 0;
  let blue = 0;
  let count = 0;

  for (let index = 0; index < data.length; index += 4) {
    const r = data[index];
    const g = data[index + 1];
    const b = data[index + 2];
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    if (data[index + 3] < 128 || brightness < 24 || brightness > 220) continue;
    red += r;
    green += g;
    blue += b;
    count++;
  }

  if (count === 0) throw new Error('No usable poster pixels were found.');
  return `rgb(${Math.round(red / count)} ${Math.round(green / count)} ${Math.round(blue / count)})`;
}

function loadPosterColor(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => {
      try {
        resolve(extractColor(image));
      } catch (error) {
        reject(error);
      }
    };
    image.onerror = () => reject(new Error('Poster color extraction failed.'));
    image.src = url;
  });
}

export function useAmbientColor(movieId: number, posterPath: string | null): string {
  const [color, setColor] = useState(colorCache.get(movieId) || ACCENT_FALLBACK);

  useEffect(() => {
    let active = true;
    const cached = colorCache.get(movieId);
    if (cached) {
      setColor(cached);
      return () => {
        active = false;
      };
    }

    const posterUrl = tmdbImageUrl(posterPath, 'w92');
    if (!posterUrl) {
      setColor(ACCENT_FALLBACK);
      return () => {
        active = false;
      };
    }

    loadPosterColor(posterUrl)
      .then((nextColor) => {
        colorCache.set(movieId, nextColor);
        if (active) setColor(nextColor);
      })
      .catch(() => {
        colorCache.set(movieId, ACCENT_FALLBACK);
        if (active) setColor(ACCENT_FALLBACK);
      });

    return () => {
      active = false;
    };
  }, [movieId, posterPath]);

  return color;
}
