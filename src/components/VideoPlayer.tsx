'use client';

import { useState, useCallback } from 'react';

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
}

export default function VideoPlayer({ type, imdbId, tmdbId, season, episode }: VideoPlayerProps) {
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
  const [activeServer, setActiveServer] = useState(0);
  // iframeKey forces the iframe to fully remount (destroy old connection) when switching servers
  const [iframeKey, setIframeKey] = useState(`server-0`);
  const [isLoading, setIsLoading] = useState(true);

  const handleServerChange = useCallback((index: number) => {
    if (index === activeServer) return;
    setIsLoading(true);
    setActiveServer(index);
    // Unique key ensures the old iframe is unmounted and its network connections are killed
    setIframeKey(`server-${index}-${Date.now()}`);
  }, [activeServer]);

  const handleIframeLoad = useCallback(() => {
    setIsLoading(false);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div className="player-servers" role="group" aria-label="Playback server">
        <span>Stream server:</span>
        {servers.map((server, index) => (
          <button
            key={server.name}
            onClick={() => handleServerChange(index)}
            aria-pressed={activeServer === index}
          >
            {server.name}
          </button>
        ))}
      </div>

      <div className="player-frame">
        <div style={{ position: 'relative', paddingTop: '56.25%' }}>
          {/* Loading overlay — shown while iframe is initializing */}
          {isLoading && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'var(--bg-secondary)',
                zIndex: 10,
                gap: '1rem',
              }}
            >
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  border: '3px solid var(--border)',
                  borderTop: '3px solid var(--accent)',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite',
                }}
              />
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', fontWeight: 500 }}>
                Loading {servers[activeServer].name}...
              </span>
            </div>
          )}

          {/*
            key={iframeKey} — forces React to fully destroy and recreate the iframe
            when switching servers, which immediately kills the previous server's
            network connection and stops it from consuming bandwidth.
            loading="lazy" — defers loading until the iframe is in the viewport.
          */}
          <iframe
            key={iframeKey}
            src={servers[activeServer].getUrl()}
            title={"Video player"}
            allow="autoplay; fullscreen"
            loading="lazy"
            scrolling="no"
            onLoad={handleIframeLoad}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              border: 'none',
              display: 'block',
              overflow: 'hidden',
              background: '#000'
            }}
          />
        </div>
      </div>

      {/* Spinner keyframe injected inline for self-contained component */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
