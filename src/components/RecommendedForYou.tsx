'use client';

import { useEffect, useMemo, useState } from 'react';
import { useLibrary } from './LibraryProvider';
import PosterCard from './PosterCard';
import PosterRail from './PosterRail';

type Item = { id: number; media_type: 'movie' | 'tv'; title?: string; name?: string; poster_path: string | null; release_date?: string; first_air_date?: string; vote_average: number };

/** Built from what this user saved or opened. Guests with no activity see nothing here. */
export default function RecommendedForYou() {
  const { list, history, ready } = useLibrary();
  const seeds = useMemo(() => {
    const picked = [...history.slice(0, 2), ...list.slice(0, 2)];
    return [...new Set(picked.map(e => `${e.type}:${e.id}`))].join(',');
  }, [list, history]);
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    if (!ready || !seeds) { setItems([]); return; }
    const controller = new AbortController();
    fetch(`/api/recommended?seeds=${seeds}`, { signal: controller.signal })
      .then(res => (res.ok ? res.json() : { results: [] }))
      .then((data: { results: Item[] }) => setItems(data.results))
      .catch(() => undefined);
    return () => controller.abort();
  }, [ready, seeds]);

  if (items.length === 0) return null;
  return (
    <div className="catalog-collection">
      <PosterRail title="Recommended for You">
        {items.map(m => (
          <PosterCard key={`${m.media_type}-${m.id}`} type={m.media_type} id={m.id} title={m.title ?? m.name ?? ''} poster={m.poster_path}
            year={(m.release_date ?? m.first_air_date)?.slice(0, 4)} rating={m.vote_average} showType inRow />
        ))}
      </PosterRail>
    </div>
  );
}
