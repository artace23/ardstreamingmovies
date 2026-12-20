'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import SearchBar from './SearchBar';

export default function Navbar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const type = searchParams.get('type');

  const onTv = pathname.startsWith('/tv/') || pathname.startsWith('/watch/tv/');
  const onMovie = pathname.startsWith('/movie/') || (pathname.startsWith('/watch/') && !onTv);
  const exploring = pathname === '/explore';

  const current = {
    home: pathname === '/',
    movies: onMovie || (exploring && type !== 'tv' && !searchParams.get('genre')),
    tv: onTv || (exploring && type === 'tv'),
    genres: exploring && type !== 'tv' && !!searchParams.get('genre'),
  };
  const mark = (on: boolean) => (on ? 'page' : undefined);

  return (
    <header className="site-header">
      <nav className="site-nav page-width" aria-label="Main navigation">
        <Link className="site-brand" href="/" aria-label="ArdStreaming home">
          <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 3l16 9-16 9z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M9 8.5l7 3.5-7 3.5z" fill="currentColor" />
          </svg>
          <span>Ard<b>Streaming</b></span>
        </Link>
        <div className="site-nav-links">
          <Link href="/" aria-current={mark(current.home)}>Home</Link>
          <Link href="/explore?type=movie" aria-current={mark(current.movies)}>Movies</Link>
          <Link href="/explore?type=tv" aria-current={mark(current.tv)}>TV Shows</Link>
          <Link href="/explore" aria-current={mark(exploring && !type && !current.genres)}>Genres</Link>
        </div>
        <div className="site-nav-search"><SearchBar /></div>
      </nav>
    </header>
  );
}
