'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, Loader2, RefreshCw, TriangleAlert } from 'lucide-react';
import { useLibrary, type LibraryEntry } from './LibraryProvider';

type Server = {
  name: string;
  getUrl: () => string;
};

interface VideoPlayerProps {
  type: 'movie' | 'tv';
  imdbId?: string;
  tmdbId?: string;
  season?: string;
  episode?: string;
  /** Shown in the "Now playing" bar. */
  title: string;
  subtitle?: string;
  /** Recorded in watch history (that the title was opened, never progress). */
  historyEntry: Omit<LibraryEntry, 'at'>;
  /** Extra controls on the right of the bar, e.g. previous / next episode. */
  controls?: ReactNode;
}

type PlayerState = 'loading' | 'loaded' | 'slow';

// A cross-origin iframe doesn't say whether the stream plays, only that its page loaded.
const SLOW_AFTER_MS = 20000;
const SWITCH_COOLDOWN_MS = 800;
const SERVER_KEY = 'ard:server';

export default function VideoPlayer({ type, imdbId, tmdbId, season, episode, title, subtitle, historyEntry, controls }: VideoPlayerProps) {
  // Using user's requested custom colors for VidLink
  const customColors = `primaryColor=8b5cf6&secondaryColor=a79bc4&iconColor=f6f3ff&icons=vid&player=default&title=true&poster=true&autoplay=false&nextbutton=false`;

  const movieServers: Server[] = [
    {
      name: 'Server 1 (Stable)',
      getUrl: () => `https://cinesrc.st/embed/movie/${imdbId}`
    },
    {
      name: 'Server 2',
      getUrl: () => `https://vidlink.pro/movie/${imdbId || tmdbId}?primaryColor=8b5cf6&secondaryColor=a79bc4&iconColor=f6f3ff&icons=default&player=jw&title=true&poster=true&autoplay=true&nextbutton=false`
    },
    {
      name: 'Server 3',
      getUrl: () => `https://vsembed.su/embed/movie?imdb=${imdbId}`
    },
    {
      name: 'Server 4',
      getUrl: () => `https://vidlink.pro/movie/${imdbId || tmdbId}?${customColors}`
    }
  ];

  const tvServers: Server[] = [
    {
      name: 'Server 1 (Stable)',
      getUrl: () => `https://cinesrc.st/embed/movie/${imdbId}?s=${season}&e=${episode}`
    },
    {
      name: 'Server 2',
      getUrl: () => `https://vidlink.pro/tv/${tmdbId}/${season}/${episode}?primaryColor=8b5cf6&secondaryColor=a2a2a2&iconColor=f6f3ff&icons=default&player=jw&title=true&poster=true&autoplay=true&nextbutton=false`
    },
    {
      name: 'Server 3',
      getUrl: () => `https://vsembed.su/embed/tv?tmdb=${tmdbId}&season=${season}&episode=${episode}`
    },
    {
      name: 'Server 4',
      getUrl: () => `https://vidlink.pro/tv/${tmdbId}/${season}/${episode}?${customColors}`
    }
  ];

  const servers = type === 'movie' ? movieServers : tvServers;
  const { recordOpened, ready: libraryReady } = useLibrary();

  const [active, setActive] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [state, setState] = useState<PlayerState>('loading');
  const [slowServers, setSlowServers] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  // Changing the key remounts the iframe, which drops the previous server's connection.
  const [frameKey, setFrameKey] = useState(0);
  const lockTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Reopen on the server the viewer used last (stored in this browser only).
  useEffect(() => {
    const saved = Number(localStorage.getItem(SERVER_KEY));
    if (Number.isInteger(saved) && saved >= 0 && saved < 4) setActive(saved);
    setMounted(true);
    return () => clearTimeout(lockTimer.current);
  }, []);

  // Flag a server that never finishes loading.
  useEffect(() => {
    if (!mounted || state !== 'loading') return;
    const timer = setTimeout(() => {
      setState('slow');
      setSlowServers(list => (list.includes(active) ? list : [...list, active]));
    }, SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [mounted, state, active, frameKey]);

  // Record that this title/episode was opened, once the library has loaded.
  const { type: hType, id: hId, season: hSeason, episode: hEpisode } = historyEntry;
  useEffect(() => {
    if (libraryReady) recordOpened(historyEntry);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [libraryReady, hType, hId, hSeason, hEpisode]);

  const switchServer = useCallback((index: number) => {
    if (index === active || locked) return;
    setLocked(true);
    lockTimer.current = setTimeout(() => setLocked(false), SWITCH_COOLDOWN_MS);
    setActive(index);
    setState('loading');
    setFrameKey(k => k + 1);
    localStorage.setItem(SERVER_KEY, String(index));
  }, [active, locked]);

  const retry = useCallback(() => {
    setSlowServers(list => list.filter(i => i !== active));
    setState('loading');
    setFrameKey(k => k + 1);
  }, [active]);

  const nextServer = (active + 1) % servers.length;
  const status = { loading: 'Connecting…', loaded: 'Player loaded', slow: 'No response' }[state];

  return (
    <section className="player-section" id="player" aria-label="Video player">
      <div className="now-playing">
        <div className="now-playing-copy">
          <span className="now-playing-label"><span className="live-dot" aria-hidden="true" /> Now playing</span>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="now-playing-side">
          <span className="player-status" data-state={state} role="status">{status}</span>
          {controls}
        </div>
      </div>

      <div className="player-frame">
        <div className="player-ratio">
          {mounted && (
            <iframe
              key={`${active}-${frameKey}`}
              src={servers[active].getUrl()}
              title={`${title} video player, ${servers[active].name}`}
              allow="autoplay; fullscreen"
              loading="lazy"
              scrolling="no"
              onLoad={() => setState(s => (s === 'loading' || s === 'slow' ? 'loaded' : s))}
              onError={() => setState('slow')}
            />
          )}
          {state === 'loading' && (
            <div className="player-overlay" role="status">
              <Loader2 className="spin" size={34} aria-hidden="true" />
              <p>Connecting to {servers[active].name}…</p>
            </div>
          )}
          {state === 'slow' && (
            <div className="player-overlay player-overlay--error" role="alert">
              <TriangleAlert size={34} aria-hidden="true" />
              <p><strong>{servers[active].name} isn’t responding.</strong></p>
              <p>The stream may be down or blocked. Retry, or switch to another server.</p>
              <div className="hero-actions">
                <button type="button" className="btn-primary" onClick={retry}><RefreshCw size={16} aria-hidden="true" /> Retry</button>
                <button type="button" className="btn-secondary" onClick={() => switchServer(nextServer)} disabled={locked}>Try {servers[nextServer].name}</button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="server-picker" role="group" aria-label="Stream server">
        <span className="server-picker-label">Stream server</span>
        <div className="server-list">
          {servers.map((server, index) => {
            const isActive = index === active;
            const flagged = slowServers.includes(index) && !(isActive && state === 'loaded');
            return (
              <button key={server.name} type="button" className="server-btn" aria-pressed={isActive} disabled={locked && !isActive}
                data-state={isActive ? state : flagged ? 'slow' : 'idle'} onClick={() => switchServer(index)}>
                {isActive && state === 'loading' && <Loader2 className="spin" size={14} aria-hidden="true" />}
                {flagged && <AlertTriangle size={14} aria-hidden="true" />}
                <span>{server.name}</span>
                {isActive && <span className="server-tag">Selected</span>}
                {flagged && !isActive && <span className="visually-hidden">, didn’t respond earlier</span>}
              </button>
            );
          })}
        </div>
        <p className="server-help">If nothing plays, retry or pick another server. A loaded player doesn’t guarantee the stream is available.</p>
      </div>
    </section>
  );
}
