import type { Metadata } from 'next';
import Link from 'next/link';
import ExploreSelects from '@/components/ExploreSelects';
import PosterCard from '@/components/PosterCard';
import { list, titleOf, tmdb, yearOf } from '@/lib/tmdb';
import type { Genre } from '@/lib/types';

export const metadata: Metadata = { title: 'Explore – ArdStreaming' };

type Search = { type?: string; genre?: string; sort?: string; year?: string; lang?: string; page?: string };

const MAX_PAGES = 20;

export default async function Explore({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const type = sp.type === 'tv' ? 'tv' : 'movie';
  const genre = /^\d+$/.test(sp.genre ?? '') ? (sp.genre as string) : '';
  const sort = sp.sort && /^[a-z_]+\.(asc|desc)$/.test(sp.sort) ? sp.sort : 'popularity.desc';
  const year = /^\d{4}$/.test(sp.year ?? '') ? (sp.year as string) : '';
  const lang = /^[a-z]{2}$/.test(sp.lang ?? '') ? (sp.lang as string) : '';
  const page = Math.min(MAX_PAGES, Math.max(1, parseInt(sp.page ?? '1', 10) || 1));

  const dateField = type === 'tv' ? 'first_air_date' : 'primary_release_date';
  const [genres, data] = await Promise.all([
    tmdb<{ genres: Genre[] }>(`/genre/${type}/list`),
    tmdb<{ results: Awaited<ReturnType<typeof list>>; total_pages: number }>(`/discover/${type}`, {
      with_genres: genre,
      with_original_language: lang,
      // Date sorts must not surface titles that haven't been released yet.
      [`${dateField}.lte`]: sort.includes('release_date') || sort.includes('first_air_date') ? new Date().toISOString().slice(0, 10) : undefined,
      sort_by: sort.replace('primary_release_date', dateField),
      [type === 'tv' ? 'first_air_date_year' : 'primary_release_year']: year,
      'vote_count.gte': sort.startsWith('vote_average') ? 300 : undefined,
      page,
    }),
  ]);

  const results = data?.results ?? [];
  const totalPages = Math.min(MAX_PAGES, data?.total_pages ?? 1);
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 40 }, (_, i) => String(thisYear - i));

  const base: Record<string, string> = { type, ...(genre && { genre }), ...(sort !== 'popularity.desc' && { sort }), ...(year && { year }), ...(lang && { lang }) };
  const href = (over: Record<string, string | undefined>) => {
    const q = new URLSearchParams({ ...base });
    for (const [k, v] of Object.entries(over)) { if (v) q.set(k, v); else q.delete(k); }
    return `/explore?${q.toString()}`;
  };

  // Compact page list: 1 … current-1 current current+1 … last
  const pages = [...new Set([1, page - 1, page, page + 1, totalPages])].filter(p => p >= 1 && p <= totalPages).sort((a, b) => a - b);

  return (
    <div className="page-width explore-page">
      <header className="explore-head">
        <div>
          <h1>Explore</h1>
          <p>Browse and discover movies and TV shows</p>
        </div>
        <ExploreSelects params={base} sort={sort} year={year} years={years} />
      </header>

      <div className="explore-filters">
        <div className="genre-filter" role="group" aria-label="Type">
          <Link href={href({ type: 'movie', genre: undefined, page: undefined })} aria-current={type === 'movie' ? 'page' : undefined} className="filter-chip">Movies</Link>
          <Link href={href({ type: 'tv', genre: undefined, page: undefined })} aria-current={type === 'tv' ? 'page' : undefined} className="filter-chip">TV Shows</Link>
        </div>
        <div className="genre-filter" role="group" aria-label="Genres">
          <Link href={href({ genre: undefined, page: undefined })} aria-current={!genre ? 'page' : undefined} className="filter-chip">All Genres</Link>
          {(genres?.genres ?? []).map(g => (
            <Link key={g.id} href={href({ genre: String(g.id), page: undefined })} aria-current={genre === String(g.id) ? 'page' : undefined} className="filter-chip">{g.name}</Link>
          ))}
        </div>
      </div>

      {results.length > 0 ? (
        <div className="catalog-grid explore-grid">
          {results.map(m => (
            <PosterCard key={m.id} type={type} id={m.id} title={titleOf(m)} poster={m.poster_path} year={yearOf(m)} rating={m.vote_average} />
          ))}
        </div>
      ) : (
        <p className="empty-state" role="status">{data ? 'No titles matched these filters.' : 'Titles couldn’t be loaded right now. Please try again in a moment.'}</p>
      )}

      {totalPages > 1 && (
        <nav className="pagination" aria-label="Pagination">
          {page > 1 && <Link href={href({ page: String(page - 1) })} aria-label="Previous page">‹</Link>}
          {pages.map((p, i) => (
            <span key={p} className="pagination-item">
              {i > 0 && p - pages[i - 1] > 1 && <span className="pagination-gap" aria-hidden="true">…</span>}
              <Link href={href({ page: String(p) })} aria-current={p === page ? 'page' : undefined}>{p}</Link>
            </span>
          ))}
          {page < totalPages && <Link href={href({ page: String(page + 1) })} aria-label="Next page">›</Link>}
        </nav>
      )}
    </div>
  );
}
