import PosterCard from '@/components/PosterCard';
import axios from 'axios';

interface SearchResult {
  id: number;
  title?: string;
  name?: string;
  poster_path: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average: number;
  media_type: 'movie' | 'tv';
}

async function getSearchResults(query: string) {
  if (!query) return [];
  try {
    const apiKey = process.env.NEXT_PUBLIC_TMDB_API_KEY;
    const res = await axios.get<{ results: SearchResult[] }>(
      `https://api.themoviedb.org/3/search/multi?api_key=${apiKey}&query=${encodeURIComponent(
        query
      )}`
    );
    // Keep only movies & tv shows
    return res.data.results.filter(
      (r) => r.media_type === 'movie' || r.media_type === 'tv'
    );
  } catch (error) {
    console.error('Error fetching search results:', error);
    return [];
  }
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { q } = await searchParams;
  const query = typeof q === 'string' ? q : '';

  const results: SearchResult[] = await getSearchResults(query);

  return (
    <div className="page-width search-page">
      <header className="search-heading">
        <h1>{query ? `Results for “${query}”` : 'Search'}</h1>
        {query && <p>{results.length} {results.length === 1 ? 'title' : 'titles'}</p>}
      </header>
      {results.length > 0 ? (
        <div className="catalog-grid">
          {results.map(media => (
            <PosterCard
              key={`${media.media_type}-${media.id}`}
              href={`/${media.media_type}/${media.id}`}
              title={media.title || media.name || 'Unknown title'}
              poster={media.poster_path}
              year={(media.release_date || media.first_air_date)?.slice(0, 4)}
              rating={media.vote_average}
              label={media.media_type === 'tv' ? 'TV' : 'Movie'}
            />
          ))}
        </div>
      ) : (
        <p className="empty-state">
          {query ? 'No movies or TV shows matched your search.' : 'Use the search field to find a movie or TV show.'}
        </p>
      )}
    </div>
  );
}
