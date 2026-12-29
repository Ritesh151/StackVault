'use client';

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Database,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  Globe,
  KeyRound,
  Layers,
  Lock,
  Plus,
  Server,
  Trash2,
} from 'lucide-react';
import { CredentialCard } from '@/components/projects/CredentialCard';
import { CredentialForm } from '@/components/projects/CredentialForm';
import { CredentialRevealDialog } from '@/components/projects/CredentialRevealDialog';
import { ProjectDocumentationEditor } from '@/components/projects/ProjectDocumentationEditor';
import { ProjectStatusBadge } from '@/components/projects/ProjectStatusBadge';
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/ToastProvider';
import { toApplicationUrlsPayload } from '@/config/projects';
import { buildMediaUrl } from '@/lib/api-client';
import { cn, formatShortDate, isSafeHttpUrl } from '@/lib/utils';
import { credentialService } from '@/services/credential.service';
import { projectService } from '@/services/project.service';
import type {
  Credential,
  CredentialPayload,
  CredentialRevealData,
} from '@/types/credential';
import type { Project, ProjectAuditLog, TechnicalNotes } from '@/types/project';

function UrlDisplayRow({ label, url }: { label: string; url: string | null }) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  if (!url) return null;

  const safeHref = isSafeHttpUrl(url) ? url.trim() : null;

  async function handleCopy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast({ title: `${label} copied`, variant: 'info' });
      setTimeout(() => setCopied(false), 1500);
    } catch {
      showToast({ title: 'Copy failed', variant: 'error' });
    }
  }

  return (
    <div className="flex items-center justify-between gap-2.5 rounded-xl border border-hairline/80 bg-elevated/75 px-3 py-2 text-xs">
      <span className="shrink-0 font-medium text-ink-secondary">{label}</span>
      <div className="flex min-w-0 items-center gap-1">
        <span className="truncate font-mono text-ink">{url}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label={`Copy ${label}`}
          className="cursor-pointer rounded-lg p-1 text-ink-muted transition-colors hover:bg-canvas-secondary hover:text-ink"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-status-success" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
        </button>
        {safeHref ? (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${label} in new tab`}
            className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-canvas-secondary hover:text-accent"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : null}
      </div>
    </div>
  );
}

export function ProjectDetails({ projectId }: { projectId: string }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [auditLogs, setAuditLogs] = useState<ProjectAuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [bottomTab, setBottomTab] = useState<'notes' | 'audit'>('notes');
  const [isDocsModalOpen, setIsDocsModalOpen] = useState(false);
  const [docsDraft, setDocsDraft] = useState<TechnicalNotes | null>(null);
  const [isSavingDocs, setIsSavingDocs] = useState(false);

  // Vault state (kept strictly in memory)
  const [revealedCredentials, setRevealedCredentials] = useState<
    Record<string, CredentialRevealData>
  >({});
  const [revealedDbUri, setRevealedDbUri] = useState<string | null>(null);

  // Modals & confirmations
  const [isCredModalOpen, setIsCredModalOpen] = useState(false);
  const [editingCredential, setEditingCredential] = useState<Credential | null>(
    null
  );
  const [revealPrompt, setRevealPrompt] = useState<
    | { type: 'credential'; credential: Credential; copyField?: 'password' | 'secret' }
    | { type: 'db_uri' }
    | null
  >(null);
  const [deleteCredTarget, setDeleteCredTarget] = useState<Credential | null>(
    null
  );
  const [isDeletingCred, setIsDeletingCred] = useState(false);
  const [isDeleteProjectOpen, setIsDeleteProjectOpen] = useState(false);
  const [isDeletingProject, setIsDeletingProject] = useState(false);
  const [isActionBusy, setIsActionBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      projectService.getById(projectId),
      credentialService.list(projectId),
      projectService.getAuditLogs(projectId),
    ])
      .then(([proj, creds, logs]) => {
        if (!active) return;
        setProject(proj);
        setCredentials(creds);
        setAuditLogs(logs);
        setLoadError(null);
        setIsLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : 'Unable to load project details.'
        );
        setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  useEffect(() => {
    if (!revealedDbUri) return;
    const timer = setTimeout(() => setRevealedDbUri(null), 60_000);
    return () => clearTimeout(timer);
  }, [revealedDbUri]);

  async function copyPlainText(key: string, value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      showToast({ title: `${label} copied`, variant: 'info' });
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      showToast({ title: 'Copy failed', variant: 'error' });
    }
  }

  async function handleDuplicateProject() {
    if (!project || isActionBusy) return;
    setIsActionBusy(true);
    try {
      const copy = await projectService.duplicate(project.id);
      showToast({
        title: 'Project duplicated',
        description: `Created "${copy.name}".`,
        variant: 'success',
      });
      router.push(`/project-management/${copy.id}`);
    } catch (err) {
      showToast({
        title: 'Duplication failed',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setIsActionBusy(false);
    }
  }

  async function handleToggleArchive() {
    if (!project || isActionBusy) return;
    setIsActionBusy(true);
    try {
      const updated = await projectService.toggleArchive(project.id);
      setProject(updated);
      showToast({
        title:
          updated.status === 'Archived' ? 'Project archived' : 'Project restored',
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setIsActionBusy(false);
    }
  }

  async function handleDeleteProject() {
    if (!project || isDeletingProject) return;
    setIsDeletingProject(true);
    try {
      await projectService.delete(project.id);
      showToast({
        title: 'Project deleted',
        description: `${project.name} and its credential vault were removed.`,
        variant: 'info',
      });
      router.replace('/project-management');
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
      setIsDeletingProject(false);
    }
  }

  async function handleSaveCredential(payload: CredentialPayload) {
    if (!project) return;
    if (editingCredential) {
      const updated = await credentialService.update(
        project.id,
        editingCredential.id,
        payload
      );
      setCredentials((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      showToast({ title: 'Credential updated', variant: 'success' });
    } else {
      const created = await credentialService.create(project.id, payload);
      setCredentials((prev) => [created, ...prev]);
      showToast({ title: 'Credential saved securely', variant: 'success' });
    }
    setEditingCredential(null);
    setIsCredModalOpen(false);
    const logs = await projectService.getAuditLogs(project.id).catch(() => []);
    setAuditLogs(logs);
  }

  async function handleDeleteCredential() {
    if (!project || !deleteCredTarget || isDeletingCred) return;
    setIsDeletingCred(true);
    try {
      await credentialService.delete(project.id, deleteCredTarget.id);
      setCredentials((prev) =>
        prev.filter((item) => item.id !== deleteCredTarget.id)
      );
      setDeleteCredTarget(null);
      showToast({ title: 'Credential deleted', variant: 'info' });
      const logs = await projectService.getAuditLogs(project.id).catch(() => []);
      setAuditLogs(logs);
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setIsDeletingCred(false);
    }
  }

  async function handleConfirmReveal(currentPassword: string) {
    if (!project || !revealPrompt) return;

    if (revealPrompt.type === 'db_uri') {
      const revealed = await projectService.revealDbUri(
        project.id,
        currentPassword
      );
      setRevealedDbUri(revealed.mongodb_uri);
      setRevealPrompt(null);
      const logs = await projectService.getAuditLogs(project.id).catch(() => []);
      setAuditLogs(logs);
      return;
    }

    const revealed = await credentialService.reveal(
      project.id,
      revealPrompt.credential.id,
      currentPassword
    );
    setRevealedCredentials((prev) => ({ ...prev, [revealed.id]: revealed }));

    if (revealPrompt.copyField) {
      const valueToCopy =
        revealPrompt.copyField === 'password'
          ? revealed.password
          : revealed.secret;
      if (valueToCopy && navigator.clipboard) {
        await navigator.clipboard.writeText(valueToCopy);
        showToast({
          title:
            revealPrompt.copyField === 'password'
              ? 'Password copied'
              : 'Secret copied',
          variant: 'success',
        });
      }
    }

    setRevealPrompt(null);
    const logs = await projectService.getAuditLogs(project.id).catch(() => []);
    setAuditLogs(logs);
  }

  async function handleSaveDocumentation() {
    if (!project || !docsDraft || isSavingDocs) return;
    setIsSavingDocs(true);
    try {
      const updated = await projectService.update(project.id, {
        name: project.name,
        slug: project.slug,
        description: project.description,
        image_url: project.image_url,
        category: project.category,
        status: project.status,
        start_date: project.start_date,
        end_date: project.end_date,
        tags: project.tags,
        technologies: project.technologies,
        servers: project.servers,
        application_urls: toApplicationUrlsPayload(project.application_urls),
        technical_notes: docsDraft,
      });
      setProject(updated);
      setIsDocsModalOpen(false);
      setDocsDraft(null);
      showToast({
        title: 'Documentation saved',
        description: 'Optional project notes updated.',
        variant: 'success',
      });
      const logs = await projectService.getAuditLogs(project.id).catch(() => []);
      setAuditLogs(logs);
    } catch (err) {
      showToast({
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Unable to save documentation.',
        variant: 'error',
      });
    } finally {
      setIsSavingDocs(false);
    }
  }

  if (isLoading) {
    return <LoadingSkeleton variant="details" />;
  }

  if (loadError || !project) {
    return (
      <Card className="bg-surface/82">
        <CardContent className="py-10 text-center">
          <FolderKanban className="mx-auto h-7 w-7 text-ink-muted" aria-hidden="true" />
          <h2 className="mt-2 text-base font-semibold text-ink">
            Unable to Load Project
          </h2>
          <p className="mt-1 text-xs text-ink-secondary">
            {loadError ?? 'The requested project could not be found.'}
          </p>
          <Link
            href="/project-management"
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-medium text-white shadow-xs transition-colors hover:bg-accent-hover"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Projects</span>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const imageUrl = buildMediaUrl(project.image_url);
  const urls = project.application_urls;

  const techGroups = (
    [
      ['Frontend', project.technologies.frontend],
      ['Backend', project.technologies.backend],
      ['Database', project.technologies.database],
      ['Tooling', project.technologies.additional],
    ] as const
  ).filter(([, list]) => list.length > 0);

  const urlRows: Array<{ label: string; url: string | null }> = [
    { label: 'Frontend URL', url: urls.frontend_production_url },
    { label: 'Backend URL', url: urls.backend_production_url },
    { label: 'Database URL', url: urls.database_dashboard_url },
    { label: 'Repository', url: urls.github_repository_url },
    { label: 'Live App', url: urls.live_application_url },
    { label: 'Frontend Staging', url: urls.frontend_staging_url },
    { label: 'Frontend Dev', url: urls.frontend_development_url },
    { label: 'Frontend Repo', url: urls.frontend_repository_url },
    { label: 'Backend Staging', url: urls.backend_staging_url },
    { label: 'Backend Dev', url: urls.backend_development_url },
    { label: 'API Docs', url: urls.backend_api_docs_url },
    { label: 'Backend Repo', url: urls.backend_repository_url },
    { label: 'Registrar', url: urls.domain_registrar_url },
    { label: 'CI/CD', url: urls.cicd_dashboard_url },
  ].filter((item) => Boolean(item.url));

  const noteSections = (
    [
      ['additional_notes', 'Project Documentation'],
      ['installation_commands', 'Installation Commands'],
      ['deployment_instructions', 'Deployment Instructions'],
      ['environment_notes', 'Environment Configuration Notes'],
      ['server_configuration_notes', 'Server Configuration Notes'],
      ['api_documentation_notes', 'API Documentation Notes'],
      ['troubleshooting_notes', 'Troubleshooting Information'],
    ] as const
  ).filter(([key]) => Boolean(project.technical_notes[key]?.trim()));

  const hasEndpointInfo =
    urlRows.length > 0 ||
    urls.has_mongodb_uri ||
    Boolean(urls.database_provider || urls.database_name || urls.database_host || urls.domain_name);

  return (
    <div className="space-y-4 pb-8">
      {/* Compact Top Bar */}
      <div className="animate-card-enter flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/project-management"
          className="group/back inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary transition-colors hover:text-accent"
        >
          <ArrowLeft
            className="h-3.5 w-3.5 transition-transform duration-150 group-hover/back:-translate-x-0.5"
            aria-hidden="true"
          />
          <span>Back to Project Management</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/project-management/${project.id}/edit`}
            className="inline-flex h-8.5 items-center gap-1.5 rounded-xl border border-hairline bg-surface/90 px-3 text-xs font-medium text-ink shadow-xs transition-colors hover:border-hairline-strong hover:bg-surface"
          >
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit Project</span>
          </Link>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isActionBusy}
            leftIcon={<Copy className="h-3.5 w-3.5" />}
            onClick={() => void handleDuplicateProject()}
          >
            Duplicate
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isActionBusy}
            leftIcon={
              project.status === 'Archived' ? (
                <ArchiveRestore className="h-3.5 w-3.5" />
              ) : (
                <Archive className="h-3.5 w-3.5" />
              )
            }
            onClick={() => void handleToggleArchive()}
          >
            {project.status === 'Archived' ? 'Restore' : 'Archive'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-status-danger hover:bg-status-danger-soft hover:text-status-danger"
            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            onClick={() => setIsDeleteProjectOpen(true)}
          >
            Delete
          </Button>
        </div>
      </div>

      {/* Minimal Hero Overview Card (Thumbnail + Identity + Inline Tech Stack) */}
      <Card className="animate-card-enter overflow-hidden bg-surface/82">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            {/* Framed Inset Thumbnail */}
            <div className="aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl border border-hairline/80 bg-canvas-secondary/65 sm:w-48">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={project.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center"
                  style={{
                    background:
                      'linear-gradient(135deg, #E8EEF6 0%, #F5F7FA 55%, #DCE5F2 100%)',
                  }}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/80 bg-surface/85 text-accent shadow-xs">
                    <FolderKanban className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
              )}
            </div>

            {/* Project Summary */}
            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl font-bold tracking-[-0.02em] text-ink sm:text-2xl">
                    {project.name}
                  </h2>
                  <ProjectStatusBadge status={project.status} />
                  <span className="font-mono text-xs text-ink-muted">
                    /{project.slug}
                  </span>
                </div>

                {project.description ? (
                  <p className="mt-2 text-xs leading-relaxed text-ink-secondary sm:text-sm">
                    {project.description}
                  </p>
                ) : null}

                {project.tags.length > 0 ? (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {project.tags.map((tag) => (
                      <Badge key={tag} variant="accent">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11.5px] text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                  <span>
                    Created <strong className="font-medium text-ink">{formatShortDate(project.created_at)}</strong>
                  </span>
                </span>
                <span>
                  Updated <strong className="font-medium text-ink">{formatShortDate(project.updated_at)}</strong>
                </span>
                {project.start_date ? (
                  <span>
                    Start <strong className="font-medium text-ink">{project.start_date}</strong>
                  </span>
                ) : null}
                {project.end_date ? (
                  <span>
                    End <strong className="font-medium text-ink">{project.end_date}</strong>
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {/* Inline Stack Bar */}
          {techGroups.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-hairline/75 pt-3.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                <Layers className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Stack</span>
              </span>
              {techGroups.map(([groupLabel, list]) => (
                <div key={groupLabel} className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-[11px] font-medium text-ink-secondary">
                    {groupLabel}:
                  </span>
                  {list.map((tech) => (
                    <Badge key={`${groupLabel}-${tech}`} variant="accent" className="py-0.5">
                      {tech}
                    </Badge>
                  ))}
                </div>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Main 2-Column Workspace: Left = Endpoints & Servers, Right = Credential Vault */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Column: URLs & Infrastructure */}
        <div className="space-y-4 lg:col-span-5">
          {/* Application URLs & DB */}
          <Card className="animate-card-enter bg-surface/82" style={{ animationDelay: '50ms' }}>
            <CardHeader className="flex flex-row items-center gap-2 px-4 py-3">
              <Globe className="h-4 w-4 text-accent" aria-hidden="true" />
              <h3 className="text-sm font-semibold tracking-[-0.01em] text-ink">
                Application URLs & Endpoints
              </h3>
            </CardHeader>
            <CardContent className="space-y-2 px-4 py-3.5">
              {!hasEndpointInfo ? (
                <p className="text-xs text-ink-muted">No URLs configured yet.</p>
              ) : (
                <>
                  {urlRows.map((row) => (
                    <UrlDisplayRow key={row.label} label={row.label} url={row.url} />
                  ))}

                  {urls.domain_name ? (
                    <div className="flex items-center justify-between rounded-xl border border-hairline/80 bg-elevated/75 px-3 py-2 text-xs">
                      <span className="font-medium text-ink-secondary">Domain</span>
                      <span className="font-mono text-ink">{urls.domain_name}</span>
                    </div>
                  ) : null}

                  {urls.database_provider || urls.database_name || urls.database_host ? (
                    <div className="rounded-xl border border-hairline/80 bg-elevated/75 px-3 py-2 text-xs text-ink-secondary">
                      <div className="flex items-center gap-1.5 font-semibold text-ink">
                        <Database className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                        <span>
                          {urls.database_provider ?? 'Database'}
                          {urls.database_name ? ` · ${urls.database_name}` : ''}
                        </span>
                      </div>
                      {urls.database_host ? (
                        <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                          {urls.database_host}
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  {urls.has_mongodb_uri ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/20 bg-accent-soft/45 px-3 py-2 text-xs">
                      <div className="min-w-0">
                        <span className="flex items-center gap-1 font-semibold text-ink">
                          <Lock className="h-3 w-3 text-status-success" aria-hidden="true" />
                          <span>MongoDB URI</span>
                        </span>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-ink-secondary">
                          {revealedDbUri ?? urls.mongodb_uri_masked ?? '••••••••'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {revealedDbUri ? (
                          <>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              leftIcon={<Copy className="h-3 w-3" />}
                              onClick={() =>
                                void copyPlainText(
                                  'db-uri',
                                  revealedDbUri,
                                  'MongoDB URI'
                                )
                              }
                            >
                              Copy
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              leftIcon={<EyeOff className="h-3 w-3" />}
                              onClick={() => setRevealedDbUri(null)}
                            >
                              Hide
                            </Button>
                          </>
                        ) : (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            leftIcon={<Eye className="h-3 w-3" />}
                            onClick={() => setRevealPrompt({ type: 'db_uri' })}
                          >
                            Reveal URI
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </CardContent>
          </Card>

          {/* Server & Infrastructure */}
          <Card className="animate-card-enter bg-surface/82" style={{ animationDelay: '90ms' }}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 py-3">
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4 text-accent" aria-hidden="true" />
                <h3 className="text-sm font-semibold tracking-[-0.01em] text-ink">
                  Servers
                </h3>
              </div>
              <span className="text-[11px] font-medium text-ink-muted">
                {project.servers.length} total
              </span>
            </CardHeader>
            <CardContent className="space-y-2.5 px-4 py-3.5">
              {project.servers.length === 0 ? (
                <p className="text-xs text-ink-muted">No servers configured.</p>
              ) : (
                project.servers.map((srv) => {
                  const providerName =
                    srv.provider === 'Custom' && srv.custom_provider
                      ? srv.custom_provider
                      : srv.provider;
                  const safeDashUrl = isSafeHttpUrl(srv.dashboard_url)
                    ? srv.dashboard_url.trim()
                    : null;

                  return (
                    <div
                      key={srv.id}
                      className="rounded-xl border border-hairline/85 bg-elevated/75 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="truncate font-semibold text-ink">
                            {providerName}
                          </h4>
                          {srv.server_name &&
                          srv.server_name.toLowerCase() !==
                            providerName.toLowerCase() &&
                          srv.server_name !== srv.ip_address ? (
                            <p className="text-[11px] text-ink-secondary">
                              {srv.server_name}
                              {srv.region ? ` · ${srv.region}` : ''}
                            </p>
                          ) : srv.region ? (
                            <p className="text-[11px] text-ink-secondary">
                              {srv.region}
                            </p>
                          ) : null}
                        </div>
                        {safeDashUrl ? (
                          <a
                            href={safeDashUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-hairline bg-surface px-2 py-1 text-[11px] font-medium text-accent transition-colors hover:border-hairline-strong"
                          >
                            <span>Console</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        ) : null}
                      </div>

                      {srv.ip_address ||
                      srv.hostname ||
                      srv.operating_system ||
                      srv.deployment_method ? (
                        <div className="mt-2.5 flex flex-wrap gap-2 border-t border-hairline/70 pt-2">
                          {srv.ip_address ? (
                            <span className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface px-2 py-1 font-mono text-[11px] text-ink">
                              <span>{srv.ip_address}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  void copyPlainText(
                                    `ip-${srv.id}`,
                                    srv.ip_address!,
                                    'Server IP'
                                  )
                                }
                                aria-label="Copy IP address"
                                className="cursor-pointer text-ink-muted hover:text-ink"
                              >
                                {copiedKey === `ip-${srv.id}` ? (
                                  <Check className="h-3 w-3 text-status-success" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                              </button>
                            </span>
                          ) : null}
                          {srv.hostname ? (
                            <span className="rounded-lg border border-hairline bg-surface px-2 py-1 font-mono text-[11px] text-ink-secondary">
                              {srv.hostname}
                            </span>
                          ) : null}
                          {srv.operating_system ? (
                            <span className="rounded-lg border border-hairline bg-surface px-2 py-1 text-[11px] text-ink-secondary">
                              {srv.operating_system}
                            </span>
                          ) : null}
                          {srv.deployment_method ? (
                            <span className="rounded-lg border border-hairline bg-surface px-2 py-1 text-[11px] text-ink-secondary">
                              {srv.deployment_method}
                            </span>
                          ) : null}
                        </div>
                      ) : null}

                      {srv.notes ? (
                        <p className="mt-2 text-[11px] leading-relaxed text-ink-secondary">
                          {srv.notes}
                        </p>
                      ) : null}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Encrypted Credentials Vault */}
        <div className="lg:col-span-7">
          <Card
            className="animate-card-enter h-full bg-surface/82"
            style={{ animationDelay: '70ms' }}
          >
            <CardHeader className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-accent" aria-hidden="true" />
                <h3 className="text-sm font-semibold tracking-[-0.01em] text-ink">
                  Credentials Vault
                </h3>
                <Badge variant="neutral" className="tabular-nums">
                  {credentials.length}
                </Badge>
              </div>
              <Button
                type="button"
                variant="primary"
                size="sm"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => {
                  setEditingCredential(null);
                  setIsCredModalOpen(true);
                }}
              >
                Add Credential
              </Button>
            </CardHeader>
            <CardContent className="p-4">
              {credentials.length === 0 ? (
                <div className="rounded-xl border border-dashed border-hairline-strong bg-elevated/55 px-5 py-10 text-center">
                  <Lock className="mx-auto h-5 w-5 text-ink-muted" aria-hidden="true" />
                  <p className="mt-2 text-sm font-medium text-ink">
                    No credentials stored yet
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Add a login title, username, and password to store them encrypted with AES-256-GCM.
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="mt-4"
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setEditingCredential(null);
                      setIsCredModalOpen(true);
                    }}
                  >
                    Add First Credential
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3.5 xl:grid-cols-2">
                  {credentials.map((cred) => (
                    <CredentialCard
                      key={cred.id}
                      credential={cred}
                      revealedData={revealedCredentials[cred.id] ?? null}
                      onRequestReveal={(target, copyField) =>
                        setRevealPrompt({
                          type: 'credential',
                          credential: target,
                          copyField,
                        })
                      }
                      onHideSecrets={(credId) =>
                        setRevealedCredentials((prev) => {
                          const next = { ...prev };
                          delete next[credId];
                          return next;
                        })
                      }
                      onEdit={(target) => {
                        setEditingCredential(target);
                        setIsCredModalOpen(true);
                      }}
                      onDelete={(target) => setDeleteCredTarget(target)}
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Compact Bottom Switcher: Documentation (Optional) | Vault Audit Log */}
      <Card
        className="animate-card-enter bg-surface/82"
        style={{ animationDelay: '110ms' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline/80 px-4 py-2.5">
          <div className="flex items-center gap-1 rounded-xl border border-hairline bg-canvas-secondary/60 p-1">
            <button
              type="button"
              onClick={() => setBottomTab('notes')}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-all',
                bottomTab === 'notes'
                  ? 'bg-accent text-white shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              )}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Documentation ({noteSections.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setBottomTab('audit')}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-all',
                bottomTab === 'audit'
                  ? 'bg-accent text-white shadow-xs'
                  : 'text-ink-secondary hover:text-ink'
              )}
            >
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Audit Log ({auditLogs.length})</span>
            </button>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={<Edit3 className="h-3.5 w-3.5" />}
            onClick={() => {
              setDocsDraft({ ...project.technical_notes });
              setIsDocsModalOpen(true);
            }}
          >
            {noteSections.length > 0 ? 'Edit Documentation' : 'Add Documentation'}
          </Button>
        </div>

        <CardContent className="p-4">
          {bottomTab === 'notes' ? (
            noteSections.length === 0 ? (
              <p className="text-xs text-ink-muted">
                No project documentation added yet (optional). Click Add Documentation above anytime to add notes or commands.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {noteSections.map(([key, title]) => {
                  const content = project.technical_notes[key];
                  return (
                    <div
                      key={key}
                      className={
                        key === 'additional_notes'
                          ? 'rounded-xl border border-hairline bg-elevated/75 p-3 lg:col-span-2'
                          : 'rounded-xl border border-hairline bg-elevated/75 p-3'
                      }
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <h4 className="text-[11px] font-semibold tracking-wide text-ink-secondary uppercase">
                          {title}
                        </h4>
                        <button
                          type="button"
                          onClick={() =>
                            void copyPlainText(`note-${key}`, content, title)
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-medium text-ink-secondary transition-colors hover:bg-canvas-secondary hover:text-ink"
                        >
                          {copiedKey === `note-${key}` ? (
                            <Check className="h-3 w-3 text-status-success" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>Copy</span>
                        </button>
                      </div>
                      <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-hairline/80 bg-surface p-2.5 font-mono text-xs leading-relaxed text-ink">
                        {content}
                      </pre>
                    </div>
                  );
                })}
              </div>
            )
          ) : auditLogs.length === 0 ? (
            <p className="text-xs text-ink-muted">No audit events recorded yet.</p>
          ) : (
            <div className="divide-y divide-hairline/75">
              {auditLogs.slice(0, 10).map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="neutral" className="font-mono text-[11px]">
                      {entry.action}
                    </Badge>
                    <span className="text-ink-secondary">
                      by <strong className="text-ink">{entry.performed_by_email}</strong>
                    </span>
                    {entry.metadata?.title ? (
                      <span className="text-ink-muted">
                        ({entry.metadata.title})
                      </span>
                    ) : null}
                  </div>
                  <span className="text-[11px] text-ink-muted">
                    {new Date(entry.timestamp).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modals & Confirmation Dialogs */}
      <Dialog
        isOpen={Boolean(isDocsModalOpen && docsDraft)}
        onClose={() => {
          if (!isSavingDocs) {
            setIsDocsModalOpen(false);
            setDocsDraft(null);
          }
        }}
        disableClose={isSavingDocs}
        titleId="project-docs-dialog-title"
        maxWidthClass="max-w-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-hairline/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <FileText className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h3
                id="project-docs-dialog-title"
                className="text-[15.5px] font-semibold tracking-[-0.015em] text-ink"
              >
                Project Documentation (Optional)
              </h3>
              <p className="text-xs text-ink-secondary">
                Add optional README notes, commands, environment checklists, or deployment steps.
              </p>
            </div>
          </div>
        </div>

        {docsDraft ? (
          <div className="mt-4 space-y-4">
            <ProjectDocumentationEditor
              value={docsDraft}
              onChange={setDocsDraft}
              rows={7}
            />
            <div className="flex items-center justify-end gap-2.5 border-t border-hairline/80 pt-3">
              <Button
                type="button"
                variant="secondary"
                disabled={isSavingDocs}
                onClick={() => {
                  setIsDocsModalOpen(false);
                  setDocsDraft(null);
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                isLoading={isSavingDocs}
                onClick={() => void handleSaveDocumentation()}
              >
                Save Documentation
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>

      <CredentialForm
        isOpen={isCredModalOpen}
        initialCredential={editingCredential}
        onSave={handleSaveCredential}
        onCancel={() => {
          setIsCredModalOpen(false);
          setEditingCredential(null);
        }}
      />

      <CredentialRevealDialog
        isOpen={Boolean(revealPrompt)}
        targetLabel={
          revealPrompt?.type === 'db_uri'
            ? 'MongoDB connection URI'
            : revealPrompt?.credential.title ?? 'credential'
        }
        onConfirm={handleConfirmReveal}
        onCancel={() => setRevealPrompt(null)}
      />

      <ConfirmationDialog
        isOpen={Boolean(deleteCredTarget)}
        title="Delete Vault Credential"
        description={
          <span>
            Are you sure you want to permanently delete{' '}
            <strong className="text-ink">{deleteCredTarget?.title}</strong>?
          </span>
        }
        confirmLabel="Delete Credential"
        isLoading={isDeletingCred}
        onConfirm={() => void handleDeleteCredential()}
        onCancel={() => setDeleteCredTarget(null)}
      />

      <ConfirmationDialog
        isOpen={isDeleteProjectOpen}
        title="Delete Project Permanently"
        description={
          <span>
            This will permanently delete{' '}
            <strong className="text-ink">{project.name}</strong>, all{' '}
            {credentials.length} stored vault credential(s), and project audit logs.
          </span>
        }
        confirmLabel="Delete Project"
        isLoading={isDeletingProject}
        onConfirm={() => void handleDeleteProject()}
        onCancel={() => setIsDeleteProjectOpen(false)}
      />
    </div>
  );
}
