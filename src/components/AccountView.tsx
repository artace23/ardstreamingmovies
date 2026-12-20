'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useLibrary } from './LibraryProvider';
import { loadSupabase } from '@/lib/supabase';

const SERVER_KEY = 'ard:server';
const SERVER_NAMES = ['Server 1 (Stable)', 'Server 2', 'Server 3', 'Server 4'];

function Preferences() {
  const [server, setServer] = useState('0');
  useEffect(() => { setServer(String(Number(localStorage.getItem(SERVER_KEY)) || 0)); }, []);
  return (
    <section className="account-card">
      <h2>Viewing preferences</h2>
      <label className="field">
        <span>Preferred stream server</span>
        <select value={server} onChange={e => { setServer(e.target.value); localStorage.setItem(SERVER_KEY, e.target.value); }}>
          {SERVER_NAMES.map((name, i) => <option key={name} value={i}>{name}</option>)}
        </select>
      </label>
      <p className="history-note">Stored in this browser. The player also remembers the last server you picked.</p>
    </section>
  );
}

function AuthForm() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget); // read before awaiting: currentTarget is cleared afterwards
    const supabase = await loadSupabase();
    if (!supabase) return;
    const email = String(form.get('email')).trim();
    const password = String(form.get('password'));
    setBusy(true);
    setMessage(null);
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage({ kind: 'error', text: error.message });
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) setMessage({ kind: 'error', text: error.message });
      else if (!data.session) setMessage({ kind: 'info', text: 'Account created. Check your email to confirm it, then sign in.' });
    }
    setBusy(false);
  }

  return (
    <section className="account-card">
      <h2>{mode === 'signin' ? 'Sign in' : 'Create an account'}</h2>
      <p className="history-note">Optional. An account only syncs your list and history across devices. Everything else works without one.</p>
      <form onSubmit={submit} className="auth-form">
        <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" required /></label>
        <label className="field"><span>Password</span><input name="password" type="password" minLength={6} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} required /></label>
        {message && <p className={`form-message form-message--${message.kind}`} role={message.kind === 'error' ? 'alert' : 'status'}>{message.text}</p>}
        <button className="btn-primary" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}</button>
      </form>
      <button type="button" className="text-link" onClick={() => { setMode(m => (m === 'signin' ? 'signup' : 'signin')); setMessage(null); }}>
        {mode === 'signin' ? 'New here? Create an account' : 'Already have an account? Sign in'}
      </button>
    </section>
  );
}

export default function AccountView() {
  const { user, accountsEnabled, ready, list, history, signOut, clearHistory } = useLibrary();

  return (
    <div className="page-width search-page account-page">
      <header className="search-heading">
        <h1>{user ? 'Profile' : accountsEnabled ? 'Account' : 'Profile'}</h1>
        <p>ArdStreaming is free for everyone. Accounts are optional and only used for personalization.</p>
      </header>

      <div className="account-grid">
        {user ? (
          <section className="account-card">
            <h2>{user.email}</h2>
            <dl className="account-stats">
              <div><dt>My List</dt><dd>{ready ? list.length : '–'}</dd></div>
              <div><dt>Opened titles</dt><dd>{ready ? history.length : '–'}</dd></div>
            </dl>
            <div className="hero-actions">
              <Link className="btn-secondary" href="/my-list">Open My List</Link>
              <button type="button" className="btn-secondary" onClick={clearHistory}>Clear history</button>
              <button type="button" className="btn-secondary" onClick={() => void signOut()}>Sign out</button>
            </div>
          </section>
        ) : accountsEnabled ? (
          <AuthForm />
        ) : (
          <section className="account-card">
            <h2>Browsing as a guest</h2>
            <p className="history-note">Sign-in isn’t set up on this site. Your list and history are kept in this browser.</p>
            <div className="hero-actions"><Link className="btn-secondary" href="/my-list">Open My List</Link></div>
          </section>
        )}
        <Preferences />
      </div>
    </div>
  );
}
