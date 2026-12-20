import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import type { TVShow } from '@/lib/types';
import VideoPlayer from '@/components/VideoPlayer';
import SidebarEpisodes from '@/components/SidebarEpisodes';
import DetailsList from '@/components/DetailsList';
import PosterCard from '@/components/PosterCard';
import PosterRail from '@/components/PosterRail';
import WatchTabs from '@/components/WatchTabs';
import { detailRows } from '@/components/TitleDetail';
import { list, tmdb } from '@/lib/tmdb';

async function getTVShow(id: string) {
  return tmdb<TVShow>(`/tv/${id}`, { append_to_response: 'credits' });
}

export default async function TVWatchPage({
  params,
}: {
  params: Promise<{ tmdb_id: string; season: string; episode: string }>;
}) {
  const { tmdb_id, season, episode } = await params;
  if (!tmdb_id || !season || !episode) return notFound();

  const currentSeasonStr = season;
  const currentEpisodeStr = episode;
  const currentSeason = parseInt(season, 10);
  const currentEpisode = parseInt(episode, 10);

  const [show, similar] = await Promise.all([getTVShow(tmdb_id), list(`/tv/${tmdb_id}/similar`)]);
  const cast = show?.credits?.cast.slice(0, 10) ?? [];

  let prevLink = null;
  let nextLink = null;

  if (show && show.seasons) {
    const validSeasons = show.seasons
      .filter((s) => s.season_number > 0)
      .sort((a, b) => a.season_number - b.season_number);
    const thisSeasonData = validSeasons.find((s) => s.season_number === currentSeason);

    if (thisSeasonData) {
      if (currentEpisode > 1) {
        prevLink = `/watch/tv/${tmdb_id}/${currentSeason}/${currentEpisode - 1}`;
      } else {
        const prevSeasonData = validSeasons.find((s) => s.season_number === currentSeason - 1);
        if (prevSeasonData && prevSeasonData.episode_count > 0) {
          prevLink = `/watch/tv/${tmdb_id}/${currentSeason - 1}/${prevSeasonData.episode_count}`;
        }
      }

      if (currentEpisode < thisSeasonData.episode_count) {
        nextLink = `/watch/tv/${tmdb_id}/${currentSeason}/${currentEpisode + 1}`;
      } else {
        const nextSeasonData = validSeasons.find((s) => s.season_number === currentSeason + 1);
        if (nextSeasonData && nextSeasonData.episode_count > 0) {
          nextLink = `/watch/tv/${tmdb_id}/${currentSeason + 1}/1`;
        }
      }
    }
  }

  const arrowL = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5" /><path d="M12 19l-7-7 7-7" /></svg>;
  const arrowR = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="M12 5l7 7-7 7" /></svg>;

  return (
    <div className="page-width watch-page">
      <header className="watch-head">
        {show?.poster_path && <Image src={`https://image.tmdb.org/t/p/w342${show.poster_path}`} alt="" width={96} height={144} />}
        <div className="watch-head-copy">
          <span className="badge">Now playing</span>
          <h1>{show ? show.name : 'Now Playing'}</h1>
          <p className="feature-meta">
            <span>Season {currentSeasonStr}, Episode {currentEpisodeStr}</span>
            {show?.genres?.length ? <span>{show.genres.slice(0, 3).map(g => g.name).join(' / ')}</span> : null}
            {show && show.vote_average > 0 && <span className="star-rating">★ {show.vote_average.toFixed(1)}</span>}
          </p>
        </div>
        <div className="tv-watch-nav-btns">
          {prevLink ? <Link href={prevLink} className="btn-secondary">{arrowL} Prev</Link> : <span className="btn-secondary tv-nav-disabled" aria-disabled="true">{arrowL} Prev</span>}
          {nextLink ? <Link href={nextLink} className="btn-primary">Next {arrowR}</Link> : <span className="btn-secondary tv-nav-disabled" aria-disabled="true">Next {arrowR}</span>}
        </div>
      </header>

      <div className="watch-layout">
        <div className="watch-player">
          <VideoPlayer type="tv" tmdbId={tmdb_id} season={currentSeasonStr} episode={currentEpisodeStr} />
          <p className="watch-notice">If the stream does not load, the episode may not be available yet. Try another server or check back later.</p>
          {show && (
            <WatchTabs
              tabs={[
                { id: 'overview', label: 'Overview', content: <p className="title-overview">{show.overview || 'No overview available.'}</p> },
                {
                  id: 'cast', label: 'Cast & Crew',
                  content: cast.length ? (
                    <ul className="watch-cast">
                      {cast.map(p => <li key={p.id}><strong>{p.name}</strong>{p.character && <span>{p.character}</span>}</li>)}
                    </ul>
                  ) : <p className="title-overview">No cast information available.</p>,
                },
                { id: 'details', label: 'Details', content: <DetailsList rows={detailRows(show)} /> },
              ]}
            />
          )}
        </div>

        <div className="tv-watch-sidebar-col">
          <SidebarEpisodes
            tmdbId={tmdb_id}
            showName={show?.name ?? 'TV Show'}
            posterPath={show?.poster_path ?? null}
            backdropPath={show?.backdrop_path ?? null}
            overview={show?.overview ?? ''}
            voteAverage={show?.vote_average ?? 0}
            genres={show?.genres}
            firstAirDate={show?.first_air_date}
            numberOfSeasons={show?.number_of_seasons}
            seasons={show?.seasons}
            currentSeason={currentSeason}
            currentEpisode={currentEpisode}
          />
        </div>
      </div>

      {similar.length > 0 && (
        <div className="catalog-collection">
          <PosterRail title="You May Also Like">
            {similar.slice(0, 12).map(m => (
              <PosterCard key={m.id} href={`/tv/${m.id}`} title={'name' in m ? m.name : m.title} poster={m.poster_path}
                year={('first_air_date' in m ? m.first_air_date : m.release_date)?.slice(0, 4)} rating={m.vote_average} inRow />
            ))}
          </PosterRail>
        </div>
      )}
    </div>
  );
}
