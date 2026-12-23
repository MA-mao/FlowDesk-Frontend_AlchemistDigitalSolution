import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Lock } from 'lucide-react';
import type { Role } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { LogoMark } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';

export function FullScreenLoader() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4" role="status">
      <LogoMark className="h-12 w-12 animate-pulse" />
      <div className="h-1 w-32 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
        <div className="h-full w-1/2 animate-shimmer rounded-full bg-brand-500" style={{ animation: 'shimmer 1.1s infinite' }} />
      </div>
    </div>
  );
}

/** Requires a signed-in user (and optionally one of the given roles). */
export function ProtectedRoute({ roles }: { roles?: Role[] }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  if (roles && !roles.includes(user.role)) return <Forbidden />;
  return <Outlet />;
}

/** Login / register are not shown to signed-in users. */
export function PublicOnlyRoute() {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (user) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

export function Forbidden() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
        <Lock className="h-8 w-8" />
      </div>
      <h1 className="text-2xl font-extrabold">Access restricted</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        Your account doesn’t have permission to view this page. If you think this is a mistake, contact your agency admin.
      </p>
      <Link to="/dashboard" className="mt-6">
        <Button>Back to dashboard</Button>
      </Link>
    </div>
  );
}
