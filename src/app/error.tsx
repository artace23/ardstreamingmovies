'use client';

import { TriangleAlert } from 'lucide-react';

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="page-width state-page" role="alert">
      <TriangleAlert size={36} aria-hidden="true" />
      <h1>Something went wrong</h1>
      <p>The page hit an unexpected problem. You can try again.</p>
      <div className="hero-actions">
        <button type="button" className="btn-primary" onClick={reset}>Try again</button>
        <a className="btn-secondary" href="/">Back to home</a>
      </div>
    </div>
  );
}
