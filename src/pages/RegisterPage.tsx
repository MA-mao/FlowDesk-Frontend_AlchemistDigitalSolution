import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Briefcase, Building2, Check, Mail, ShieldCheck, UserRound, X } from 'lucide-react';
import type { Role } from '@/types';
import { AuthShell } from '@/components/layout/AuthShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useDocumentTitle } from '@/hooks/useMisc';
import { cn } from '@/lib/utils';
import { passwordRules, passwordScore, validateEmail, validateNewPassword, validateRequired } from '@/lib/validators';

interface Errors {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
  terms?: string;
}

const STRENGTH = [
  { label: 'Too weak', color: 'bg-rose-500' },
  { label: 'Too weak', color: 'bg-rose-500' },
  { label: 'Weak', color: 'bg-orange-500' },
  { label: 'Fair', color: 'bg-amber-500' },
  { label: 'Strong', color: 'bg-emerald-500' },
  { label: 'Very strong', color: 'bg-emerald-500' },
];

export default function RegisterPage() {
  useDocumentTitle('Create account · FlowDesk');
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState<Role>('client');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const rules = passwordRules(password);
  const score = passwordScore(password);

  const validateAll = (): Errors => ({
    name: validateRequired(name, 'Full name'),
    email: validateEmail(email),
    password: validateNewPassword(password),
    confirm: !confirm ? 'Please confirm your password.' : confirm !== password ? 'Passwords do not match.' : undefined,
    terms: terms ? undefined : 'You need to accept the terms to continue.',
  });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const v = validateAll();
    setErrors(v);
    if (Object.values(v).some(Boolean)) return;

    setSubmitting(true);
    try {
      const user = await register({ name: name.trim(), email: email.trim(), password, company: company.trim() || undefined, role });
      toast.success('Account created', `Welcome to FlowDesk, ${user.name.split(' ')[0]}!`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create your account.');
    } finally {
      setSubmitting(false);
    }
  };

  const roles: { value: Role; label: string; hint: string; icon: typeof UserRound }[] = [
    { value: 'client', label: 'Client', hint: 'Track projects & invoices', icon: UserRound },
    { value: 'admin', label: 'Agency admin', hint: 'Manage everything', icon: ShieldCheck },
  ];

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join FlowDesk and get everything in one place."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-600 hover:underline dark:text-brand-300">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && (
          <div role="alert" className="flex animate-scale-in items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {formError}
          </div>
        )}

        <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium text-slate-700 dark:text-slate-200">I am joining as</legend>
          <div className="grid grid-cols-2 gap-2.5">
            {roles.map(({ value, label, hint, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setRole(value)}
                aria-pressed={role === value}
                className={cn(
                  'flex flex-col items-start gap-0.5 rounded-xl border p-3 text-left transition-all',
                  role === value
                    ? 'border-brand-500 bg-brand-50 ring-4 ring-brand-500/10 dark:border-brand-400 dark:bg-brand-500/15'
                    : 'border-slate-300 bg-white hover:border-slate-400 dark:border-white/10 dark:bg-white/[0.03]',
                )}
              >
                <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                  <Icon className="h-4 w-4 text-brand-500" /> {label}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">{hint}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <Input
          label="Full name"
          autoComplete="name"
          placeholder="Jane Cooper"
          leftIcon={<UserRound />}
          value={name}
          error={errors.name}
          onChange={(e) => {
            setName(e.target.value);
            if (errors.name) setErrors((p) => ({ ...p, name: validateRequired(e.target.value, 'Full name') }));
          }}
        />
        <Input
          label="Work email"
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
          onBlur={() => email && setErrors((p) => ({ ...p, email: validateEmail(email) }))}
        />
        <Input
          label={role === 'client' ? 'Company (optional)' : 'Agency / team (optional)'}
          autoComplete="organization"
          placeholder={role === 'client' ? 'Acme Corp' : 'FlowDesk Studio'}
          leftIcon={role === 'client' ? <Building2 /> : <Briefcase />}
          value={company}
          onChange={(e) => setCompany(e.target.value)}
        />

        <div>
          <PasswordInput
            label="Password"
            autoComplete="new-password"
            placeholder="Create a strong password"
            value={password}
            error={errors.password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((p) => ({ ...p, password: validateNewPassword(e.target.value) }));
            }}
          />
          {password && (
            <div className="mt-3 animate-fade-in">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className={cn('h-1.5 flex-1 rounded-full transition-colors duration-300', score >= i ? STRENGTH[score].color : 'bg-slate-200 dark:bg-white/10')}
                  />
                ))}
                <span className="ml-2 w-20 text-right text-xs font-semibold text-slate-600 dark:text-slate-300">{STRENGTH[score].label}</span>
              </div>
              <ul className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1">
                {[
                  [rules.length, '8+ characters'],
                  [rules.upper, 'Uppercase letter'],
                  [rules.lower, 'Lowercase letter'],
                  [rules.number, 'A number'],
                ].map(([ok, label]) => (
                  <li key={label as string} className={cn('flex items-center gap-1.5 text-xs', ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400')}>
                    {ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                    {label as string}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <PasswordInput
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={confirm}
          error={errors.confirm}
          onChange={(e) => {
            setConfirm(e.target.value);
            if (errors.confirm) setErrors((p) => ({ ...p, confirm: e.target.value === password ? undefined : 'Passwords do not match.' }));
          }}
        />

        <div>
          <label className="flex cursor-pointer select-none items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={terms}
              onChange={(e) => {
                setTerms(e.target.checked);
                if (e.target.checked) setErrors((p) => ({ ...p, terms: undefined }));
              }}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <span>
              I agree to the <span className="font-semibold text-slate-900 dark:text-white">Terms of Service</span> and{' '}
              <span className="font-semibold text-slate-900 dark:text-white">Privacy Policy</span>.
            </span>
          </label>
          {errors.terms && (
            <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-3.5 w-3.5" /> {errors.terms}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" className="w-full" loading={submitting} rightIcon={<ArrowRight className="h-4 w-4" />}>
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
    </AuthShell>
  );
}
