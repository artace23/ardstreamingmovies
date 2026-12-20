'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Clapperboard, Menu, Search, X } from 'lucide-react';
import SearchBar from './SearchBar';
import UserMenu from './UserMenu';

// Pages whose first section is a full-bleed backdrop: the header floats over it until you scroll.
const OVERLAY = /^\/(?:$|movie\/|tv\/|watch\/)/;

export default function Navbar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const type = searchParams.get('type');
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the mobile panels when the route changes.
  useEffect(() => { setMenuOpen(false); setSearchOpen(false); }, [pathname, searchParams]);

  const onTv = pathname.startsWith('/tv/') || pathname.startsWith('/watch/tv/');
  const onMovie = pathname.startsWith('/movie/') || (pathname.startsWith('/watch/') && !onTv);
  const exploring = pathname === '/explore';
  const current = {
    home: pathname === '/',
    movies: onMovie || (exploring && type === 'movie'),
    tv: onTv || (exploring && type === 'tv'),
    genres: exploring && !type,
    list: pathname === '/my-list',
  };

  const links = [
    { href: '/', label: 'Home', on: current.home },
    { href: '/explore?type=movie', label: 'Movies', on: current.movies },
    { href: '/explore?type=tv', label: 'TV Shows', on: current.tv },
    { href: '/explore', label: 'Genres', on: current.genres },
    { href: '/my-list', label: 'My List', on: current.list },
  ];

  const overlay = OVERLAY.test(pathname);
  const solid = !overlay || scrolled || menuOpen || searchOpen;

  return (
    <header className="site-header" data-overlay={overlay} data-solid={solid}>
      <nav className="site-nav page-width" aria-label="Main navigation">
        <Link className="site-brand" href="/" aria-label="ArdStreaming home">
          <Clapperboard size={24} aria-hidden="true" />
          <span>Ard<b>Streaming</b></span>
        </Link>
        <div className="site-nav-links" id="site-menu" data-open={menuOpen}>
          {links.map(link => <Link key={link.href} href={link.href} aria-current={link.on ? 'page' : undefined}>{link.label}</Link>)}
        </div>
        <div className="site-nav-search" data-open={searchOpen}><SearchBar /></div>
        <div className="site-nav-tools">
          <button type="button" className="icon-btn nav-mobile-only" aria-label={searchOpen ? 'Close search' : 'Open search'} aria-expanded={searchOpen}
            onClick={() => { setSearchOpen(o => !o); setMenuOpen(false); }}>
            {searchOpen ? <X size={18} aria-hidden="true" /> : <Search size={18} aria-hidden="true" />}
          </button>
          <UserMenu />
          <button type="button" className="icon-btn nav-mobile-only" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="site-menu"
            onClick={() => { setMenuOpen(o => !o); setSearchOpen(false); }}>
            {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </nav>
    </header>
  );
}
