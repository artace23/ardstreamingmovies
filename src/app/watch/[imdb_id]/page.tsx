import Image from 'next/image';
import { notFound } from 'next/navigation';
import DetailsList from '@/components/DetailsList';
import PosterCard from '@/components/PosterCard';
import PosterRail from '@/components/PosterRail';
import VideoPlayer from '@/components/VideoPlayer';
import WatchTabs from '@/components/WatchTabs';
import { detailRows } from '@/components/TitleDetail';
import { formatRuntime, list, tmdb } from '@/lib/tmdb';
import type { Movie } from '@/lib/types';

export default async function WatchPage({
  params,
}: {
  params: Promise<{ imdb_id: string }>;
}) {
  const { imdb_id } = await params;
  if (!imdb_id) return notFound();

  const found = await tmdb<{ movie_results: { id: number }[] }>(`/find/${encodeURIComponent(imdb_id)}`, { external_source: 'imdb_id' });
  const tmdbId = found?.movie_results[0]?.id;
  const [movie, similar] = tmdbId
    ? await Promise.all([tmdb<Movie>(`/movie/${tmdbId}`, { append_to_response: 'credits' }), list(`/movie/${tmdbId}/similar`)])
    : [null, []];

  const year = movie?.release_date?.slice(0, 4);
  const cast = movie?.credits?.cast.slice(0, 10) ?? [];

  return (
    <div className="page-width watch-page">
      {movie && (
        <header className="watch-head">
          {movie.poster_path && <Image src={`https://image.tmdb.org/t/p/w342${movie.poster_path}`} alt="" width={96} height={144} />}
          <div>
            <span className="badge">Now playing</span>
            <h1>{movie.title}</h1>
            <p className="feature-meta">
              {year && <span>{year}</span>}
              {movie.genres?.length ? <span>{movie.genres.slice(0, 3).map(g => g.name).join(' / ')}</span> : null}
              {formatRuntime(movie.runtime) && <span>{formatRuntime(movie.runtime)}</span>}
              {movie.vote_average > 0 && <span className="star-rating">★ {movie.vote_average.toFixed(1)}</span>}
            </p>
          </div>
        </header>
      )}

      <div className="watch-layout">
        <div className="watch-player">
          <VideoPlayer type="movie" imdbId={imdb_id} />
          <p className="watch-notice">If playback stalls, try another server.</p>
        </div>
        {movie && (
          <WatchTabs
            tabs={[
              { id: 'overview', label: 'Overview', content: <p className="title-overview">{movie.overview || 'No overview available.'}</p> },
              {
                id: 'cast', label: 'Cast & Crew',
                content: cast.length ? (
                  <ul className="watch-cast">
                    {cast.map(p => <li key={p.id}><strong>{p.name}</strong>{p.character && <span>{p.character}</span>}</li>)}
                  </ul>
                ) : <p className="title-overview">No cast information available.</p>,
              },
              { id: 'details', label: 'Details', content: <DetailsList title="Details" rows={detailRows(movie)} /> },
            ]}
          />
        )}
      </div>

      {similar.length > 0 && (
        <div className="catalog-collection">
          <PosterRail title="You May Also Like">
            {similar.slice(0, 12).map(m => (
              <PosterCard key={m.id} href={`/movie/${m.id}`} title={'title' in m ? m.title : m.name} poster={m.poster_path}
                year={('release_date' in m ? m.release_date : m.first_air_date)?.slice(0, 4)} rating={m.vote_average} inRow />
            ))}
          </PosterRail>
        </div>
      )}
    </div>
  );
}
