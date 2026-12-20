import type { Movie, TVShow } from './types';

export type Media = Movie | TVShow;
export type MediaType = 'movie' | 'tv';

const BASE = 'https://api.themoviedb.org/3';
const TIMEOUT_MS = 8000;
const MAX_ATTEMPTS = 3;

// Server-only key. NEXT_PUBLIC_TMDB_API_KEY stays supported so existing deployments keep working.
const apiKey = () => process.env.TMDB_API_KEY ?? process.env.NEXT_PUBLIC_TMDB_API_KEY ?? '';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** TMDB ids are positive integers; reject anything else before it reaches a URL. */
export const isValidId = (value: string) => /^\d{1,10}$/.test(value);

/**
 * Fetches a TMDB endpoint with a timeout, retries for transient failures
 * (network errors, 5xx, 429 with Retry-After) and Next's data cache.
 * Resolves to null when the data is unavailable, so pages can show a fallback.
 */
export async function tmdb<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T | null> {
  const url = new URL(BASE + path);
  url.searchParams.set('api_key', apiKey());
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
  }

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const res = await fetch(url, { next: { revalidate: 1800 }, signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (res.ok) return (await res.json()) as T;
      if (res.status !== 429 && res.status < 500) return null; // 404, 401…: retrying will not help
      if (attempt < MAX_ATTEMPTS) {
        const retryAfter = Number(res.headers.get('retry-after'));
        await sleep(Math.min(retryAfter > 0 ? retryAfter * 1000 : 400 * attempt, 3000));
      }
    } catch {
      if (attempt < MAX_ATTEMPTS) await sleep(300 * attempt);
    }
  }
  return null;
}

export async function list(path: string, params?: Record<string, string | number | undefined>) {
  const data = await tmdb<{ results: Media[]; total_pages?: number }>(path, params);
  return data?.results ?? [];
}

export const isMovie = (m: Media): m is Movie => 'title' in m;
export const titleOf = (m: Media) => (isMovie(m) ? m.title : m.name);
export const yearOf = (m: Media) => (isMovie(m) ? m.release_date : m.first_air_date)?.slice(0, 4);

export const LANGUAGES: Record<string, string> = {
  en: 'English', es: 'Spanish', fr: 'French', de: 'German', it: 'Italian', ja: 'Japanese',
  ko: 'Korean', zh: 'Chinese', hi: 'Hindi', pt: 'Portuguese', ru: 'Russian', tl: 'Filipino',
  th: 'Thai', tr: 'Turkish', ar: 'Arabic', sv: 'Swedish', da: 'Danish', nl: 'Dutch',
};

export function formatRuntime(minutes?: number) {
  return minutes ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : null;
}

export function formatDate(date?: string) {
  if (!date) return null;
  return new Date(date + 'T00:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}
