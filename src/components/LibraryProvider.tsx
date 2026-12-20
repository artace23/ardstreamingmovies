'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { accountsEnabled, getSupabase, loadSupabase } from '@/lib/supabase';

export type MediaKind = 'movie' | 'tv';

/** A saved or opened title. Only facts we actually know: no progress or resume position. */
export type LibraryEntry = {
  type: MediaKind;
  id: number;
  title: string;
  poster: string | null;
  year?: string;
  rating?: number;
  season?: number;
  episode?: number;
  at: number;
};

type Kind = 'list' | 'history';
type State = { list: LibraryEntry[]; history: LibraryEntry[] };

type Context = {
  ready: boolean;
  user: User | null;
  accountsEnabled: boolean;
  list: LibraryEntry[];
  history: LibraryEntry[];
  isSaved: (type: MediaKind, id: number) => boolean;
  toggleSaved: (entry: Omit<LibraryEntry, 'at'>) => void;
  recordOpened: (entry: Omit<LibraryEntry, 'at'>) => void;
  removeHistory: (type: MediaKind, id: number) => void;
  clearHistory: () => void;
  signOut: () => Promise<void>;
};

const STORAGE_KEY = 'ard:library:v1';
const HISTORY_LIMIT = 30;
const LibraryContext = createContext<Context | null>(null);

type Row = { kind: Kind; media_type: MediaKind; tmdb_id: number; title: string; poster_path: string | null; year: string | null; rating: number | null; season: number | null; episode: number | null; updated_at: string };

const key = (e: Pick<LibraryEntry, 'type' | 'id'>) => `${e.type}:${e.id}`;
const newestFirst = (a: LibraryEntry, b: LibraryEntry) => b.at - a.at;

function toRow(kind: Kind, userId: string, e: LibraryEntry) {
  return { user_id: userId, kind, media_type: e.type, tmdb_id: e.id, title: e.title, poster_path: e.poster, year: e.year ?? null, rating: e.rating ?? null, season: e.season ?? null, episode: e.episode ?? null, updated_at: new Date(e.at).toISOString() };
}

function fromRow(r: Row): LibraryEntry {
  return { type: r.media_type, id: r.tmdb_id, title: r.title, poster: r.poster_path, year: r.year ?? undefined, rating: r.rating ?? undefined, season: r.season ?? undefined, episode: r.episode ?? undefined, at: Date.parse(r.updated_at) };
}

function readLocal(): State {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    return { list: Array.isArray(parsed.list) ? parsed.list : [], history: Array.isArray(parsed.history) ? parsed.history : [] };
  } catch {
    return { list: [], history: [] };
  }
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ list: [], history: [] });
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const userRef = useRef<User | null>(null);
  userRef.current = user;

  // Guests: this browser's storage. Signed in: the account (see the sync effect below).
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    loadSupabase().then(supabase => {
      if (cancelled) return;
      if (!supabase) {
        setState(readLocal());
        setReady(true);
        return;
      }
      supabase.auth.getSession().then(({ data }) => {
        if (cancelled) return;
        setUser(data.session?.user ?? null);
        if (!data.session) { setState(readLocal()); setReady(true); }
      });
      const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
      unsubscribe = () => sub.subscription.unsubscribe();
    });
    return () => { cancelled = true; unsubscribe?.(); };
  }, []);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase || !user) return;
    let cancelled = false;
    (async () => {
      const local = readLocal();
      const { data, error } = await supabase.from('library_items').select('*');
      if (cancelled) return;
      const remote: State = { list: [], history: [] };
      if (!error) for (const row of (data ?? []) as Row[]) remote[row.kind].push(fromRow(row));

      // First sign-in on this browser: carry guest data into the account, then forget the local copy.
      const merge = (kind: Kind) => {
        const map = new Map(remote[kind].map(e => [key(e), e]));
        for (const e of local[kind]) if (!map.has(key(e))) map.set(key(e), e);
        return [...map.values()].sort(newestFirst);
      };
      const merged: State = { list: merge('list'), history: merge('history').slice(0, HISTORY_LIMIT) };
      const remoteKeys = new Set([...remote.list.map(e => `list:${key(e)}`), ...remote.history.map(e => `history:${key(e)}`)]);
      const upload = [
        ...merged.list.filter(e => !remoteKeys.has(`list:${key(e)}`)).map(e => toRow('list', user.id, e)),
        ...merged.history.filter(e => !remoteKeys.has(`history:${key(e)}`)).map(e => toRow('history', user.id, e)),
      ];
      if (!error && upload.length) await supabase.from('library_items').upsert(upload, { onConflict: 'user_id,kind,media_type,tmdb_id' });
      if (cancelled) return;
      if (!error) localStorage.removeItem(STORAGE_KEY);
      setState(error ? local : merged);
      setReady(true);
    })();
    return () => { cancelled = true; };
  }, [user]);

  const commit = useCallback((next: State) => {
    setState(next);
    if (!userRef.current) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* storage full or blocked */ }
    }
  }, []);

  const upsertRemote = useCallback((kind: Kind, entry: LibraryEntry) => {
    const supabase = getSupabase();
    if (supabase && userRef.current) void supabase.from('library_items').upsert(toRow(kind, userRef.current.id, entry), { onConflict: 'user_id,kind,media_type,tmdb_id' });
  }, []);

  const deleteRemote = useCallback((kind: Kind, type?: MediaKind, id?: number) => {
    const supabase = getSupabase();
    if (!supabase || !userRef.current) return;
    let query = supabase.from('library_items').delete().eq('user_id', userRef.current.id).eq('kind', kind);
    if (type && id !== undefined) query = query.eq('media_type', type).eq('tmdb_id', id);
    void query.then(() => undefined);
  }, []);

  const value = useMemo<Context>(() => ({
    ready,
    user,
    accountsEnabled,
    list: state.list,
    history: state.history,
    isSaved: (type, id) => state.list.some(e => e.type === type && e.id === id),
    toggleSaved: entry => {
      const saved = state.list.some(e => e.type === entry.type && e.id === entry.id);
      if (saved) {
        commit({ ...state, list: state.list.filter(e => key(e) !== key(entry)) });
        deleteRemote('list', entry.type, entry.id);
      } else {
        const full = { ...entry, at: Date.now() };
        commit({ ...state, list: [full, ...state.list] });
        upsertRemote('list', full);
      }
    },
    recordOpened: entry => {
      const full = { ...entry, at: Date.now() };
      commit({ ...state, history: [full, ...state.history.filter(e => key(e) !== key(full))].slice(0, HISTORY_LIMIT) });
      upsertRemote('history', full);
    },
    removeHistory: (type, id) => {
      commit({ ...state, history: state.history.filter(e => !(e.type === type && e.id === id)) });
      deleteRemote('history', type, id);
    },
    clearHistory: () => {
      commit({ ...state, history: [] });
      deleteRemote('history');
    },
    signOut: async () => {
      await getSupabase()?.auth.signOut();
      setUser(null);
      setState(readLocal());
    },
  }), [ready, user, state, commit, upsertRemote, deleteRemote]);

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used inside LibraryProvider');
  return ctx;
}
