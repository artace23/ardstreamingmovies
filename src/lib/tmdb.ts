import type { Movie, TVShow } from './types';

export type Media = Movie | TVShow;
export type MediaType = 'movie' | 'tv';

const BASE = 'https://api.themoviedb.org/3';

export async function tmdb<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T | null> {
  const url = new URL(BASE + path);
  url.searchParams.set('api_key', process.env.NEXT_PUBLIC_TMDB_API_KEY ?? '');
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
  }
  try {
    const res = await fetch(url, { next: { revalidate: 1800 } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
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
