import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import DetailsList from '@/components/DetailsList';
import PosterCard from '@/components/PosterCard';
import PosterRail from '@/components/PosterRail';
import SidebarEpisodes from '@/components/SidebarEpisodes';
import { detailRows } from '@/components/TitleDetail';
import VideoPlayer from '@/components/VideoPlayer';
import WatchPreview from '@/components/WatchPreview';
import WatchTabs from '@/components/WatchTabs';
import { relatedTitles } from '@/lib/related';
import { isValidId, tmdb } from '@/lib/tmdb';
import type { Episode, TVShow } from '@/lib/types';

type Params = { params: Promise<{ tmdb_id: string; season: string; episode: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { tmdb_id, season, episode } = await params;
  const show = isValidId(tmdb_id) ? await tmdb<TVShow>(`/tv/${tmdb_id}`) : null;
  return { title: show ? `Watch ${show.name} S${season}:E${episode} – ArdStreaming` : 'Watch – ArdStreaming' };
}

export default async function TVWatchPage({ params }: Params) {
  const { tmdb_id, season, episode } = await params;
  if (!isValidId(tmdb_id) || !/^\d{1,3}$/.test(season) || !/^\d{1,4}$/.test(episode)) notFound();

  const currentSeasonStr = season;
  const currentEpisodeStr = episode;
  const currentSeason = parseInt(season, 10);
  const currentEpisode = parseInt(episode, 10);

  const [show, similar, episodeInfo] = await Promise.all([
    tmdb<TVShow>(`/tv/${tmdb_id}`, { append_to_response: 'credits' }),
    relatedTitles('tv', Number(tmdb_id)),
    tmdb<Episode>(`/tv/${tmdb_id}/season/${season}/episode/${episode}`),
  ]);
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

  const year = show?.first_air_date?.slice(0, 4);
  const epLabel = `Season ${currentSeason}, Episode ${currentEpisode}`;
  const subtitle = [epLabel, episodeInfo?.name].filter(Boolean).join(' · ');

  const controls = (
    <div className="tv-watch-nav-btns">
      {prevLink ? <Link href={prevLink} className="btn-secondary"><ArrowLeft size={16} aria-hidden="true" /> Prev</Link> : <span className="btn-secondary tv-nav-disabled" aria-disabled="true"><ArrowLeft size={16} aria-hidden="true" /> Prev</span>}
      {nextLink ? <Link href={nextLink} className="btn-primary">Next <ArrowRight size={16} aria-hidden="true" /></Link> : <span className="btn-secondary tv-nav-disabled" aria-disabled="true">Next <ArrowRight size={16} aria-hidden="true" /></span>}
    </div>
  );

  const player = (
    <VideoPlayer type="tv" tmdbId={tmdb_id} season={currentSeasonStr} episode={currentEpisodeStr} title={show?.name ?? 'TV Show'} subtitle={subtitle} controls={controls}
      historyEntry={{ type: 'tv', id: Number(tmdb_id), title: show?.name ?? 'TV Show', poster: show?.poster_path ?? null, year, rating: show?.vote_average, season: currentSeason, episode: currentEpisode }} />
  );

  const cards = similar.filter(m => m.poster_path).slice(0, 12);

  return (
    <>
      {show && (
        <WatchPreview kind="tv" id={show.id} title={show.name} year={year} rating={show.vote_average}
          runtime={show.number_of_seasons ? `${show.number_of_seasons} ${show.number_of_seasons === 1 ? 'season' : 'seasons'}` : null}
          genres={show.genres?.map(g => g.name) ?? []} overview={show.overview} backdrop={show.backdrop_path} poster={show.poster_path} />
      )}
      <div className="page-width watch-page">
        <div className="watch-layout">
          <div className="watch-player">
            {player}
            {episodeInfo?.overview && (
              <div className="episode-note">
                <h2>{episodeInfo.name || epLabel}</h2>
                <p>{episodeInfo.overview}</p>
              </div>
            )}
            {show && (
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

        {cards.length > 0 && (
          <div className="catalog-collection">
            <PosterRail title="You May Also Like">
              {cards.map(m => (
                <PosterCard key={m.id} type="tv" id={m.id} title={'name' in m ? m.name : m.title} poster={m.poster_path}
                  year={('first_air_date' in m ? m.first_air_date : m.release_date)?.slice(0, 4)} rating={m.vote_average} inRow />
              ))}
            </PosterRail>
          </div>
        )}
      </div>
    </>
  );
}
