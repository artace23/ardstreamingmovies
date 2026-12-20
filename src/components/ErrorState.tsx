import Link from 'next/link';
import { TriangleAlert } from 'lucide-react';

type Props = { title?: string; message?: string; retryHref?: string };

export default function ErrorState({
  title = 'This page couldn’t be loaded',
  message = 'It may not exist, or the movie database didn’t respond. If it’s temporary, trying again usually works.',
  retryHref,
}: Props) {
  return (
    <div className="page-width state-page" role="alert">
      <TriangleAlert size={36} aria-hidden="true" />
      <h1>{title}</h1>
      <p>{message}</p>
      <div className="hero-actions">
        {retryHref && <Link className="btn-primary" href={retryHref}>Try again</Link>}
        <Link className="btn-secondary" href="/">Back to home</Link>
      </div>
    </div>
  );
}
