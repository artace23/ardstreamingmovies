import TitleDetail from '@/components/TitleDetail';
import axios from 'axios';
import EpisodeSelector from '@/components/EpisodeSelector';
import type { TVShow } from '@/lib/types';

async function getTVShow(id: string) {
  const apiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  const showRes = await axios.get(
    `https://api.themoviedb.org/3/tv/${id}?api_key=${apiKey}&append_to_response=external_ids,credits`
  );
  return showRes.data;
}

async function getSimilar(id: string) {
  const apiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  const res = await axios.get(
    `https://api.themoviedb.org/3/tv/${id}/similar?api_key=${apiKey}`
  );
  return res.data.results;
}

export default async function TVShowDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const show: TVShow = await getTVShow(id);
  const similar: TVShow[] = await getSimilar(id);

  return (
    <TitleDetail title={show} similar={similar}>
      <EpisodeSelector showId={id} showName={show.name} seasons={show.seasons ?? []} />
    </TitleDetail>
  );
}
