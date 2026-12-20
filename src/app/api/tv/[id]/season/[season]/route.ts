import { NextResponse } from 'next/server';
import { isValidId, tmdb } from '@/lib/tmdb';
import type { Episode } from '@/lib/types';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; season: string }> }) {
  const { id, season } = await params;
  if (!isValidId(id) || !/^\d{1,3}$/.test(season)) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });

  const data = await tmdb<{ episodes: Episode[] }>(`/tv/${id}/season/${season}`);
  if (!data) return NextResponse.json({ error: 'Episodes are unavailable right now.' }, { status: 502 });
  return NextResponse.json({ episodes: data.episodes }, { headers: { 'Cache-Control': 'public, s-maxage=1800' } });
}
