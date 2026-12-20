import ErrorState from '@/components/ErrorState';

export default function NotFound() {
  return <ErrorState title="Page not found" message="That page doesn’t exist or the title was removed." />;
}
