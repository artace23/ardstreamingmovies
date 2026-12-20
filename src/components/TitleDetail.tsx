import type { ReactNode } from 'react';
import Image from 'next/image';
import type { Movie, TVShow } from '@/lib/types';
import { LANGUAGES, formatDate, formatRuntime } from '@/lib/tmdb';
import CastRail from './CastRail';
import DetailsList, { type DetailRow } from './DetailsList';
import PosterCard from './PosterCard';
import PosterRail from './PosterRail';
import ScrollToTop from './ScrollToTop';
import Link from 'next/link';

type Props = {
  title: Movie | TVShow;
  similar: (Movie | TVShow)[];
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

export default function TitleDetail({ title, similar, children }: Props) {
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
            {title.poster_path && (
              <Image className="title-detail-poster" src={`https://image.tmdb.org/t/p/w500${title.poster_path}`} alt={`${name} poster`} width={260} height={390} priority />
            )}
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
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4l14 8-14 8z" /></svg>
                    {movie ? 'Watch Now' : 'Watch S1 E1'}
                  </Link>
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
        {similar.length > 0 && (
          <div className="catalog-collection">
            <PosterRail title="You May Also Like">
              {similar.slice(0, 12).map(item => {
                const isMovie = 'title' in item;
                return (
                  <PosterCard key={item.id} href={`/${isMovie ? 'movie' : 'tv'}/${item.id}`} title={isMovie ? item.title : item.name}
                    poster={item.poster_path} year={(isMovie ? item.release_date : item.first_air_date)?.slice(0, 4)} rating={item.vote_average} inRow />
                );
              })}
            </PosterRail>
          </div>
        )}
      </div>
    </>
  );
}
