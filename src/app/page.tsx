import { redirect } from 'next/navigation';
import Link from 'next/link';
import ContinueWatching from '@/components/ContinueWatching';
import ErrorState from '@/components/ErrorState';
import HeroCarousel, { type HeroSlide } from '@/components/HeroCarousel';
import PosterCard from '@/components/PosterCard';
import PosterRail from '@/components/PosterRail';
import RecommendedForYou from '@/components/RecommendedForYou';
import { Curator, isReleased, todayIso, TV_GENRE, type Curated, type Item } from '@/lib/curate';
import { formatRuntime, list, titleOf, tmdb, yearOf } from '@/lib/tmdb';
import type { Genre, Movie, TVShow } from '@/lib/types';

const REGION = process.env.TMDB_REGION ?? 'US';
const THEATRICAL_WINDOW_DAYS = 75;
const NON_SERIES = [TV_GENRE.talk, TV_GENRE.reality, TV_GENRE.news, TV_GENRE.soap, TV_GENRE.animation].join(',');

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

/** TMDB's now-playing list for a region, kept only where the release date confirms it is in theaters. */
async function inTheaters(): Promise<Item[]> {
  const pages = await Promise.all([1, 2].map(page => list('/movie/now_playing', { region: REGION, page })));
  const today = todayIso();
  const oldest = daysAgo(THEATRICAL_WINDOW_DAYS);
  return (pages.flat() as Item[])
    .filter(m => isReleased(m.release_date, today) && m.release_date! >= oldest && (m.vote_count ?? 0) >= 10)
    .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
}

const tvDiscover = (params: Record<string, string | number>) =>
  list('/discover/tv', { sort_by: 'popularity.desc', 'first_air_date.lte': todayIso(), ...params });

export default async function Home({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  // Preserve old /?category=tv links
  const { category } = await searchParams;
  if (category === 'tv' || category === 'movie') redirect(`/explore?type=${category}`);

  const [trending, theaters, popularMovies, popularSeries, topMovies, topTv, anime, kdrama, reality, talk, movieGenres, tvGenres] = await Promise.all([
    list('/trending/all/week'),
    inTheaters(),
    Promise.all([list('/movie/popular'), list('/movie/popular', { page: 2 })]).then(p => p.flat()),
    tvDiscover({ without_genres: NON_SERIES, 'vote_count.gte': 100 }),
    list('/movie/top_rated'),
    list('/tv/top_rated'),
    tvDiscover({ with_genres: TV_GENRE.animation, 'vote_count.gte': 150 }),
    tvDiscover({ with_original_language: 'ko', with_genres: TV_GENRE.drama, 'vote_count.gte': 50 }),
    tvDiscover({ with_genres: TV_GENRE.reality, 'vote_count.gte': 50 }),
    tvDiscover({ with_genres: TV_GENRE.talk, 'vote_count.gte': 30 }),
    tmdb<{ genres: Genre[] }>('/genre/movie/list'),
    tmdb<{ genres: Genre[] }>('/genre/tv/list'),
  ]);

  if (trending.length + popularMovies.length === 0) {
    return <ErrorState title="Titles couldn’t be loaded" message="The movie database didn’t respond. This is usually temporary." retryHref="/" />;
  }

  const genreNames = new Map([...(movieGenres?.genres ?? []), ...(tvGenres?.genres ?? [])].map(g => [g.id, g.name]));
  const trendingItems = (trending as Item[]).filter(m => m.media_type === 'movie' || m.media_type === 'tv');

  // Featured: the week's trending movies that have artwork.
  const featured = trendingItems.filter(m => m.media_type === 'movie' && m.backdrop_path).slice(0, 5);
  const details = await Promise.all(featured.map(m => tmdb<Movie & TVShow>(`/movie/${m.id}`)));

  const slides: HeroSlide[] = featured.map((m, i) => {
    const d = details[i];
    const detailHref = `/movie/${m.id}`;
    return {
      key: `movie-${m.id}`,
      kind: 'movie',
      id: m.id,
      title: titleOf(m),
      year: yearOf(m),
      rating: m.vote_average,
      overview: m.overview,
      backdrop: m.backdrop_path as string,
      poster: m.poster_path,
      genres: (m.genre_ids ?? []).map(id => genreNames.get(id)).filter((n): n is string => !!n).slice(0, 3),
      runtime: formatRuntime(d?.runtime) ?? undefined,
      watchHref: d?.imdb_id ? `/watch/${d.imdb_id}` : detailHref,
      detailHref,
    };
  });

  // Sections claim titles in priority order; featured titles are not repeated below.
  const curator = new Curator();
  curator.reserve(featured, 'movie');
  const MIN_ROW = 6;

  const sections: { title: string; href?: string; items: Curated[]; ranked?: boolean }[] = [
    { title: 'Trending This Week', items: curator.claim(trendingItems, undefined, { limit: 20, min: MIN_ROW }), ranked: true },
    { title: 'In Theaters', href: '/explore?type=movie&sort=primary_release_date.desc', items: curator.claim(theaters, 'movie', { limit: 20, min: MIN_ROW }) },
    { title: 'Popular Movies', href: '/explore?type=movie', items: curator.claim(popularMovies, 'movie', { min: MIN_ROW }) },
    { title: 'Popular Series', href: '/explore?type=tv', items: curator.claim(popularSeries, 'tv', { min: MIN_ROW }) },
    { title: 'Top Rated Movies', href: '/explore?type=movie&sort=vote_average.desc', items: curator.claim(topMovies, 'movie', { min: MIN_ROW }) },
    { title: 'Top Rated TV Shows', href: '/explore?type=tv&sort=vote_average.desc', items: curator.claim(topTv, 'tv', { min: MIN_ROW }) },
    { title: 'Anime & Animation', href: `/explore?type=tv&genre=${TV_GENRE.animation}`, items: curator.claim(anime, 'tv', { min: MIN_ROW }) },
    { title: 'Korean Dramas', href: `/explore?type=tv&genre=${TV_GENRE.drama}&lang=ko`, items: curator.claim(kdrama, 'tv', { min: MIN_ROW }) },
    { title: 'Reality TV', href: `/explore?type=tv&genre=${TV_GENRE.reality}`, items: curator.claim(reality, 'tv', { min: MIN_ROW }) },
    { title: 'Talk Shows', href: `/explore?type=tv&genre=${TV_GENRE.talk}`, items: curator.claim(talk, 'tv', { min: MIN_ROW }) },
  ];
  // A thin row (below the minimum) is hidden rather than padded.
  const rails = sections.filter(s => s.items.length >= MIN_ROW);

  return (
    <>
      <HeroCarousel slides={slides} />
      <div className="page-width catalog-content">
        {rails.map(rail => (
          <div key={rail.title} className="catalog-collection">
            <PosterRail title={rail.title} href={rail.href}>
              {rail.items.map((m, i) => (
                <PosterCard key={`${m.media_type}-${m.id}`} type={m.media_type} id={m.id} title={titleOf(m)} poster={m.poster_path} year={yearOf(m)}
                  rating={m.vote_average} rank={rail.ranked && i < 10 ? i + 1 : undefined} showType={rail.ranked} inRow />
              ))}
            </PosterRail>
          </div>
        ))}
        <ContinueWatching />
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
