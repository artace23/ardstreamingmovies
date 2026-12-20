'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bookmark, History, LogOut, User, UserRound } from 'lucide-react';
import { useLibrary } from './LibraryProvider';

export default function UserMenu() {
  const { user, accountsEnabled, signOut } = useLibrary();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);

  if (!user) {
    return accountsEnabled ? (
      <Link href="/account" className="btn-secondary nav-signin"><User size={16} aria-hidden="true" /> <span>Sign in</span></Link>
    ) : (
      <Link href="/account" className="icon-btn" aria-label="Profile and preferences"><UserRound size={18} aria-hidden="true" /></Link>
    );
  }

  const initial = (user.email ?? '?').charAt(0).toUpperCase();
  return (
    <div className="user-menu" ref={ref}>
      <button type="button" className="avatar" aria-haspopup="menu" aria-expanded={open} aria-label="Account menu" onClick={() => setOpen(o => !o)}>{initial}</button>
      {open && (
        <div className="user-menu-panel" role="menu">
          <p className="user-menu-email" title={user.email ?? ''}>{user.email}</p>
          <Link role="menuitem" href="/my-list" onClick={() => setOpen(false)}><Bookmark size={16} aria-hidden="true" /> My List</Link>
          <Link role="menuitem" href="/my-list#history" onClick={() => setOpen(false)}><History size={16} aria-hidden="true" /> Watch history</Link>
          <Link role="menuitem" href="/account" onClick={() => setOpen(false)}><UserRound size={16} aria-hidden="true" /> Profile</Link>
          <button role="menuitem" type="button" onClick={() => { setOpen(false); void signOut(); }}><LogOut size={16} aria-hidden="true" /> Sign out</button>
        </div>
      )}
    </div>
  );
}
