'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Clapperboard, User } from 'lucide-react';

type Props = {
  path: string | null | undefined;
  size: 'w185' | 'w342' | 'w500' | 'w780' | 'original';
  alt?: string;
  sizes: string;
  priority?: boolean;
  fallback?: 'poster' | 'person';
};

/** TMDB image that fills its positioned parent and shows a neutral placeholder instead of a broken image. */
export default function TmdbImage({ path, size, alt = '', sizes, priority, fallback = 'poster' }: Props) {
  const [failed, setFailed] = useState(false);

  if (!path || failed) {
    const Icon = fallback === 'person' ? User : Clapperboard;
    return <span className="img-fallback" role={alt ? 'img' : undefined} aria-label={alt || undefined}><Icon size={28} strokeWidth={1.5} aria-hidden="true" /></span>;
  }
  return <Image src={`https://image.tmdb.org/t/p/${size}${path}`} alt={alt} fill sizes={sizes} priority={priority} onError={() => setFailed(true)} />;
}
