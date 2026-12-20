import Image from 'next/image';
import type { CastMember } from '@/lib/types';

export default function CastRail({ cast }: { cast: CastMember[] }) {
  if (cast.length === 0) return null;
  return (
    <section className="cast-section" aria-label="Cast and crew">
      <h2 className="section-heading">Cast &amp; Crew</h2>
      <ul className="cast-row">
        {cast.slice(0, 12).map(person => (
          <li key={person.id} className="cast-card">
            <div className="cast-photo">
              {person.profile_path ? (
                <Image src={`https://image.tmdb.org/t/p/w185${person.profile_path}`} alt="" fill sizes="88px" />
              ) : (
                <span aria-hidden="true">{person.name.charAt(0)}</span>
              )}
            </div>
            <strong>{person.name}</strong>
            {person.character && <span>as {person.character}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
