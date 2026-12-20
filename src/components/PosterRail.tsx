'use client';

import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export default function PosterRail({ title, href, children }: { title: string; href?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [previous, setPrevious] = useState(false);
  const [next, setNext] = useState(false);

  useEffect(() => {
    const row = ref.current;
    if (!row) return;

    function update() {
      if (!row) return;
      setPrevious(row.scrollLeft > 1);
      setNext(row.scrollLeft + row.clientWidth < row.scrollWidth - 1);
    }

    const observer = new ResizeObserver(update);
    observer.observe(row);
    row.addEventListener('scroll', update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      row.removeEventListener('scroll', update);
    };
  }, [children]);

  function move(direction: number) {
    const row = ref.current;
    if (!row) return;
    const distance = row.clientWidth - (row.firstElementChild?.clientWidth ?? 0);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollBy({ left: direction * distance, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  return (
    <section aria-label={title}>
      <div className="catalog-heading">
        <h2 className="section-heading">{title}</h2>
        <div className="rail-actions">
          {href && <Link href={href} className="see-all">See all</Link>}
          <button type="button" onClick={() => move(-1)} disabled={!previous} aria-label={`Previous titles in ${title}`}><ChevronLeft size={18} aria-hidden="true" /></button>
          <button type="button" onClick={() => move(1)} disabled={!next} aria-label={`Next titles in ${title}`}><ChevronRight size={18} aria-hidden="true" /></button>
        </div>
      </div>
      <div className="catalog-row" ref={ref}>{children}</div>
    </section>
  );
}
