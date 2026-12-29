'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink, Lock } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/ToastProvider';
import { normalizeHttpUrlInput } from '@/lib/utils';
import type { ApplicationUrlsPayload } from '@/types/project';

interface UrlFieldProps {
  label: string;
  value: string;
  placeholder: string;
  onChange: (next: string) => void;
}

function isValidHttpUrlInput(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (/\s/.test(trimmed)) return false;
  const normalized = normalizeHttpUrlInput(trimmed);
  try {
    const parsed = new URL(normalized);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      Boolean(parsed.host)
    );
  } catch {
    return false;
  }
}

function UrlInputField({ label, value, placeholder, onChange }: UrlFieldProps) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const trimmed = value.trim();
  const valid = isValidHttpUrlInput(trimmed);
  const resolvedUrl = trimmed ? normalizeHttpUrlInput(trimmed) : '';
  const canOpen = Boolean(trimmed && valid);

  async function handleCopy() {
    if (!trimmed) return;
    try {
      await navigator.clipboard.writeText(resolvedUrl || trimmed);
      setCopied(true);
      showToast({ title: 'URL copied', description: label, variant: 'info' });
      setTimeout(() => setCopied(false), 1500);
    } catch {
      showToast({ title: 'Copy failed', variant: 'error' });
    }
  }

  return (
    <Input
      label={label}
      type="text"
      inputMode="url"
      placeholder={placeholder}
      value={value}
      error={!valid ? 'Enter a valid URL or host (e.g. http://185.67.20.92:3000).' : undefined}
      onChange={(e) => onChange(e.target.value)}
      onBlur={() => {
        if (trimmed && valid && resolvedUrl !== value) {
          onChange(resolvedUrl);
        }
      }}
      trailingElement={
        trimmed ? (
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => void handleCopy()}
              aria-label={`Copy ${label}`}
              title="Copy URL"
              className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-canvas-secondary hover:text-ink"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-status-success" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            {canOpen ? (
              <a
                href={resolvedUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${label} in new tab`}
                title="Open in new tab"
                className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-canvas-secondary hover:text-accent"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : null}
          </div>
        ) : undefined
      }
    />
  );
}

interface ApplicationUrlFormProps {
  value: ApplicationUrlsPayload;
  hasExistingMongoUri?: boolean;
  maskedExistingMongoUri?: string | null;
  onChange: (next: ApplicationUrlsPayload) => void;
}

export function ApplicationUrlForm({
  value,
  hasExistingMongoUri = false,
  maskedExistingMongoUri = null,
  onChange,
}: ApplicationUrlFormProps) {
  function setField<K extends keyof ApplicationUrlsPayload>(
    key: K,
    val: ApplicationUrlsPayload[K]
  ) {
    onChange({ ...value, [key]: val });
  }

  const mongoInput = value.mongodb_uri ?? '';
  const isMongoValid =
    !mongoInput.trim() ||
    /^mongodb(\+srv)?:\/\/\S+$/i.test(mongoInput.trim());

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        <UrlInputField
          label="Frontend URL"
          value={value.frontend_production_url ?? ''}
          placeholder="http://185.67.20.92:3000 or https://app.example.com"
          onChange={(v) => setField('frontend_production_url', v || null)}
        />
        <UrlInputField
          label="Backend URL"
          value={value.backend_production_url ?? ''}
          placeholder="http://185.67.20.92:8000 or https://api.example.com"
          onChange={(v) => setField('backend_production_url', v || null)}
        />
        <UrlInputField
          label="Database URL"
          value={value.database_dashboard_url ?? ''}
          placeholder="https://cloud.mongodb.com/..."
          onChange={(v) => setField('database_dashboard_url', v || null)}
        />
        <UrlInputField
          label="Repository URL"
          value={value.github_repository_url ?? ''}
          placeholder="https://github.com/org/repo"
          onChange={(v) => setField('github_repository_url', v || null)}
        />
      </div>

      <div className="relative space-y-1.5 border-t border-hairline/75 pt-3.5">
        <span className="absolute top-3.5 right-0 inline-flex items-center gap-1 rounded-full border border-status-success/20 bg-status-success-soft px-2 py-0.5 text-[10.5px] font-medium text-status-success">
          <Lock className="h-3 w-3" aria-hidden="true" />
          <span>AES-256-GCM Encrypted</span>
        </span>
        <Input
          label="MongoDB Connection URI (Optional)"
          type="password"
          autoComplete="off"
          placeholder={
            hasExistingMongoUri && !value.clear_mongodb_uri
              ? `Stored securely (${maskedExistingMongoUri ?? '••••••••'}) — leave blank to keep`
              : 'mongodb+srv://username:password@cluster.example.net/dbname'
          }
          value={mongoInput}
          error={
            !isMongoValid
              ? 'URI must start with mongodb:// or mongodb+srv:// without spaces.'
              : undefined
          }
          onChange={(e) =>
            onChange({
              ...value,
              mongodb_uri: e.target.value || null,
              clear_mongodb_uri: false,
            })
          }
        />
        {hasExistingMongoUri ? (
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-secondary">
            <input
              type="checkbox"
              checked={Boolean(value.clear_mongodb_uri)}
              onChange={(e) =>
                onChange({
                  ...value,
                  clear_mongodb_uri: e.target.checked,
                  mongodb_uri: e.target.checked ? null : value.mongodb_uri,
                })
              }
              className="h-3.5 w-3.5 rounded border-hairline-strong text-accent focus:ring-accent/40"
            />
            <span>Remove stored MongoDB connection URI on save</span>
          </label>
        ) : null}
      </div>
    </div>
  );
}
