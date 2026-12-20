import Link from 'next/link';
import { Play } from 'lucide-react';
import SaveButton from './SaveButton';
import TmdbImage from './TmdbImage';

type PosterCardProps = {
  type: 'movie' | 'tv';
  id: number;
  title: string;
  poster: string | null;
  year?: string;
  rating: number;
  rank?: number;
  /** Show the content type ("Movie" / "TV") next to the year. */
  showType?: boolean;
  inRow?: boolean;
};

export default function PosterCard({ type, id, title, poster, year, rating, rank, showType, inRow }: PosterCardProps) {
  const watchHref = type === 'movie' ? `/watch/movie/${id}` : `/watch/tv/${id}/1/1`;
  const sizes = inRow ? '(max-width: 560px) 34vw, 180px' : '(max-width: 560px) 50vw, (max-width: 900px) 25vw, 180px';

  return (
    <article className="catalog-card">
      <Link href={`/${type}/${id}`} className="catalog-card-link" prefetch={false}>
        <div className="catalog-card-poster">
          <TmdbImage path={poster} size="w500" sizes={sizes} />
          {rank && <span className="catalog-card-rank" aria-label={`Trending rank ${rank}`}>#{rank}</span>}
        </div>
        <div className="catalog-card-info">
          <h3 title={title}>{title}</h3>
          <div className="catalog-card-meta">
            <span>{[showType ? (type === 'tv' ? 'TV' : 'Movie') : null, year].filter(Boolean).join(' · ')}</span>
            {rating > 0 && (
              <span className="catalog-card-rating" aria-label={`TMDB rating ${rating.toFixed(1)} out of 10`}>
                <span aria-hidden="true">★</span> {rating.toFixed(1)}
              </span>
            )}
          </div>
        </div>
      </Link>
      <div className="catalog-card-actions">
        <Link href={watchHref} className="icon-btn icon-btn--primary" aria-label={`Watch ${title}`} title="Watch now" prefetch={false}>
          <Play size={16} fill="currentColor" aria-hidden="true" />
        </Link>
        <SaveButton variant="icon" entry={{ type, id, title, poster, year, rating }} />
      </div>
    </article>
  );
}
