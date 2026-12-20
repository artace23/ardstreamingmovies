'use client';

import { Check, Plus } from 'lucide-react';
import { useLibrary, type LibraryEntry } from './LibraryProvider';

type Props = { entry: Omit<LibraryEntry, 'at'>; variant?: 'icon' | 'button' };

export default function SaveButton({ entry, variant = 'button' }: Props) {
  const { isSaved, toggleSaved, ready } = useLibrary();
  const saved = ready && isSaved(entry.type, entry.id);
  const Icon = saved ? Check : Plus;
  const label = saved ? `Remove ${entry.title} from My List` : `Add ${entry.title} to My List`;

  if (variant === 'icon') {
    return (
      <button type="button" className="icon-btn" aria-pressed={saved} aria-label={label} title={saved ? 'In My List' : 'Add to My List'} onClick={() => toggleSaved(entry)}>
        <Icon size={16} aria-hidden="true" />
      </button>
    );
  }
  return (
    <button type="button" className="btn-secondary" aria-pressed={saved} aria-label={label} onClick={() => toggleSaved(entry)}>
      <Icon size={16} aria-hidden="true" /> {saved ? 'In My List' : 'Add to My List'}
    </button>
  );
}
