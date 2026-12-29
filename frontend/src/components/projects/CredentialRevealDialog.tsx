'use client';

import { useState, type FormEvent } from 'react';
import { Eye, Lock, ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';

interface CredentialRevealDialogProps {
  isOpen: boolean;
  targetLabel: string;
  onConfirm: (currentPassword: string) => Promise<void>;
  onCancel: () => void;
}

export function CredentialRevealDialog({
  isOpen,
  targetLabel,
  onConfirm,
  onCancel,
}: CredentialRevealDialogProps) {
  if (!isOpen) return null;

  return (
    <CredentialRevealModal
      key={targetLabel}
      targetLabel={targetLabel}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}

function CredentialRevealModal({
  targetLabel,
  onConfirm,
  onCancel,
}: Omit<CredentialRevealDialogProps, 'isOpen'>) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (isSubmitting) return;
    if (!password.trim()) {
      setError('Please enter your account password to continue.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await onConfirm(password);
      setPassword('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Password verification failed. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog
      isOpen
      onClose={onCancel}
      disableClose={isSubmitting}
      titleId="reveal-dialog-title"
      maxWidthClass="max-w-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3
              id="reveal-dialog-title"
              className="text-base font-semibold tracking-[-0.01em] text-ink"
            >
              Re-authentication Required
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              Confirm your account password to decrypt and reveal{' '}
              <span className="font-semibold text-ink">{targetLabel}</span>.
              This access is audit logged.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={onCancel}
          aria-label="Close re-authentication dialog"
          className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-canvas-secondary hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <Input
          label="Your Account Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your login password"
          value={password}
          error={error ?? undefined}
          leadingIcon={<Lock className="h-4 w-4" />}
          disabled={isSubmitting}
          onChange={(e) => {
            setPassword(e.target.value);
            if (error) setError(null);
          }}
          autoFocus
          required
        />

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            loadingText="Verifying..."
            leftIcon={<Eye className="h-4 w-4" />}
          >
            Verify & Reveal
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
