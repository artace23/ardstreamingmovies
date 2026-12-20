import type { Metadata } from 'next';
import Link from 'next/link';
import { SearchX, TriangleAlert } from 'lucide-react';
import PosterCard from '@/components/PosterCard';
import SearchFilters from '@/components/SearchFilters';
import { tmdb, titleOf, yearOf, type Media } from '@/lib/tmdb';
import type { Genre } from '@/lib/types';

export const metadata: Metadata = { title: 'Search – ArdStreaming' };

type Search = { q?: string; type?: string; year?: string; genre?: string; page?: string };
type Hit = Media & { genre_ids?: number[]; popularity?: number };
type Page = { results: Hit[]; total_pages: number };

const MAX_PAGES = 20;

export default async function SearchPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const query = (sp.q ?? '').trim().slice(0, 100);
  const type = sp.type === 'movie' || sp.type === 'tv' ? sp.type : 'all';
  const year = /^\d{4}$/.test(sp.year ?? '') ? (sp.year as string) : '';
  const genre = /^\d+$/.test(sp.genre ?? '') ? Number(sp.genre) : 0;
  const page = Math.min(MAX_PAGES, Math.max(1, parseInt(sp.page ?? '1', 10) || 1));

  const base: Record<string, string> = { ...(query && { q: query }), ...(type !== 'all' && { type }), ...(year && { year }), ...(genre && { genre: String(genre) }) };
  const href = (over: Record<string, string | undefined>) => {
    const q = new URLSearchParams(base);
    for (const [k, v] of Object.entries(over)) { if (v) q.set(k, v); else q.delete(k); }
    return `/search?${q.toString()}`;
  };

  // Only the filters TMDB search supports: type, release year (movie / first-air year), plus genre applied to the returned page.
  let movies: Page | null = null;
  let shows: Page | null = null;
  let genres: Genre[] = [];
  if (query) {
    [movies, shows] = await Promise.all([
      type !== 'tv' ? tmdb<Page>('/search/movie', { query, page, primary_release_year: year }) : null,
      type !== 'movie' ? tmdb<Page>('/search/tv', { query, page, first_air_date_year: year }) : null,
    ]);
    const lists = await Promise.all([tmdb<{ genres: Genre[] }>('/genre/movie/list'), tmdb<{ genres: Genre[] }>('/genre/tv/list')]);
    genres = [...new Map([...(lists[0]?.genres ?? []), ...(lists[1]?.genres ?? [])].map(g => [g.id, g])).values()].sort((a, b) => a.name.localeCompare(b.name));
  }

  const failed = Boolean(query) && (type === 'all' ? !movies && !shows : type === 'movie' ? !movies : !shows);
  const tagged = [
    ...(movies?.results ?? []).map(m => ({ ...m, kind: 'movie' as const })),
    ...(shows?.results ?? []).map(m => ({ ...m, kind: 'tv' as const })),
  ]
    .filter(m => (!genre || m.genre_ids?.includes(genre)))
    .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
  const totalPages = Math.min(MAX_PAGES, Math.max(movies?.total_pages ?? 1, shows?.total_pages ?? 1));

  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 60 }, (_, i) => String(thisYear - i));

  return (
    <div className="page-width search-page">
      <header className="search-heading">
        <h1>{query ? `Results for “${query}”` : 'Search'}</h1>
        {query && !failed && <p>{tagged.length} {tagged.length === 1 ? 'title' : 'titles'} on this page</p>}
      </header>

      {query && (
        <div className="explore-head search-controls">
          <div className="genre-filter" role="group" aria-label="Type">
            {([['all', 'All'], ['movie', 'Movies'], ['tv', 'TV Shows']] as const).map(([value, label]) => (
              <Link key={value} className="filter-chip" href={href({ type: value === 'all' ? undefined : value, page: undefined })} aria-current={type === value ? 'page' : undefined}>{label}</Link>
            ))}
          </div>
          <SearchFilters params={base} year={year} genre={genre ? String(genre) : ''} genres={genres} years={years} />
        </div>
      )}

      {failed ? (
        <div className="empty-state search-empty" role="alert">
          <TriangleAlert size={24} aria-hidden="true" />
          <p>Search is unavailable right now. Please try again in a moment.</p>
          <Link className="btn-secondary" href={href({})}>Try again</Link>
        </div>
      ) : tagged.length > 0 ? (
        <>
          <div className="catalog-grid explore-grid">
            {tagged.map(m => (
              <PosterCard key={`${m.kind}-${m.id}`} type={m.kind} id={m.id} title={titleOf(m)} poster={m.poster_path} year={yearOf(m)} rating={m.vote_average} showType />
            ))}
          </div>
          {totalPages > 1 && (
            <nav className="pagination" aria-label="Pagination">
              {page > 1 && <Link href={href({ page: String(page - 1) })} aria-label="Previous page">‹</Link>}
              <span className="pagination-gap">Page {page} of {totalPages}</span>
              {page < totalPages && <Link href={href({ page: String(page + 1) })} aria-label="Next page">›</Link>}
            </nav>
          )}
        </>
      ) : (
        <div className="empty-state search-empty" role="status">
          <SearchX size={24} aria-hidden="true" />
          <p>{query ? 'No movies or TV shows matched your search and filters.' : 'Use the search field to find a movie or TV show.'}</p>
          {query && (year || genre) && <Link className="btn-secondary" href={href({ year: undefined, genre: undefined })}>Clear filters</Link>}
        </div>
      )}
    </div>
  );
}
