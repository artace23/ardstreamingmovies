import { redirect } from 'next/navigation';
import HeroCarousel, { type HeroSlide } from '@/components/HeroCarousel';
import PosterCard from '@/components/PosterCard';
import PosterRail from '@/components/PosterRail';
import { list, titleOf, tmdb, yearOf, type Media } from '@/lib/tmdb';
import type { Genre, Movie } from '@/lib/types';

type TrendingItem = Media & { media_type?: 'movie' | 'tv'; genre_ids?: number[] };

const SECTIONS = [
  { title: 'Popular Movies', path: '/movie/popular', type: 'movie' as const },
  { title: 'Top Rated Movies', path: '/movie/top_rated', type: 'movie' as const },
  { title: 'Popular TV Shows', path: '/tv/popular', type: 'tv' as const },
  { title: 'Top Rated TV Shows', path: '/tv/top_rated', type: 'tv' as const },
  { title: 'Now Playing in Theaters', path: '/movie/now_playing', type: 'movie' as const },
];

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  // Preserve old /?category=tv links
  const { category } = await searchParams;
  if (category === 'tv' || category === 'movie') redirect(`/explore?type=${category}`);

  const [trending, movieGenres, tvGenres, ...sections] = await Promise.all([
    list('/trending/all/week'),
    tmdb<{ genres: Genre[] }>('/genre/movie/list'),
    tmdb<{ genres: Genre[] }>('/genre/tv/list'),
    ...SECTIONS.map(s => list(s.path)),
  ]);

  const genreNames = new Map([...(movieGenres?.genres ?? []), ...(tvGenres?.genres ?? [])].map(g => [g.id, g.name]));
  const trendingItems = (trending as TrendingItem[]).filter(m => m.media_type === 'movie' || m.media_type === 'tv');
  const featured = trendingItems.filter(m => m.backdrop_path).slice(0, 5);

  // Movies need an IMDb id to reach the player; fall back to the details page without one.
  const imdbIds = await Promise.all(
    featured.map(m => m.media_type === 'movie' ? tmdb<Movie>(`/movie/${m.id}`).then(d => d?.imdb_id) : null),
  );

  const slides: HeroSlide[] = featured.map((m, i) => {
    const kind = m.media_type as 'movie' | 'tv';
    const detailHref = `/${kind}/${m.id}`;
    const imdb = imdbIds[i];
    return {
      key: `${kind}-${m.id}`,
      kind,
      title: titleOf(m),
      year: yearOf(m),
      rating: m.vote_average,
      overview: m.overview,
      backdrop: m.backdrop_path as string,
      genres: (m.genre_ids ?? []).map(id => genreNames.get(id)).filter((n): n is string => !!n).slice(0, 3),
      watchHref: kind === 'tv' ? `/watch/tv/${m.id}/1/1` : imdb ? `/watch/${imdb}` : detailHref,
      detailHref,
    };
  });

  return (
    <>
      <HeroCarousel slides={slides} />
      <div className="page-width catalog-content">
        {trendingItems.length > 0 && (
          <PosterRail title="Trending Now">
            {trendingItems.map((m, i) => (
              <PosterCard key={`${m.media_type}-${m.id}`} href={`/${m.media_type}/${m.id}`} title={titleOf(m)} poster={m.poster_path}
                year={yearOf(m)} rating={m.vote_average} rank={i + 1} label={m.media_type === 'tv' ? 'TV' : undefined} inRow />
            ))}
          </PosterRail>
        )}
        {SECTIONS.map((section, i) => sections[i].length > 0 && (
          <div key={section.title} className="catalog-collection">
            <PosterRail title={section.title}>
              {sections[i].map(m => (
                <PosterCard key={m.id} href={`/${section.type}/${m.id}`}
                  title={titleOf(m)} poster={m.poster_path} year={yearOf(m)} rating={m.vote_average} inRow />
              ))}
            </PosterRail>
          </div>
        ))}
      </div>
    </>
  );
}
