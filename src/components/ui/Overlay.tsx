import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface OverlayBase {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** Extra controls rendered next to the close button in the header */
  headerActions?: ReactNode;
}

function useOverlay(open: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = window.setTimeout(() => panelRef.current?.focus(), 30);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(t);
      previouslyFocused?.focus?.();
    };
  }, [open]);

  return panelRef;
}

function Header({ title, description, onClose, actions }: { title?: ReactNode; description?: ReactNode; onClose: () => void; actions?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 px-5 py-4 dark:border-white/[0.07] sm:px-6">
      <div className="min-w-0">
        {title && <h2 className="truncate text-lg font-bold">{title}</h2>}
        {description && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {actions}
        <button
          onClick={onClose}
          aria-label="Close"
          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

export function Modal({
  size = 'md',
  ...props
}: OverlayBase & { size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const { open, onClose, title, description, children, footer, headerActions } = props;
  const panelRef = useOverlay(open, onClose);
  if (!open) return null;
  const widths = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl', xl: 'sm:max-w-5xl' };

  return createPortal(
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <div className="absolute inset-0 animate-fade-in bg-slate-950/50 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          'relative flex max-h-[92dvh] w-full animate-sheet-up flex-col overflow-hidden rounded-t-3xl bg-white shadow-lift outline-none',
          'sm:animate-scale-in sm:rounded-2xl dark:bg-ink-850 dark:ring-1 dark:ring-white/[0.08]',
          widths[size],
        )}
      >
        <Header title={title} description={description} onClose={onClose} actions={headerActions} />
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <div className="flex flex-col-reverse gap-2 border-t border-slate-200/80 bg-slate-50/70 px-5 py-4 dark:border-white/[0.07] dark:bg-white/[0.02] sm:flex-row sm:justify-end sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

export function Drawer(props: OverlayBase) {
  const { open, onClose, title, description, children, footer, headerActions } = props;
  const panelRef = useOverlay(open, onClose);
  if (!open) return null;

  return createPortal(
    <div className="no-print fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div className="absolute inset-0 animate-fade-in bg-slate-950/50 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        className="relative flex h-full w-full max-w-xl animate-slide-in-right flex-col bg-white shadow-lift outline-none dark:bg-ink-850 dark:ring-1 dark:ring-white/[0.08]"
      >
        <Header title={title} description={description} onClose={onClose} actions={headerActions} />
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="border-t border-slate-200/80 bg-white p-4 dark:border-white/[0.07] dark:bg-ink-850">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
