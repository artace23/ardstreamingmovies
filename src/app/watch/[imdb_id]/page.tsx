import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import DetailsList from '@/components/DetailsList';
import ErrorState from '@/components/ErrorState';
import PosterCard from '@/components/PosterCard';
import PosterRail from '@/components/PosterRail';
import { detailRows } from '@/components/TitleDetail';
import VideoPlayer from '@/components/VideoPlayer';
import WatchPreview from '@/components/WatchPreview';
import WatchTabs from '@/components/WatchTabs';
import { relatedTitles } from '@/lib/related';
import { formatRuntime, tmdb } from '@/lib/tmdb';
import type { Movie } from '@/lib/types';

type Params = { params: Promise<{ imdb_id: string }> };

const resolveMovie = async (imdbId: string) => {
  const found = await tmdb<{ movie_results: { id: number }[] }>(`/find/${encodeURIComponent(imdbId)}`, { external_source: 'imdb_id' });
  return found?.movie_results[0]?.id;
};

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { imdb_id } = await params;
  const id = /^tt\d+$/.test(imdb_id) ? await resolveMovie(imdb_id) : undefined;
  const movie = id ? await tmdb<Movie>(`/movie/${id}`) : null;
  return { title: movie ? `Watch ${movie.title} – ArdStreaming` : 'Watch – ArdStreaming' };
}

export default async function WatchPage({ params }: Params) {
  const { imdb_id } = await params;
  if (!/^tt\d+$/.test(imdb_id)) notFound();

  // Metadata and streaming are independent: the player renders even when TMDB is unavailable.
  const tmdbId = await resolveMovie(imdb_id);
  const [movie, similar] = tmdbId
    ? await Promise.all([tmdb<Movie>(`/movie/${tmdbId}`, { append_to_response: 'credits' }), relatedTitles('movie', tmdbId)])
    : [null, []];

  if (!movie || !tmdbId) {
    return (
      <div className="page-width watch-page watch-page--bare">
        <VideoPlayer type="movie" imdbId={imdb_id} title="Movie" subtitle="Details are unavailable right now" historyEntry={{ type: 'movie', id: 0, title: 'Movie', poster: null }} />
        <ErrorState title="Movie details couldn’t be loaded" message="The player above still works. Details and recommendations will return when the movie database responds." retryHref={`/watch/${imdb_id}`} />
      </div>
    );
  }

  const year = movie.release_date?.slice(0, 4);
  const cast = movie.credits?.cast.slice(0, 12) ?? [];

  return (
    <>
      <WatchPreview kind="movie" id={movie.id} title={movie.title} year={year} rating={movie.vote_average} runtime={formatRuntime(movie.runtime)}
        genres={movie.genres?.map(g => g.name) ?? []} overview={movie.overview} backdrop={movie.backdrop_path} poster={movie.poster_path} />

      <div className="page-width watch-page">
        <VideoPlayer type="movie" imdbId={imdb_id} title={movie.title} subtitle={[year, formatRuntime(movie.runtime)].filter(Boolean).join(' • ')}
          historyEntry={{ type: 'movie', id: movie.id, title: movie.title, poster: movie.poster_path, year, rating: movie.vote_average }} />

        <WatchTabs
          tabs={[
            {
              id: 'cast', label: 'Cast & Crew',
              content: cast.length ? (
                <ul className="watch-cast">
                  {cast.map(p => <li key={p.id}><strong>{p.name}</strong>{p.character && <span>{p.character}</span>}</li>)}
                </ul>
              ) : <p className="title-overview">No cast information available.</p>,
            },
            { id: 'details', label: 'Details', content: <DetailsList rows={detailRows(movie)} /> },
          ]}
        />

        {similar.filter(m => m.poster_path).length > 0 && (
          <div className="catalog-collection">
            <PosterRail title="You May Also Like">
              {similar.filter(m => m.poster_path).slice(0, 12).map(m => (
                <PosterCard key={m.id} type="movie" id={m.id} title={'title' in m ? m.title : m.name} poster={m.poster_path}
                  year={('release_date' in m ? m.release_date : m.first_air_date)?.slice(0, 4)} rating={m.vote_average} inRow />
              ))}
            </PosterRail>
          </div>
        )}
      </div>
    </>
  );
}
