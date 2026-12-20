import { redirect } from 'next/navigation';
import Link from 'next/link';
import ContinueWatching from '@/components/ContinueWatching';
import ErrorState from '@/components/ErrorState';
import HeroCarousel, { type HeroSlide } from '@/components/HeroCarousel';
import PosterCard from '@/components/PosterCard';
import PosterRail from '@/components/PosterRail';
import RecommendedForYou from '@/components/RecommendedForYou';
import { formatRuntime, list, titleOf, tmdb, yearOf, type Media } from '@/lib/tmdb';
import type { Genre, Movie, TVShow } from '@/lib/types';

type Item = Media & { media_type?: 'movie' | 'tv'; genre_ids?: number[] };

const today = () => new Date().toISOString().slice(0, 10);

export default async function Home({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  // Preserve old /?category=tv links
  const { category } = await searchParams;
  if (category === 'tv' || category === 'movie') redirect(`/explore?type=${category}`);

  const [trending, popularMovies, popularTv, topMovies, newReleases, movieGenres, tvGenres] = await Promise.all([
    list('/trending/all/week'),
    list('/movie/popular'),
    list('/tv/popular'),
    list('/movie/top_rated'),
    list('/discover/movie', { sort_by: 'primary_release_date.desc', 'primary_release_date.lte': today(), 'vote_count.gte': 25, 'with_original_language': 'en' }),
    tmdb<{ genres: Genre[] }>('/genre/movie/list'),
    tmdb<{ genres: Genre[] }>('/genre/tv/list'),
  ]);

  if (trending.length + popularMovies.length === 0) {
    return <ErrorState title="Titles couldn’t be loaded" message="The movie database didn’t respond. This is usually temporary." retryHref="/" />;
  }

  const genreNames = new Map([...(movieGenres?.genres ?? []), ...(tvGenres?.genres ?? [])].map(g => [g.id, g.name]));
  const trendingItems = (trending as Item[]).filter(m => m.media_type === 'movie' || m.media_type === 'tv');
  const featured = trendingItems.filter(m => m.backdrop_path).slice(0, 5);

  // Details give the hero its runtime and, for movies, the IMDb id the player route needs.
  const details = await Promise.all(featured.map(m => tmdb<Movie & TVShow>(`/${m.media_type}/${m.id}`)));

  const slides: HeroSlide[] = featured.map((m, i) => {
    const kind = m.media_type as 'movie' | 'tv';
    const d = details[i];
    const detailHref = `/${kind}/${m.id}`;
    return {
      key: `${kind}-${m.id}`,
      kind,
      id: m.id,
      title: titleOf(m),
      year: yearOf(m),
      rating: m.vote_average,
      overview: m.overview,
      backdrop: m.backdrop_path as string,
      poster: m.poster_path,
      genres: (m.genre_ids ?? []).map(id => genreNames.get(id)).filter((n): n is string => !!n).slice(0, 3),
      runtime: kind === 'movie' ? formatRuntime(d?.runtime) ?? undefined : d?.number_of_seasons ? `${d.number_of_seasons} ${d.number_of_seasons === 1 ? 'season' : 'seasons'}` : undefined,
      watchHref: kind === 'tv' ? `/watch/tv/${m.id}/1/1` : d?.imdb_id ? `/watch/${d.imdb_id}` : detailHref,
      detailHref,
    };
  });

  // A title appears in the first section that claims it, so rows don't repeat each other.
  const seen = new Set<string>();
  const claim = (items: Media[], type: 'movie' | 'tv') => items.filter(m => {
    const key = `${type}:${m.id}`;
    if (seen.has(key) || !m.poster_path) return false;
    seen.add(key);
    return true;
  });
  for (const m of trendingItems) seen.add(`${m.media_type}:${m.id}`);

  const rails = [
    { title: 'Popular Movies', type: 'movie' as const, href: '/explore?type=movie', items: claim(popularMovies, 'movie') },
    { title: 'Popular TV Shows', type: 'tv' as const, href: '/explore?type=tv', items: claim(popularTv, 'tv') },
    { title: 'Top Rated Movies', type: 'movie' as const, href: '/explore?type=movie&sort=vote_average.desc', items: claim(topMovies, 'movie') },
    { title: 'New Releases', type: 'movie' as const, href: '/explore?type=movie&sort=primary_release_date.desc', items: claim(newReleases, 'movie') },
  ];

  return (
    <>
      <HeroCarousel slides={slides} />
      <div className="page-width catalog-content">
        <ContinueWatching />
        {trendingItems.length > 0 && (
          <PosterRail title="Trending Now">
            {trendingItems.map((m, i) => (
              <PosterCard key={`${m.media_type}-${m.id}`} type={m.media_type as 'movie' | 'tv'} id={m.id} title={titleOf(m)} poster={m.poster_path}
                year={yearOf(m)} rating={m.vote_average} rank={i < 10 ? i + 1 : undefined} showType inRow />
            ))}
          </PosterRail>
        )}
        {rails.map(rail => rail.items.length > 0 && (
          <div key={rail.title} className="catalog-collection">
            <PosterRail title={rail.title} href={rail.href}>
              {rail.items.map(m => (
                <PosterCard key={m.id} type={rail.type} id={m.id} title={titleOf(m)} poster={m.poster_path} year={yearOf(m)} rating={m.vote_average} inRow />
              ))}
            </PosterRail>
          </div>
        ))}
        <RecommendedForYou />
        {(movieGenres?.genres.length ?? 0) > 0 && (
          <section className="catalog-collection" aria-label="Browse by genre">
            <div className="catalog-heading"><h2 className="section-heading">Browse by Genre</h2></div>
            <div className="genre-tiles">
              {movieGenres?.genres.map(g => <Link key={g.id} href={`/explore?type=movie&genre=${g.id}`}>{g.name}</Link>)}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
