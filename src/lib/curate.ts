import type { Media, MediaType } from './tmdb';

/** A TMDB list entry with the optional fields the curation helpers read. */
export type Item = Media & {
  media_type?: MediaType;
  genre_ids?: number[];
  vote_count?: number;
  popularity?: number;
  release_date?: string;
  first_air_date?: string;
};

export type Curated = Item & { media_type: MediaType };

export const todayIso = () => new Date().toISOString().slice(0, 10);

/** True only for a well-formed YYYY-MM-DD date that is not in the future. */
export const isReleased = (date: string | undefined | null, today = todayIso()) =>
  !!date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= today;

export const releaseDateOf = (m: Item) => m.release_date ?? m.first_air_date;

/** TMDB genre ids used to separate kinds of TV programming. */
export const TV_GENRE = { animation: 16, drama: 18, news: 10763, reality: 10764, soap: 10766, talk: 10767 } as const;

/**
 * Hands each title to the first homepage section that claims it, so rows don't repeat
 * one another. If dedupe would leave a row thinner than `min`, it is topped up with
 * already-shown titles (in source order) rather than being left sparse: relevance first.
 */
export class Curator {
  private seen = new Set<string>();

  private key = (type: MediaType, id: number) => `${type}:${id}`;

  /** Reserve titles (e.g. the hero) without rendering them in a row. */
  reserve(items: Item[], type?: MediaType) {
    for (const m of items) {
      const t = type ?? m.media_type;
      if (t) this.seen.add(this.key(t, m.id));
    }
  }

  claim(items: Item[], type?: MediaType, { limit = 20, min = 8 }: { limit?: number; min?: number } = {}): Curated[] {
    const usable: Curated[] = [];
    const ids = new Set<string>();
    for (const m of items) {
      const t = type ?? m.media_type;
      if (!t || !m.poster_path) continue;
      const date = releaseDateOf(m);
      if (date && !isReleased(date)) continue; // announced but not out yet
      const k = this.key(t, m.id);
      if (ids.has(k)) continue; // same title twice in the source
      ids.add(k);
      usable.push({ ...m, media_type: t });
    }

    const fresh = usable.filter(m => !this.seen.has(this.key(m.media_type, m.id)));
    const picked = fresh.length >= min ? fresh : [...fresh, ...usable.filter(m => this.seen.has(this.key(m.media_type, m.id)))].slice(0, Math.max(min, fresh.length));
    const result = picked.slice(0, limit);
    for (const m of result) this.seen.add(this.key(m.media_type, m.id));
    return result;
  }
}
