'use client';

import { useRouter } from 'next/navigation';
import type { Genre } from '@/lib/types';

type Props = { params: Record<string, string>; year: string; genre: string; genres: Genre[]; years: string[] };

export default function SearchFilters({ params, year, genre, genres, years }: Props) {
  const router = useRouter();

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    next.delete('page');
    if (value) next.set(key, value); else next.delete(key);
    router.push(`/search?${next.toString()}`);
  }

  return (
    <div className="explore-selects">
      <label>
        <span>Genre</span>
        <select value={genre} onChange={e => update('genre', e.target.value)}>
          <option value="">Any genre</option>
          {genres.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </label>
      <label>
        <span>Release year</span>
        <select value={year} onChange={e => update('year', e.target.value)}>
          <option value="">Any year</option>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </label>
    </div>
  );
}
