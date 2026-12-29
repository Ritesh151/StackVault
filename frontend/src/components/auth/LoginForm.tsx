'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/ToastProvider';
import { useAuth } from '@/hooks/useAuth';
import { isValidEmailFormat, sanitizeRedirectPath } from '@/lib/utils';
import { ApiRequestError } from '@/types/api';

interface FieldErrors {
  email?: string;
  password?: string;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  function validateFields(nextEmail: string, nextPassword: string): FieldErrors {
    const errors: FieldErrors = {};
    const trimmedEmail = nextEmail.trim();

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!isValidEmailFormat(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!nextPassword || !nextPassword.trim()) {
      errors.password = 'Password is required.';
    }

    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLockRef.current || isSubmitting) {
      return;
    }

    setFormError(null);
    const errors = validateFields(email, password);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);

    try {
      const user = await login({
        email: email.trim(),
        password,
      });

      showToast({
        title: 'Welcome back',
        description: `Signed in as ${user.full_name}.`,
        variant: 'success',
      });

      const targetPath = sanitizeRedirectPath(searchParams.get('from'));
      router.replace(targetPath);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setFormError(error.message);
      } else {
        setFormError('An unexpected error occurred while signing in. Please try again.');
      }
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="animate-card-enter group relative w-full max-w-[430px] overflow-hidden border-hairline/90 bg-surface/80 backdrop-blur-xl shadow-[0_24px_60px_-24px_rgba(24,34,47,0.16),0_2px_8px_-2px_rgba(24,34,47,0.05),inset_0_1px_0_rgba(255,255,255,0.88)]">
      <div
        aria-hidden="true"
        className="animate-hero-aura pointer-events-none absolute -top-16 left-1/2 h-48 w-64 -translate-x-1/2 rounded-full blur-[46px]"
        style={{
          background:
            'radial-gradient(circle, rgba(92, 134, 198, 0.24), rgba(30, 52, 75, 0.08) 55%, transparent 78%)',
        }}
      />
      <CardContent className="relative z-10 p-7 sm:p-9">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center">
            <BrandLogo className="h-12 w-12 drop-shadow-[0_6px_16px_rgba(30,52,75,0.22)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:-rotate-3" />
          </div>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-accent uppercase">
            Encrypted Project Hub
          </p>
          <h1 className="mt-1 text-[22px] font-bold tracking-[-0.025em] text-ink">
            StackVault
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Sign in to access your workspace and project vault
          </p>
        </div>

        {formError ? (
          <div
            role="alert"
            className="animate-dropdown-enter mb-5 flex items-start gap-2.5 rounded-xl border border-status-danger/25 bg-status-danger-soft px-3.5 py-3 text-sm text-status-danger"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            value={email}
            disabled={isSubmitting}
            error={fieldErrors.email}
            leadingIcon={<Mail className="h-4 w-4" />}
            onChange={(e) => {
              const value = e.target.value;
              setEmail(value);
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }
              if (formError) setFormError(null);
            }}
            required
          />

          <Input
            label="Password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            disabled={isSubmitting}
            error={fieldErrors.password}
            leadingIcon={<Lock className="h-4 w-4" />}
            trailingElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={isSubmitting}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-canvas-secondary hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            }
            onChange={(e) => {
              const value = e.target.value;
              setPassword(value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }
              if (formError) setFormError(null);
            }}
            required
          />

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              isLoading={isSubmitting}
              loadingText="Signing in..."
            >
              Sign in
            </Button>
          </div>
        </form>

        <div className="mt-6 border-t border-hairline/80 pt-4 text-center">
          <p className="text-[11px] font-medium text-ink-muted">
            Protected by encrypted HttpOnly session authentication
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
