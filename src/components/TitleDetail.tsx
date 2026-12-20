import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Play } from 'lucide-react';
import type { Movie, TVShow } from '@/lib/types';
import { LANGUAGES, formatDate, formatRuntime } from '@/lib/tmdb';
import CastRail from './CastRail';
import DetailsList, { type DetailRow } from './DetailsList';
import PosterCard from './PosterCard';
import PosterRail from './PosterRail';
import SaveButton from './SaveButton';
import ScrollToTop from './ScrollToTop';
import TmdbImage from './TmdbImage';

type Props = {
  title: Movie | TVShow;
  similar: (Movie | TVShow)[];
  recommended?: (Movie | TVShow)[];
  children?: ReactNode;
};

export function detailRows(title: Movie | TVShow): DetailRow[] {
  const movie = 'title' in title ? title : null;
  const show = 'name' in title ? title : null;
  const director = title.credits?.crew.find(c => c.job === 'Director')?.name;
  return [
    { label: movie ? 'Release Date' : 'First Aired', value: formatDate(movie?.release_date ?? show?.first_air_date) },
    { label: 'Runtime', value: formatRuntime(movie?.runtime) },
    { label: 'Seasons', value: show?.number_of_seasons ? String(show.number_of_seasons) : null },
    { label: 'Genre', value: title.genres?.map(g => g.name).join(', ') },
    { label: movie ? 'Director' : 'Created By', value: movie ? director : show?.created_by?.map(c => c.name).join(', ') },
    { label: 'Language', value: title.original_language ? LANGUAGES[title.original_language] ?? title.original_language.toUpperCase() : null },
  ];
}

export default function TitleDetail({ title, similar, recommended = [], children }: Props) {
  const movie = 'title' in title ? title : null;
  const show = 'name' in title ? title : null;
  const name = movie?.title ?? show?.name;
  const year = (movie?.release_date ?? show?.first_air_date)?.slice(0, 4);
  const length = formatRuntime(movie?.runtime) ?? (show?.number_of_seasons ? `${show.number_of_seasons} ${show.number_of_seasons === 1 ? 'season' : 'seasons'}` : null);
  const watchHref = movie ? (movie.imdb_id ? `/watch/${movie.imdb_id}` : null) : `/watch/tv/${show!.id}/1/1`;

  return (
    <>
      <ScrollToTop />
      <section className="title-detail">
        {title.backdrop_path && (
          <div className="title-detail-art">
            <Image src={`https://image.tmdb.org/t/p/original${title.backdrop_path}`} alt="" fill priority sizes="100vw" />
          </div>
        )}
        <div className="page-width title-detail-inner">
          <div className="title-detail-layout">
            <div className="title-detail-poster">
              <TmdbImage path={title.poster_path} size="w500" alt={`${name} poster`} sizes="(max-width: 520px) 40vw, 260px" priority />
            </div>
            <div className="title-detail-copy">
              <span className="badge">{movie ? 'Movie' : 'TV Series'}</span>
              <h1>{name}</h1>
              <p className="feature-meta">
                {year && <span>{year}</span>}
                {title.genres && title.genres.length > 0 && <span>{title.genres.slice(0, 3).map(g => g.name).join(' / ')}</span>}
                {length && <span>{length}</span>}
                {title.vote_average > 0 && <span className="star-rating">★ {title.vote_average.toFixed(1)}</span>}
              </p>
              {title.overview && <p className="title-overview">{title.overview}</p>}
              {watchHref && (
                <div className="hero-actions">
                  <Link className="btn-primary" href={watchHref}>
                    <Play size={16} fill="currentColor" aria-hidden="true" />
                    {movie ? 'Watch Now' : 'Watch S1 E1'}
                  </Link>
                  <SaveButton entry={{ type: movie ? 'movie' : 'tv', id: title.id, title: name ?? '', poster: title.poster_path, year, rating: title.vote_average }} />
                </div>
              )}
            </div>
            <DetailsList rows={detailRows(title)} />
          </div>
        </div>
      </section>
      <div className="page-width detail-content">
        <CastRail cast={title.credits?.cast ?? []} />
        {children}
        {[
          { heading: 'Recommended for You', items: recommended },
          { heading: movie ? 'Similar Movies' : 'Similar TV Shows', items: similar },
        ].map(({ heading, items }, i, all) => {
          // Skip titles already shown in an earlier rail.
          const shown = new Set(all.slice(0, i).flatMap(rail => rail.items.map(m => m.id)));
          const fresh = items.filter(m => !shown.has(m.id) && m.poster_path).slice(0, 12);
          return fresh.length > 0 && (
            <div key={heading} className="catalog-collection">
              <PosterRail title={heading}>
                {fresh.map(item => {
                  const isMovie = 'title' in item;
                  return (
                    <PosterCard key={item.id} type={isMovie ? 'movie' : 'tv'} id={item.id} title={isMovie ? item.title : item.name}
                      poster={item.poster_path} year={(isMovie ? item.release_date : item.first_air_date)?.slice(0, 4)} rating={item.vote_average} inRow />
                  );
                })}
              </PosterRail>
            </div>
          );
        })}
      </div>
    </>
  );
}
