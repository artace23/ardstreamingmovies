import { NextResponse } from 'next/server';
import { tmdb } from '@/lib/tmdb';

type Result = { id: number; media_type: string };

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('q')?.trim().slice(0, 100) ?? '';
  if (query.length < 2) return NextResponse.json({ results: [] });

  const data = await tmdb<{ results: Result[] }>('/search/multi', { query });
  if (!data) return NextResponse.json({ error: 'Search is unavailable right now.' }, { status: 502 });

  const results = data.results.filter(r => r.media_type === 'movie' || r.media_type === 'tv').slice(0, 10);
  return NextResponse.json({ results }, { headers: { 'Cache-Control': 'public, s-maxage=300' } });
}
