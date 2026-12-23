import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { AuthShell } from '@/components/layout/AuthShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useDocumentTitle } from '@/hooks/useMisc';
import { IS_MOCK } from '@/services/api';
import { validateEmail, validateLoginPassword } from '@/lib/validators';

const DEMO = {
  admin: { email: 'admin@flowdesk.com', password: 'Admin@123' },
  client: { email: 'client@flowdesk.com', password: 'Client@123' },
};

interface Errors {
  email?: string;
  password?: string;
}

export default function LoginPage() {
  useDocumentTitle('Sign in · FlowDesk');
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = (next = { email, password }): Errors => ({
    email: validateEmail(next.email),
    password: validateLoginPassword(next.password),
  });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const v = validate();
    setErrors(v);
    if (v.email || v.password) return;

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password }, remember);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`, user.role === 'admin' ? 'Admin workspace ready.' : 'Your client portal is ready.');
      navigate(from, { replace: true });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (kind: 'admin' | 'client') => {
    setEmail(DEMO[kind].email);
    setPassword(DEMO[kind].password);
    setErrors({});
    setFormError('');
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your FlowDesk workspace."
      footer={
        <>
          New to FlowDesk?{' '}
          <Link to="/register" className="font-semibold text-brand-600 hover:underline dark:text-brand-300">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {formError && (
          <div role="alert" className="flex animate-scale-in items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {formError}
          </div>
        )}

        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@company.com"
          leftIcon={<Mail />}
          value={email}
          error={errors.email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (errors.email) setErrors((p) => ({ ...p, email: validateEmail(e.target.value) }));
          }}
          onBlur={() => setErrors((p) => ({ ...p, email: email ? validateEmail(email) : p.email }))}
        />

        <PasswordInput
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          error={errors.password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (errors.password) setErrors((p) => ({ ...p, password: validateLoginPassword(e.target.value) }));
          }}
        />

        <label className="flex cursor-pointer select-none items-center gap-2.5 text-sm text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          Keep me signed in on this device
        </label>

        <Button type="submit" size="lg" className="w-full" loading={submitting} rightIcon={<ArrowRight className="h-4 w-4" />}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      {IS_MOCK && (
        <div className="mt-7 rounded-2xl border border-dashed border-brand-300/70 bg-brand-50/50 p-4 dark:border-brand-400/30 dark:bg-brand-500/[0.07]">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-300">Demo accounts</p>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => fillDemo('admin')}
              className="group flex flex-col items-start gap-1 rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-soft dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-brand-400/60"
            >
              <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                <ShieldCheck className="h-4 w-4 text-brand-500" /> Admin
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Full agency access</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemo('client')}
              className="group flex flex-col items-start gap-1 rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-soft dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-brand-400/60"
            >
              <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                <UserRound className="h-4 w-4 text-brand-500" /> Client
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Acme Corp portal</span>
            </button>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            Tap a card to fill the form, then press <b>Sign in</b>.
          </p>
        </div>
      )}
    </AuthShell>
  );
}
