import { notFound, redirect } from 'next/navigation';
import { isValidId, tmdb } from '@/lib/tmdb';
import type { Movie } from '@/lib/types';

// Lets cards link straight to the player: resolves a TMDB id to the IMDb id the player route uses.
export default async function WatchMovieRedirect({ params }: { params: Promise<{ tmdb_id: string }> }) {
  const { tmdb_id } = await params;
  if (!isValidId(tmdb_id)) notFound();
  const movie = await tmdb<Movie>(`/movie/${tmdb_id}`);
  redirect(movie?.imdb_id ? `/watch/${movie.imdb_id}` : `/movie/${tmdb_id}`);
}
