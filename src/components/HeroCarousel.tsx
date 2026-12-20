'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

export type HeroSlide = {
  key: string;
  kind: 'movie' | 'tv';
  title: string;
  year?: string;
  rating: number;
  overview: string;
  backdrop: string;
  genres: string[];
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
                  {slide.genres.length > 0 && <span>{slide.genres.join(' • ')}</span>}
                  {slide.rating > 0 && <span className="star-rating">★ {slide.rating.toFixed(1)}</span>}
                </p>
                {slide.overview && <p className="feature-overview">{slide.overview}</p>}
                <div className="hero-actions">
                  <Link className="btn-primary" href={slide.watchHref} tabIndex={active ? 0 : -1}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4l14 8-14 8z" /></svg> Watch Now
                  </Link>
                  <Link className="btn-secondary" href={slide.detailHref} tabIndex={active ? 0 : -1}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.01" strokeLinecap="round" /></svg> More Info
                  </Link>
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
            <button type="button" onClick={() => go(index - 1)} aria-label="Previous featured title">←</button>
            <button type="button" onClick={() => go(index + 1)} aria-label="Next featured title">→</button>
          </div>
        </div>
      )}
    </section>
  );
}
