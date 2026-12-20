'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Info, Play } from 'lucide-react';
import SaveButton from './SaveButton';

export type HeroSlide = {
  key: string;
  kind: 'movie' | 'tv';
  title: string;
  year?: string;
  rating: number;
  overview: string;
  backdrop: string;
  genres: string[];
  runtime?: string;
  poster: string | null;
  id: number;
  watchHref: string;
  detailHref: string;
};

export default function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  const go = useCallback((next: number) => setIndex((next + count) % count), [count]);

  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setIndex(i => (i + 1) % count), 8000);
    return () => clearInterval(timer);
  }, [paused, count]);

  if (count === 0) return null;

  return (
    <section
      className="hero"
      aria-roledescription="carousel"
      aria-label="Featured titles"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {slides.map((slide, i) => {
        const active = i === index;
        return (
          <div key={slide.key} className="hero-slide" data-active={active} aria-hidden={!active} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${count}`}>
            <div className="hero-art">
              <Image src={`https://image.tmdb.org/t/p/original${slide.backdrop}`} alt="" fill priority={i === 0} sizes="100vw" />
            </div>
            <div className="page-width hero-inner">
              <div className="hero-copy">
                <span className="badge">{slide.kind === 'movie' ? 'Featured movie' : 'Featured series'}</span>
                <h1>{slide.title}</h1>
                <p className="feature-meta">
                  {slide.year && <span>{slide.year}</span>}
                  {slide.runtime && <span>{slide.runtime}</span>}
                  {slide.genres.length > 0 && <span>{slide.genres.join(' • ')}</span>}
                  {slide.rating > 0 && <span className="star-rating">★ {slide.rating.toFixed(1)}</span>}
                </p>
                {slide.overview && <p className="feature-overview">{slide.overview}</p>}
                <div className="hero-actions">
                  <Link className="btn-primary" href={slide.watchHref} tabIndex={active ? 0 : -1}>
                    <Play size={16} fill="currentColor" aria-hidden="true" /> Watch Now
                  </Link>
                  <Link className="btn-secondary" href={slide.detailHref} tabIndex={active ? 0 : -1}>
                    <Info size={16} aria-hidden="true" /> More Info
                  </Link>
                  <SaveButton entry={{ type: slide.kind, id: slide.id, title: slide.title, poster: slide.poster, year: slide.year, rating: slide.rating }} />
                </div>
              </div>
            </div>
          </div>
        );
      })}
      {count > 1 && (
        <div className="page-width hero-controls">
          <div className="hero-dots">
            {slides.map((slide, i) => (
              <button key={slide.key} type="button" aria-label={`Show ${slide.title}`} aria-current={i === index} onClick={() => go(i)} />
            ))}
          </div>
          <div className="rail-actions">
            <button type="button" onClick={() => go(index - 1)} aria-label="Previous featured title"><ChevronLeft size={18} aria-hidden="true" /></button>
            <button type="button" onClick={() => go(index + 1)} aria-label="Next featured title"><ChevronRight size={18} aria-hidden="true" /></button>
          </div>
        </div>
      )}
    </section>
  );
}
