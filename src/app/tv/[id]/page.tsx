import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import EpisodeSelector from '@/components/EpisodeSelector';
import ErrorState from '@/components/ErrorState';
import TitleDetail from '@/components/TitleDetail';
import { isValidId, list, tmdb } from '@/lib/tmdb';
import type { TVShow } from '@/lib/types';

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const show = isValidId(id) ? await tmdb<TVShow>(`/tv/${id}`) : null;
  return { title: show ? `${show.name} – ArdStreaming` : 'ArdStreaming' };
}

export default async function TVShowDetail({ params }: Params) {
  const { id } = await params;
  if (!isValidId(id)) notFound();

  const [show, similar, recommended] = await Promise.all([
    tmdb<TVShow>(`/tv/${id}`, { append_to_response: 'external_ids,credits' }),
    list(`/tv/${id}/similar`),
    list(`/tv/${id}/recommendations`),
  ]);
  if (!show) return <ErrorState title="This show couldn’t be loaded" retryHref={`/tv/${id}`} />;

  return (
    <TitleDetail title={show} similar={similar} recommended={recommended}>
      <EpisodeSelector showId={id} showName={show.name} seasons={show.seasons ?? []} />
    </TitleDetail>
  );
}
