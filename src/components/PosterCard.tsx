import Image from 'next/image';
import Link from 'next/link';

type PosterCardProps = {
  href: string;
  title: string;
  poster: string | null;
  year?: string;
  rating: number;
  rank?: number;
  label?: string;
  inRow?: boolean;
};

export default function PosterCard({ href, title, poster, year, rating, rank, label, inRow }: PosterCardProps) {
  return (
    <Link href={href} className="catalog-card" prefetch={false}>
      <div className="catalog-card-poster">
        {poster ? (
          <Image
            src={`https://image.tmdb.org/t/p/w500${poster}`}
            alt=""
            fill
            sizes={inRow ? '(max-width: 560px) 34vw, 180px' : '(max-width: 560px) 50vw, (max-width: 900px) 25vw, 180px'}
          />
        ) : (
          <svg className="catalog-card-placeholder" aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="m10 8 6 4-6 4z" />
          </svg>
        )}
        {rank && <span className="catalog-card-rank" aria-label={`Trending rank ${rank}`}>#{rank}</span>}
      </div>
      <div className="catalog-card-info">
        <h3 title={title}>{title}</h3>
        <div className="catalog-card-meta">
          <span>{[label, year].filter(Boolean).join(' · ')}</span>
          {rating > 0 && (
            <span className="catalog-card-rating" aria-label={`TMDB rating ${rating.toFixed(1)} out of 10`}>
              <span aria-hidden="true">★</span> {rating.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
