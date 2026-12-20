import TitleDetail from '@/components/TitleDetail';
import axios from 'axios';

import type { Movie } from '@/lib/types';

async function getMovie(id: string) {
  const apiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  const movieRes = await axios.get(
    `https://api.themoviedb.org/3/movie/${id}?api_key=${apiKey}&append_to_response=external_ids,credits`
  );
  return movieRes.data;
}

async function getSimilar(id: string) {
  const apiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;
  const res = await axios.get(
    `https://api.themoviedb.org/3/movie/${id}/similar?api_key=${apiKey}`
  );
  return res.data.results;
}

export default async function MovieDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const movie: Movie = await getMovie(id);
  const similar: Movie[] = await getSimilar(id);

  return <TitleDetail title={movie} similar={similar} />;
}
