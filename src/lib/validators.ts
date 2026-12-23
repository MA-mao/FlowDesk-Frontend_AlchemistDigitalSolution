const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(value: string): string | undefined {
  const v = value.trim();
  if (!v) return 'Email is required.';
  if (!EMAIL_RE.test(v)) return 'Enter a valid email address.';
  return undefined;
}

export function validateRequired(value: string, label: string): string | undefined {
  return value.trim() ? undefined : `${label} is required.`;
}

export function validateLoginPassword(value: string): string | undefined {
  if (!value) return 'Password is required.';
  if (value.length < 6) return 'Password must be at least 6 characters.';
  return undefined;
}

export interface PasswordRules {
  length: boolean;
  upper: boolean;
  lower: boolean;
  number: boolean;
}

export function passwordRules(value: string): PasswordRules {
  return {
    length: value.length >= 8,
    upper: /[A-Z]/.test(value),
    lower: /[a-z]/.test(value),
    number: /\d/.test(value),
  };
}

export function passwordScore(value: string): number {
  const r = passwordRules(value);
  let score = Object.values(r).filter(Boolean).length;
  if (value.length >= 12 && /[^A-Za-z0-9]/.test(value)) score += 1;
  return Math.min(score, 5);
}

export function validateNewPassword(value: string): string | undefined {
  if (!value) return 'Password is required.';
  const r = passwordRules(value);
  if (!r.length) return 'Use at least 8 characters.';
  if (!r.upper || !r.lower) return 'Include both uppercase and lowercase letters.';
  if (!r.number) return 'Include at least one number.';
  return undefined;
}
