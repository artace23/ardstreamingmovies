'use client';

import Link from 'next/link';
import { Bookmark, History, Trash2 } from 'lucide-react';
import { HistoryCard } from './ContinueWatching';
import { useLibrary } from './LibraryProvider';
import PosterCard from './PosterCard';

export default function MyListView() {
  const { list, history, ready, user, accountsEnabled, removeHistory, clearHistory } = useLibrary();

  return (
    <div className="page-width search-page">
      <header className="search-heading">
        <h1>My List</h1>
        <p>
          {user
            ? `Saved to your account (${user.email}).`
            : accountsEnabled
              ? <>Saved in this browser. <Link className="text-link" href="/account">Sign in</Link> to keep it across devices.</>
              : 'Saved in this browser.'}
        </p>
      </header>

      {!ready ? (
        <div className="catalog-grid explore-grid" aria-busy="true">{Array.from({ length: 6 }, (_, i) => <div key={i} className="shimmer catalog-placeholder" />)}</div>
      ) : list.length > 0 ? (
        <div className="catalog-grid explore-grid">
          {list.map(e => <PosterCard key={`${e.type}-${e.id}`} type={e.type} id={e.id} title={e.title} poster={e.poster} year={e.year} rating={e.rating ?? 0} showType />)}
        </div>
      ) : (
        <div className="empty-state search-empty" role="status">
          <Bookmark size={24} aria-hidden="true" />
          <p>Your list is empty. Use “Add to My List” on any movie or show to save it here.</p>
          <Link className="btn-primary" href="/explore">Browse titles</Link>
        </div>
      )}

      <section id="history" className="catalog-collection" aria-label="Watch history">
        <div className="catalog-heading">
          <h2 className="section-heading">Watch history</h2>
          {history.length > 0 && <button type="button" className="btn-secondary" onClick={clearHistory}><Trash2 size={16} aria-hidden="true" /> Clear history</button>}
        </div>
        {history.length > 0 ? (
          <>
            <div className="catalog-grid explore-grid">
              {history.map(e => <HistoryCard key={`${e.type}-${e.id}`} entry={e} onRemove={() => removeHistory(e.type, e.id)} />)}
            </div>
            <p className="history-note">History lists titles you opened. It doesn’t track how far you watched.</p>
          </>
        ) : (
          <div className="empty-state search-empty" role="status">
            <History size={24} aria-hidden="true" />
            <p>Nothing here yet. Titles you open to watch will appear here.</p>
          </div>
        )}
      </section>
    </div>
  );
}
