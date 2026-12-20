'use client';

import { useRouter } from 'next/navigation';

type Props = {
  params: Record<string, string>;
  sort: string;
  year: string;
  years: string[];
};

const SORTS = [
  { value: 'popularity.desc', label: 'Popular' },
  { value: 'vote_average.desc', label: 'Top rated' },
  { value: 'primary_release_date.desc', label: 'Newest' },
  { value: 'primary_release_date.asc', label: 'Oldest' },
];

export default function ExploreSelects({ params, sort, year, years }: Props) {
  const router = useRouter();

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    next.delete('page');
    if (value) next.set(key, value); else next.delete(key);
    router.push(`/explore?${next.toString()}`);
  }

  return (
    <div className="explore-selects">
      <label>
        <span>Sort by</span>
        <select value={sort} onChange={e => update('sort', e.target.value)}>
          {SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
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
