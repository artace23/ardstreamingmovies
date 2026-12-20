import Image from 'next/image';
import { Play } from 'lucide-react';
import SaveButton from './SaveButton';
import TmdbImage from './TmdbImage';

type Props = {
  kind: 'movie' | 'tv';
  id: number;
  title: string;
  year?: string;
  rating: number;
  runtime?: string | null;
  genres: string[];
  overview: string;
  backdrop: string | null;
  poster: string | null;
};

/** Cinematic header shown above the player: backdrop, separate poster, real metadata. */
export default function WatchPreview({ kind, id, title, year, rating, runtime, genres, overview, backdrop, poster }: Props) {
  return (
    <section className="watch-preview" aria-label={`About ${title}`}>
      {backdrop && (
        <div className="watch-preview-art">
          <Image src={`https://image.tmdb.org/t/p/w1280${backdrop}`} alt="" fill priority sizes="100vw" />
        </div>
      )}
      <div className="page-width watch-preview-inner">
        <div className="watch-preview-poster"><TmdbImage path={poster} size="w342" alt={`${title} poster`} sizes="(max-width: 700px) 30vw, 200px" priority /></div>
        <div className="watch-preview-copy">
          <span className="badge">{kind === 'movie' ? 'Movie' : 'TV Series'}</span>
          <h1>{title}</h1>
          <p className="feature-meta">
            {year && <span>{year}</span>}
            {runtime && <span>{runtime}</span>}
            {genres.length > 0 && <span>{genres.slice(0, 3).join(' • ')}</span>}
            {rating > 0 && <span className="star-rating">★ {rating.toFixed(1)}</span>}
          </p>
          {overview && <p className="watch-preview-overview">{overview}</p>}
          <div className="hero-actions">
            <a className="btn-primary" href="#player"><Play size={16} fill="currentColor" aria-hidden="true" /> Watch Now</a>
            <SaveButton entry={{ type: kind, id, title, poster, year, rating }} />
          </div>
        </div>
      </div>
    </section>
  );
}
