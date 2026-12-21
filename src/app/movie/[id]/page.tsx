import type { Metadata } from 'next';
import ErrorState from '@/components/ErrorState';
import TitleDetail from '@/components/TitleDetail';
import { relatedTitles } from '@/lib/related';
import { isValidId, tmdb } from '@/lib/tmdb';
import type { Movie } from '@/lib/types';
import { notFound } from 'next/navigation';

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const movie = isValidId(id) ? await tmdb<Movie>(`/movie/${id}`) : null;
  return { title: movie ? `${movie.title} – ArdStreaming` : 'ArdStreaming' };
}

export default async function MovieDetail({ params }: Params) {
  const { id } = await params;
  if (!isValidId(id)) notFound();

  const [movie, related] = await Promise.all([
    tmdb<Movie>(`/movie/${id}`, { append_to_response: 'external_ids,credits' }),
    relatedTitles('movie', Number(id)),
  ]);
  if (!movie) return <ErrorState title="This movie couldn’t be loaded" retryHref={`/movie/${id}`} />;

  return <TitleDetail title={movie} similar={related} />;
}
