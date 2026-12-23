import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useDocumentTitle } from '@/hooks/useMisc';

export default function NotFoundPage() {
  useDocumentTitle('Page not found · FlowDesk');
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
      <div className="mb-5 flex h-16 w-16 animate-float items-center justify-center rounded-2xl bg-brand-100 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
        <Compass className="h-8 w-8" />
      </div>
      <p className="text-gradient font-display text-6xl font-extrabold">404</p>
      <h1 className="mt-2 text-2xl font-extrabold">Page not found</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">The page you’re looking for doesn’t exist or may have been moved.</p>
      <Link to="/dashboard" className="mt-6">
        <Button>Back to dashboard</Button>
      </Link>
    </div>
  );
}
