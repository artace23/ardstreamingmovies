'use client';

import Link from 'next/link';
import { Play, X } from 'lucide-react';
import { useLibrary, type LibraryEntry } from './LibraryProvider';
import PosterRail from './PosterRail';
import TmdbImage from './TmdbImage';

export const resumeHref = (e: Pick<LibraryEntry, 'type' | 'id' | 'season' | 'episode'>) =>
  e.type === 'movie' ? `/watch/movie/${e.id}` : `/watch/tv/${e.id}/${e.season ?? 1}/${e.episode ?? 1}`;

/** Titles the user opened. It records that a title was opened, never playback position. */
export function HistoryCard({ entry, onRemove }: { entry: LibraryEntry; onRemove: () => void }) {
  return (
    <article className="catalog-card history-card">
      <Link href={resumeHref(entry)} className="catalog-card-link" prefetch={false}>
        <div className="catalog-card-poster">
          <TmdbImage path={entry.poster} size="w500" sizes="(max-width: 560px) 34vw, 180px" />
          <span className="history-play" aria-hidden="true"><Play size={20} fill="currentColor" /></span>
        </div>
        <div className="catalog-card-info">
          <h3 title={entry.title}>{entry.title}</h3>
          <div className="catalog-card-meta">
            <span>{entry.type === 'tv' ? `S${entry.season ?? 1} · E${entry.episode ?? 1}` : 'Movie'}</span>
          </div>
        </div>
      </Link>
      <div className="catalog-card-actions">
        <button type="button" className="icon-btn" aria-label={`Remove ${entry.title} from history`} title="Remove from history" onClick={onRemove}><X size={16} aria-hidden="true" /></button>
      </div>
    </article>
  );
}

export default function ContinueWatching() {
  const { history, removeHistory, ready } = useLibrary();
  if (!ready || history.length === 0) return null;
  return (
    <div className="catalog-collection">
      <PosterRail title="Continue Watching" href="/my-list#history">
        {history.slice(0, 12).map(entry => <HistoryCard key={`${entry.type}-${entry.id}`} entry={entry} onRemove={() => removeHistory(entry.type, entry.id)} />)}
      </PosterRail>
    </div>
  );
}
