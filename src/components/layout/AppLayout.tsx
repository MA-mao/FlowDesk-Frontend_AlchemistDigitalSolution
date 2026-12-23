import { useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { FileText, FolderKanban, LayoutDashboard, LogOut, RotateCcw, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { IS_MOCK, resetDemoData } from '@/services/api';
import { useOnClickOutside } from '@/hooks/useMisc';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/ui/Logo';
import { Avatar, ErrorBoundary } from '@/components/ui/Primitives';
import { ThemeToggle } from './ThemeToggle';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
}

function useNav(): NavItem[] {
  const { isAdmin } = useAuth();
  return isAdmin
    ? [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/projects', label: 'Projects', icon: FolderKanban },
        { to: '/invoices', label: 'Invoices', icon: FileText },
        { to: '/clients', label: 'Clients', icon: Users },
      ]
    : [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/projects', label: 'My Projects', icon: FolderKanban },
        { to: '/invoices', label: 'Invoices', icon: FileText },
      ];
}

function Sidebar() {
  const items = useNav();
  const { user, isAdmin } = useAuth();
  return (
    <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-white/80 backdrop-blur-xl dark:border-white/[0.06] dark:bg-ink-900/80 lg:flex">
      <div className="flex h-16 items-center px-6">
        <Logo />
      </div>

      <div className="px-4 pt-2">
        <div className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-50 to-violet-50 px-3 py-2 text-xs font-semibold text-brand-700 dark:from-brand-500/15 dark:to-violet-500/10 dark:text-brand-200">
          <ShieldCheck className="h-4 w-4" />
          {isAdmin ? 'Agency workspace' : 'Client portal'}
        </div>
      </div>

      <nav className="mt-4 flex-1 space-y-1 px-4" aria-label="Primary">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200',
                isActive
                  ? 'bg-brand-600 text-white shadow-[0_8px_20px_-8px_rgba(84,87,229,.8)]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white',
              )
            }
          >
            <Icon className="h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4">
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/[0.07] dark:bg-white/[0.03]">
          <div className="flex items-center gap-3">
            <Avatar name={user?.name} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{user?.name}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user?.company ?? user?.email}</p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}

function BottomNav() {
  const items = useNav();
  return (
    <nav
      aria-label="Primary"
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/[0.07] dark:bg-ink-900/90 lg:hidden"
    >
      <ul className="mx-auto flex max-w-xl items-stretch justify-around px-2">
        {items.map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              className={({ isActive }) =>
                cn(
                  'relative flex flex-col items-center gap-1 px-2 pb-2 pt-2.5 text-[11px] font-semibold transition-colors',
                  isActive ? 'text-brand-600 dark:text-brand-300' : 'text-slate-500 dark:text-slate-400',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'absolute top-0 h-0.5 w-8 rounded-full bg-brand-500 transition-all duration-300',
                      isActive ? 'opacity-100' : 'w-0 opacity-0',
                    )}
                  />
                  <Icon className={cn('h-5 w-5 transition-transform duration-200', isActive && '-translate-y-0.5 scale-110')} />
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOnClickOutside(ref, () => setOpen(false), open);
  if (!user) return null;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1 pl-1 pr-3 transition hover:border-brand-300 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-brand-400/50"
      >
        <Avatar name={user.name} size="sm" className="ring-0" />
        <span className="hidden text-left sm:block">
          <span className="block max-w-[120px] truncate text-[13px] font-semibold leading-tight text-slate-900 dark:text-white">{user.name}</span>
          <span className="block text-[11px] capitalize leading-tight text-slate-500 dark:text-slate-400">{user.role}</span>
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-40 mt-2 w-64 animate-scale-in overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lift dark:border-white/10 dark:bg-ink-800"
        >
          <div className="border-b border-slate-100 p-4 dark:border-white/[0.07]">
            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{user.name}</p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
              <ShieldCheck className="h-3 w-3" /> {user.role}
            </span>
          </div>
          <div className="p-1.5">
            {IS_MOCK && (
              <button
                role="menuitem"
                onClick={() => {
                  resetDemoData();
                  setOpen(false);
                  toast.success('Demo data reset', 'The sample workspace has been restored.');
                  navigate(0);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.08]"
              >
                <RotateCcw className="h-4 w-4" /> Reset demo data
              </button>
            )}
            <button
              role="menuitem"
              onClick={() => {
                setOpen(false);
                logout();
                toast.info('Signed out', 'See you soon!');
                navigate('/login', { replace: true });
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AppLayout() {
  const location = useLocation();
  const { isAdmin } = useAuth();

  return (
    <div className="min-h-screen">
      <Sidebar />

      <div className="print-shell lg:pl-64 print:pl-0">
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-slate-50/80 px-4 backdrop-blur-xl dark:border-white/[0.06] dark:bg-ink-950/80 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="lg:hidden">
              <Logo />
            </div>
            <div className="hidden items-center gap-2 lg:flex">
              {IS_MOCK && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" /> Demo mode · mock data
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="hidden rounded-full bg-slate-200/70 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-white/[0.07] dark:text-slate-300 md:inline">
              {isAdmin ? 'Admin view' : 'Client view'}
            </span>
            <ThemeToggle />
            <UserMenu />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12 print:max-w-none print:p-0">
          <ErrorBoundary key={location.pathname}>
            <div key={location.pathname} className="animate-fade-up">
              <Outlet />
            </div>
          </ErrorBoundary>
        </main>
      </div>

      <BottomNav />
    </div>
  );
}
