'use client';

import { useState } from 'react';
import { Eye, EyeOff, Lock, Plus, Server, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import type { ServerConfig } from '@/types/project';

interface ServerConfigurationFormProps {
  servers: ServerConfig[];
  sshPasswords: Record<string, string>;
  existingVaultServerIds?: Record<string, boolean>;
  onChange: (next: ServerConfig[]) => void;
  onSshPasswordChange: (serverId: string, password: string) => void;
}

function createEmptyServer(): ServerConfig {
  return {
    id:
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    provider: 'Custom',
    custom_provider: null,
    server_name: '',
    ip_address: null,
    hostname: null,
    operating_system: null,
    region: null,
    ssh_port: 22,
    deployment_method: null,
    dashboard_url: null,
    notes: '',
  };
}

export function ServerConfigurationForm({
  servers,
  sshPasswords,
  existingVaultServerIds = {},
  onChange,
  onSshPasswordChange,
}: ServerConfigurationFormProps) {
  const [visiblePasswords, setVisiblePasswords] = useState<
    Record<string, boolean>
  >({});

  function handleAddServer() {
    onChange([...servers, createEmptyServer()]);
  }

  function handleRemoveServer(id: string) {
    onChange(servers.filter((srv) => srv.id !== id));
    onSshPasswordChange(id, '');
  }

  function updateServer(
    id: string,
    patch: Partial<ServerConfig>,
    fallbackName?: string
  ) {
    onChange(
      servers.map((srv) => {
        if (srv.id !== id) return srv;
        const next = { ...srv, ...patch };
        if (fallbackName !== undefined) {
          next.server_name = fallbackName;
        }
        return next;
      })
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
          <Lock className="h-3.5 w-3.5 text-status-success" aria-hidden="true" />
          <span>SSH passwords are encrypted with AES-256-GCM inside your Credential Vault.</span>
        </span>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          leftIcon={<Plus className="h-3.5 w-3.5" />}
          onClick={handleAddServer}
        >
          Add Server Configuration
        </Button>
      </div>

      {servers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-hairline-strong bg-elevated/60 px-5 py-7 text-center">
          <Server className="mx-auto h-5 w-5 text-ink-muted" aria-hidden="true" />
          <p className="mt-1.5 text-sm font-medium text-ink">
            No server added yet
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Click Add Server Configuration to add Hosting Provider, SSH IP, and SSH Password.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {servers.map((server, index) => {
            const providerValue =
              server.provider === 'Custom'
                ? server.custom_provider ?? ''
                : server.custom_provider || server.provider;
            const sshPwdValue = sshPasswords[server.id] ?? '';
            const hasSavedVaultPwd = Boolean(existingVaultServerIds[server.id]);
            const isVisible = Boolean(visiblePasswords[server.id]);

            return (
              <div
                key={server.id}
                className="rounded-xl border border-hairline bg-elevated/70 p-4"
              >
                <div className="mb-3 flex items-center justify-between border-b border-hairline/75 pb-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-6.5 w-6.5 items-center justify-center rounded-lg bg-accent-soft text-accent">
                      <Server className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                    <h4 className="text-xs font-semibold tracking-wide text-ink uppercase">
                      Server #{index + 1}
                    </h4>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-status-danger hover:bg-status-danger-soft hover:text-status-danger"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => handleRemoveServer(server.id)}
                  >
                    Remove
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  <Input
                    label="Hosting Provider"
                    placeholder="e.g. CloudOnFire, Contabo, AWS"
                    value={providerValue}
                    onChange={(e) => {
                      const val = e.target.value;
                      const derivedName =
                        val.trim() || server.ip_address?.trim() || '';
                      updateServer(
                        server.id,
                        {
                          provider: 'Custom',
                          custom_provider: val || null,
                        },
                        derivedName
                      );
                    }}
                  />

                  <Input
                    label="SSH IP"
                    placeholder="e.g. 185.67.20.92"
                    value={server.ip_address ?? ''}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const derivedName =
                        providerValue.trim() || raw.trim() || '';
                      updateServer(
                        server.id,
                        { ip_address: raw || null },
                        derivedName
                      );
                    }}
                  />

                  <Input
                    label="SSH Password"
                    type={isVisible ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder={
                      hasSavedVaultPwd
                        ? 'Stored in Vault (••••) — enter to update'
                        : 'Enter SSH password'
                    }
                    value={sshPwdValue}
                    onChange={(e) =>
                      onSshPasswordChange(server.id, e.target.value)
                    }
                    trailingElement={
                      <button
                        type="button"
                        onClick={() =>
                          setVisiblePasswords((prev) => ({
                            ...prev,
                            [server.id]: !isVisible,
                          }))
                        }
                        aria-label={
                          isVisible ? 'Hide SSH password' : 'Show SSH password'
                        }
                        className="cursor-pointer rounded-lg p-1 text-ink-muted hover:bg-canvas-secondary hover:text-ink"
                      >
                        {isVisible ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    }
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
