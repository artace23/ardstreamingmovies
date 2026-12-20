import { NextResponse } from 'next/server';
import { isValidId, list } from '@/lib/tmdb';

// GET /api/recommended?seeds=movie:603,tv:1396 → titles TMDB recommends for those seeds.
export async function GET(request: Request) {
  const seeds = (new URL(request.url).searchParams.get('seeds') ?? '')
    .split(',')
    .map(seed => seed.split(':'))
    .filter(([type, id]) => (type === 'movie' || type === 'tv') && id && isValidId(id))
    .slice(0, 4);
  if (seeds.length === 0) return NextResponse.json({ results: [] });

  const known = new Set(seeds.map(([type, id]) => `${type}:${id}`));
  const batches = await Promise.all(seeds.map(([type, id]) => list(`/${type}/${id}/recommendations`).then(r => r.map(m => ({ ...m, media_type: type })))));

  const seen = new Set<string>();
  const results = [];
  // Interleave so every seed contributes, then drop duplicates and the seeds themselves.
  for (let i = 0; i < 20; i++) {
    for (const batch of batches) {
      const item = batch[i];
      const key = item && `${item.media_type}:${item.id}`;
      if (item && !seen.has(key) && !known.has(key) && item.poster_path) { seen.add(key); results.push(item); }
    }
  }
  return NextResponse.json({ results: results.slice(0, 18) }, { headers: { 'Cache-Control': 'public, s-maxage=1800' } });
}
