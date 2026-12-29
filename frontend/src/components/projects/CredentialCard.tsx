'use client';

import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Tooltip } from '@/components/ui/Tooltip';
import { useToast } from '@/components/ui/ToastProvider';
import type { Credential, CredentialRevealData } from '@/types/credential';

interface CredentialCardProps {
  credential: Credential;
  revealedData?: CredentialRevealData | null;
  onRequestReveal: (credential: Credential, copyField?: 'password' | 'secret') => void;
  onHideSecrets: (credentialId: string) => void;
  onEdit: (credential: Credential) => void;
  onDelete: (credential: Credential) => void;
}

export function CredentialCard({
  credential,
  revealedData = null,
  onRequestReveal,
  onHideSecrets,
  onEdit,
  onDelete,
}: CredentialCardProps) {
  const { showToast } = useToast();
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const isRevealed = Boolean(revealedData);

  // Auto-hide revealed secrets after 60 seconds in memory.
  useEffect(() => {
    if (!isRevealed) return;
    const timer = setTimeout(() => {
      onHideSecrets(credential.id);
    }, 60_000);
    return () => clearTimeout(timer);
  }, [isRevealed, credential.id, onHideSecrets]);

  async function copyText(fieldKey: string, value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(fieldKey);
      showToast({
        title: `${label} copied`,
        description: 'Copied to clipboard.',
        variant: 'info',
      });
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      showToast({ title: 'Copy failed', variant: 'error' });
    }
  }

  return (
    <div className="rounded-2xl border border-hairline/90 bg-surface/78 p-5 backdrop-blur-md shadow-[0_1px_2px_rgba(32,33,36,0.03),0_8px_24px_-14px_rgba(32,33,36,0.07),inset_0_1px_0_rgba(255,255,255,0.8)] transition-all duration-200 hover:border-hairline-strong hover:bg-surface/88 hover:shadow-[0_12px_28px_-12px_rgba(82,103,217,0.14)]">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline/80 pb-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex h-7.5 w-7.5 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <h4 className="truncate text-sm font-semibold tracking-[-0.01em] text-ink">
              {credential.title}
            </h4>
            <Badge variant="accent">{credential.category}</Badge>
          </div>
          {credential.platform ? (
            <p className="mt-1.5 text-xs font-medium text-ink-secondary">
              Platform: <span className="text-ink">{credential.platform}</span>
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          {credential.has_password || credential.has_secret ? (
            isRevealed ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leftIcon={<EyeOff className="h-3.5 w-3.5" />}
                onClick={() => onHideSecrets(credential.id)}
              >
                Hide
              </Button>
            ) : (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leftIcon={<Eye className="h-3.5 w-3.5" />}
                onClick={() => onRequestReveal(credential)}
              >
                Reveal
              </Button>
            )
          ) : null}

          <Tooltip label="Edit credential">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Edit ${credential.title}`}
              onClick={() => onEdit(credential)}
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </Tooltip>
          <Tooltip label="Delete credential">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Delete ${credential.title}`}
              className="text-status-danger hover:bg-status-danger-soft hover:text-status-danger"
              onClick={() => onDelete(credential)}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </Tooltip>
        </div>
      </div>

      <div className="mt-3.5 space-y-2 text-xs">
        {credential.login_url ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline/70 bg-elevated px-3 py-2">
            <span className="shrink-0 font-medium text-ink-secondary">
              Login URL
            </span>
            <div className="flex min-w-0 items-center gap-1">
              <span className="truncate font-mono text-ink">
                {credential.login_url}
              </span>
              <button
                type="button"
                onClick={() =>
                  void copyText('url', credential.login_url!, 'Login URL')
                }
                aria-label="Copy login URL"
                className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-canvas-secondary hover:text-ink"
              >
                {copiedField === 'url' ? (
                  <Check className="h-3.5 w-3.5 text-status-success" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
              <a
                href={credential.login_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open login URL in new tab"
                className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-canvas-secondary hover:text-accent"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ) : null}

        {credential.username ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline/70 bg-elevated px-3 py-2">
            <span className="font-medium text-ink-secondary">Username</span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-ink">{credential.username}</span>
              <button
                type="button"
                onClick={() =>
                  void copyText('username', credential.username!, 'Username')
                }
                aria-label="Copy username"
                className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-canvas-secondary hover:text-ink"
              >
                {copiedField === 'username' ? (
                  <Check className="h-3.5 w-3.5 text-status-success" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        ) : null}

        {credential.email ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline/70 bg-elevated px-3 py-2">
            <span className="font-medium text-ink-secondary">Email</span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-ink">{credential.email}</span>
              <button
                type="button"
                onClick={() => void copyText('email', credential.email!, 'Email')}
                aria-label="Copy email"
                className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-canvas-secondary hover:text-ink"
              >
                {copiedField === 'email' ? (
                  <Check className="h-3.5 w-3.5 text-status-success" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        ) : null}

        {credential.has_password ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-canvas-secondary/60 px-3 py-2">
            <span className="flex items-center gap-1.5 font-medium text-ink-secondary">
              <Lock className="h-3 w-3 text-ink-muted" aria-hidden="true" />
              <span>Password</span>
            </span>
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate font-mono text-ink">
                {revealedData?.password ??
                  credential.password_masked ??
                  '••••••••••••'}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (revealedData?.password) {
                    void copyText('password', revealedData.password, 'Password');
                  } else {
                    onRequestReveal(credential, 'password');
                  }
                }}
                aria-label="Copy password"
                title={
                  revealedData?.password
                    ? 'Copy password'
                    : 'Authenticate to copy password'
                }
                className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-surface hover:text-ink"
              >
                {copiedField === 'password' ? (
                  <Check className="h-3.5 w-3.5 text-status-success" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        ) : null}

        {credential.has_secret ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-canvas-secondary/60 px-3 py-2">
            <span className="flex items-center gap-1.5 font-medium text-ink-secondary">
              <Lock className="h-3 w-3 text-ink-muted" aria-hidden="true" />
              <span>API Key / Secret</span>
            </span>
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate font-mono text-ink">
                {revealedData?.secret ??
                  credential.secret_masked ??
                  '••••••••••••'}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (revealedData?.secret) {
                    void copyText(
                      'secret',
                      revealedData.secret,
                      'API Key / Secret'
                    );
                  } else {
                    onRequestReveal(credential, 'secret');
                  }
                }}
                aria-label="Copy API key or secret"
                title={
                  revealedData?.secret
                    ? 'Copy secret'
                    : 'Authenticate to copy secret'
                }
                className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-surface hover:text-ink"
              >
                {copiedField === 'secret' ? (
                  <Check className="h-3.5 w-3.5 text-status-success" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        ) : null}

        {credential.description ? (
          <p className="pt-1 leading-relaxed text-ink-secondary">
            {credential.description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
