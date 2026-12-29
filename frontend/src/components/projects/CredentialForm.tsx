'use client';

import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, Lock, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { CREDENTIAL_CATEGORY_OPTIONS } from '@/config/projects';
import { normalizeHttpUrlInput } from '@/lib/utils';
import type {
  Credential,
  CredentialCategory,
  CredentialPayload,
} from '@/types/credential';

interface CredentialFormProps {
  isOpen: boolean;
  initialCredential?: Credential | null;
  onSave: (payload: CredentialPayload) => Promise<void>;
  onCancel: () => void;
}

export function CredentialForm({
  isOpen,
  initialCredential = null,
  onSave,
  onCancel,
}: CredentialFormProps) {
  if (!isOpen) return null;

  return (
    <CredentialFormModal
      key={initialCredential?.id ?? 'new'}
      initialCredential={initialCredential}
      onSave={onSave}
      onCancel={onCancel}
    />
  );
}

function CredentialFormModal({
  initialCredential,
  onSave,
  onCancel,
}: {
  initialCredential: Credential | null;
  onSave: (payload: CredentialPayload) => Promise<void>;
  onCancel: () => void;
}) {
  const isEdit = Boolean(initialCredential);

  const [title, setTitle] = useState(initialCredential?.title ?? '');
  const [username, setUsername] = useState(initialCredential?.username ?? '');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState(initialCredential?.email ?? '');
  const [platform, setPlatform] = useState(initialCredential?.platform ?? '');
  const [category, setCategory] = useState<CredentialCategory>(
    initialCredential?.category ?? 'Application Login'
  );
  const [loginUrl, setLoginUrl] = useState(initialCredential?.login_url ?? '');
  const [secret, setSecret] = useState('');
  const [clearPassword, setClearPassword] = useState(false);
  const [clearSecret, setClearSecret] = useState(false);
  const [description, setDescription] = useState(
    initialCredential?.description ?? ''
  );
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (isSubmitting) return;

    if (title.trim().length < 2) {
      setError('Credential title must be at least 2 characters.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const cleanedLoginUrl = loginUrl.trim()
        ? normalizeHttpUrlInput(loginUrl)
        : null;
      await onSave({
        title: title.trim(),
        platform: platform.trim(),
        category,
        login_url: cleanedLoginUrl,
        username: username.trim() || null,
        email: email.trim() || null,
        password: clearPassword ? null : password || null,
        secret: clearSecret ? null : secret || null,
        clear_password: isEdit ? clearPassword : false,
        clear_secret: isEdit ? clearSecret : false,
        description: description.trim(),
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save credential.'
      );
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog
      isOpen
      onClose={onCancel}
      disableClose={isSubmitting}
      titleId="credential-form-title"
      maxWidthClass="max-w-2xl"
    >
      <div className="flex items-start justify-between gap-3 border-b border-hairline/80 pb-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <KeyRound className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3
                id="credential-form-title"
                className="text-[15.5px] font-semibold tracking-[-0.015em] text-ink"
              >
                {isEdit ? 'Edit Vault Credential' : 'Add Vault Credential'}
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full border border-status-success/20 bg-status-success-soft px-2 py-0.5 text-[10px] font-medium text-status-success">
                <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                <span>AES-256-GCM</span>
              </span>
            </div>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Enter title, username, and password — saved with AES-256-GCM encryption.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onCancel}
          aria-label="Close credential dialog"
          className="cursor-pointer rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-canvas-secondary hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {error ? (
        <div
          role="alert"
          className="animate-dropdown-enter mt-3.5 rounded-xl border border-status-danger/25 bg-status-danger-soft px-3.5 py-2.5 text-xs font-medium text-status-danger"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3">
        {/* Core Manual Entry Row: Title, Username, Password */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Credential Title *"
            placeholder="e.g. Production Admin Login"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            required
          />
          <Input
            label="Username"
            placeholder="e.g. deploy_admin"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder={
                isEdit && initialCredential?.has_password && !clearPassword
                  ? 'Leave blank to keep existing password'
                  : 'Enter password'
              }
              value={password}
              disabled={clearPassword}
              onChange={(e) => {
                setPassword(e.target.value);
                setClearPassword(false);
              }}
              trailingElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="cursor-pointer rounded-lg p-1 text-ink-muted hover:bg-canvas-secondary hover:text-ink"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              }
            />
            {isEdit && initialCredential?.has_password ? (
              <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 text-xs text-ink-secondary">
                <input
                  type="checkbox"
                  checked={clearPassword}
                  onChange={(e) => {
                    setClearPassword(e.target.checked);
                    if (e.target.checked) setPassword('');
                  }}
                  className="h-3.5 w-3.5 rounded border-hairline-strong text-accent"
                />
                <span>Clear stored password</span>
              </label>
            ) : null}
          </div>

          <Input
            label="Email Address (Optional)"
            type="email"
            placeholder="ops@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        {/* Optional Metadata */}
        <div className="space-y-3 border-t border-hairline/75 pt-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Platform / Service (Optional)"
              placeholder="e.g. DigitalOcean, MongoDB Atlas"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
            />
            <div className="space-y-1.5">
              <label className="block text-[13px] font-medium text-ink">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CredentialCategory)}
                className="h-10.5 w-full rounded-xl border border-hairline bg-surface px-3 text-sm text-ink transition-all duration-150 hover:border-hairline-strong focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/15"
              >
                {CREDENTIAL_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Login URL (Optional)"
              type="text"
              inputMode="url"
              placeholder="https://portal.example.com/login"
              value={loginUrl}
              onChange={(e) => setLoginUrl(e.target.value)}
              onBlur={() => {
                if (loginUrl.trim()) {
                  setLoginUrl(normalizeHttpUrlInput(loginUrl));
                }
              }}
            />

            <div>
              <Input
                label="Secret / API Key (Optional)"
                type={showPassword ? 'text' : 'password'}
                autoComplete="off"
                placeholder={
                  isEdit && initialCredential?.has_secret && !clearSecret
                    ? 'Leave blank to keep existing API key'
                    : 'Optional API key, token, or secret'
                }
                value={secret}
                disabled={clearSecret}
                onChange={(e) => {
                  setSecret(e.target.value);
                  setClearSecret(false);
                }}
              />
              {isEdit && initialCredential?.has_secret ? (
                <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 text-xs text-ink-secondary">
                  <input
                    type="checkbox"
                    checked={clearSecret}
                    onChange={(e) => {
                      setClearSecret(e.target.checked);
                      if (e.target.checked) setSecret('');
                    }}
                    className="h-3.5 w-3.5 rounded border-hairline-strong text-accent"
                  />
                  <span>Clear stored API key / secret</span>
                </label>
              ) : null}
            </div>
          </div>

          <Input
            label="Notes (Optional)"
            placeholder="Role scope, MFA instructions, rotation notes..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-hairline/80 pt-3.5">
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            {isEdit ? 'Save Changes' : 'Save Credential'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
