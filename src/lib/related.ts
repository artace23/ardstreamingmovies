import { isReleased, releaseDateOf, type Curated, type Item } from './curate';
import { list, tmdb, type MediaType } from './tmdb';

type Base = {
  id: number;
  genres?: { id: number }[];
  original_language?: string;
  belongs_to_collection?: { id: number } | null;
  keywords?: { keywords?: { id: number }[]; results?: { id: number }[] };
};

const MIN_RESULTS = 6;

const log10 = (n: number) => Math.log10(Math.max(n, 1));

/**
 * Titles related to one movie or show, best match first.
 *
 * Signals, strongest first: same collection/franchise, TMDB's own recommendations,
 * shared keywords, genre overlap, TMDB's "similar" list. Quality (votes, rating) only
 * breaks ties between titles that are already related. A title with no real link is
 * dropped instead of padding the row; when few matches exist, a genre-based discover
 * query tops it up, and that is still subject to the same genre-overlap check.
 */
export async function relatedTitles(type: MediaType, id: number, limit = 12): Promise<Curated[]> {
  const base = await tmdb<Base>(`/${type}/${id}`, { append_to_response: 'keywords' });
  if (!base) return list(`/${type}/${id}/recommendations`).then(r => tag(r, type).slice(0, limit));

  const genreIds = (base.genres ?? []).map(g => g.id);
  const keywordIds = (base.keywords?.keywords ?? base.keywords?.results ?? []).map(k => k.id).slice(0, 4);
  const collectionId = type === 'movie' ? base.belongs_to_collection?.id : undefined;

  const [recs, similar, collection, byKeyword] = await Promise.all([
    list(`/${type}/${id}/recommendations`),
    list(`/${type}/${id}/similar`),
    collectionId ? tmdb<{ parts: Item[] }>(`/collection/${collectionId}`) : null,
    keywordIds.length ? list(`/discover/${type}`, { with_keywords: keywordIds.join('|'), sort_by: 'vote_count.desc', 'vote_count.gte': 200 }) : [],
  ]);

  const sources = {
    collection: new Set((collection?.parts ?? []).map(m => m.id)),
    recs: new Set(recs.map(m => m.id)),
    similar: new Set(similar.map(m => m.id)),
    keyword: new Set(byKeyword.map(m => m.id)),
    genreFallback: new Set<number>(),
  };

  const candidates = new Map<number, Item>();
  for (const m of [...(collection?.parts ?? []), ...recs, ...byKeyword, ...similar] as Item[]) candidates.set(m.id, m);

  const score = (m: Item): number | null => {
    if (m.id === id || !m.poster_path) return null;
    if (!isReleased(releaseDateOf(m))) return null;

    const inCollection = sources.collection.has(m.id);
    const shared = (m.genre_ids ?? []).filter(g => genreIds.includes(g)).length;
    const union = new Set([...(m.genre_ids ?? []), ...genreIds]).size || 1;
    const jaccard = shared / union;
    const linked = sources.recs.has(m.id) || sources.keyword.has(m.id) || sources.similar.has(m.id) || sources.genreFallback.has(m.id);

    if (!inCollection) {
      if (genreIds.length > 0 && shared === 0) return null; // no theme in common
      const votes = m.vote_count ?? 0;
      if (m.vote_average < 6) return null; // weak titles aren't worth recommending
      const recommended = sources.recs.has(m.id) && votes >= 30;
      // Keyword/similar/genre matches are weaker evidence, so they need real audience and real genre overlap.
      const corroborated = linked && votes >= 150 && jaccard >= 0.34;
      if (!recommended && !corroborated) return null;
    }

    return (inCollection ? 100 : 0)
      + (sources.recs.has(m.id) ? 18 : 0)
      + (sources.keyword.has(m.id) ? 14 : 0)
      + (sources.similar.has(m.id) ? 8 : 0)
      + jaccard * 40
      + (m.original_language && m.original_language === base.original_language ? 4 : 0)
      + (Math.min(m.vote_average, 9) / 9) * 14
      + (Math.min(log10((m.vote_count ?? 0) + 1), 4) / 4) * 12;
  };

  const rank = (items: Iterable<Item>) =>
    [...items]
      .map(m => ({ m, s: score(m) }))
      .filter((x): x is { m: Item; s: number } => x.s !== null)
      .sort((a, b) => b.s - a.s)
      .map(x => x.m);

  let ranked = rank(candidates.values());

  // Too little metadata to link titles: fall back to well-reviewed titles in the same genres.
  if (ranked.length < MIN_RESULTS && genreIds.length > 0) {
    const fallback = await list(`/discover/${type}`, {
      with_genres: genreIds.slice(0, 2).join(','),
      sort_by: 'vote_count.desc',
      'vote_count.gte': 300,
      with_original_language: base.original_language,
    });
    for (const m of fallback as Item[]) {
      sources.genreFallback.add(m.id);
      if (!candidates.has(m.id)) candidates.set(m.id, m);
    }
    ranked = rank(candidates.values());
  }

  return tag(ranked, type).slice(0, limit);
}

const tag = (items: Item[], type: MediaType): Curated[] => items.filter(m => m.poster_path).map(m => ({ ...m, media_type: type }));
