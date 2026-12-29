'use client';

/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Archive,
  ArchiveRestore,
  Box,
  Calendar,
  Copy,
  Database,
  Edit3,
  ExternalLink,
  Eye,
  FolderKanban,
  Globe,
  MoreVertical,
  Server,
  Terminal,
  Trash2,
} from 'lucide-react';
import { ProjectStatusBadge } from '@/components/projects/ProjectStatusBadge';
import { Dropdown } from '@/components/ui/Dropdown';
import { buildMediaUrl } from '@/lib/api-client';
import { cn, formatShortDate, getInitials, isSafeHttpUrl } from '@/lib/utils';
import type { Project } from '@/types/project';

interface ProjectCardProps {
  project: Project;
  viewMode: 'grid' | 'list';
  index?: number;
  onDuplicate: (project: Project) => void;
  onToggleArchive: (project: Project) => void;
  onDelete: (project: Project) => void;
}

function summarizeStack(items: string[]): string {
  if (!items || items.length === 0) return '—';
  if (items.length === 1) return items[0];
  return `${items[0]} +${items.length - 1}`;
}

function getPrimaryProvider(project: Project): string {
  if (!project.servers || project.servers.length === 0) return 'Unassigned';
  const first = project.servers[0];
  const label =
    first.provider === 'Custom' && first.custom_provider
      ? first.custom_provider
      : first.provider;
  return project.servers.length > 1
    ? `${label} +${project.servers.length - 1}`
    : label;
}

function pickQuickUrl(candidates: Array<string | null | undefined>): string | null {
  for (const url of candidates) {
    if (isSafeHttpUrl(url)) {
      return url.trim();
    }
  }
  return null;
}

function UrlPillButton({
  href,
  label,
}: {
  href: string | null;
  label: string;
}) {
  if (!href) {
    return (
      <span className="inline-flex h-6.5 items-center justify-between gap-1.5 rounded-full border border-hairline/75 bg-canvas-secondary/50 px-2.5 text-[10.5px] font-medium text-ink-muted">
        <span className="truncate">{label}</span>
        <span>—</span>
      </span>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      title={`Open ${label}`}
      className="group/url inline-flex h-6.5 items-center justify-between gap-1.5 rounded-full border border-hairline bg-surface px-2.5 text-[10.5px] font-medium text-ink shadow-[0_1px_2px_rgba(24,34,47,0.03)] transition-all duration-150 hover:border-accent/40 hover:bg-accent-soft/60 hover:text-accent"
    >
      <span className="truncate">{label}</span>
      <ExternalLink className="h-2.5 w-2.5 shrink-0 text-ink-muted transition-transform duration-150 group-hover/url:translate-x-0.5 group-hover/url:-translate-y-0.5 group-hover/url:text-accent" aria-hidden="true" />
    </a>
  );
}

export function ProjectCard({
  project,
  viewMode,
  index = 0,
  onDuplicate,
  onToggleArchive,
  onDelete,
}: ProjectCardProps) {
  const router = useRouter();
  const cardDelay = `${Math.min(index, 8) * 55}ms`;

  const resolvedImageUrl = buildMediaUrl(project.image_url);
  const frontendLabel = summarizeStack(project.technologies.frontend);
  const backendLabel = summarizeStack(project.technologies.backend);
  const databaseLabel = summarizeStack(project.technologies.database);
  const serverLabel = getPrimaryProvider(project);
  const isArchived = project.status === 'Archived';

  const frontendUrl = pickQuickUrl([
    project.application_urls.frontend_production_url,
    project.application_urls.live_application_url,
    project.application_urls.frontend_staging_url,
    project.application_urls.frontend_development_url,
  ]);
  const backendUrl = pickQuickUrl([
    project.application_urls.backend_production_url,
    project.application_urls.backend_api_docs_url,
    project.application_urls.backend_staging_url,
    project.application_urls.backend_development_url,
  ]);
  const databaseUrl = pickQuickUrl([
    project.application_urls.database_dashboard_url,
  ]);
  const primaryLiveUrl = frontendUrl || backendUrl;

  function handleCardClick() {
    router.push(`/project-management/${project.id}`);
  }

  const actionMenu = (
    <Dropdown
      menuLabel={`Actions for ${project.name}`}
      menuClassName="w-52"
      trigger={({ isOpen, toggle }) => (
        <button
          type="button"
          aria-label={`Project actions for ${project.name}`}
          aria-expanded={isOpen}
          aria-haspopup="menu"
          onClick={toggle}
          className={cn(
            'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
            isOpen
              ? 'border-accent/45 bg-accent-soft text-accent shadow-[0_4px_12px_-4px_rgba(30,52,75,0.22)] ring-2 ring-accent/15'
              : 'border-hairline/90 bg-surface/95 text-ink-secondary shadow-[0_2px_6px_-2px_rgba(24,34,47,0.12)] hover:border-hairline-strong hover:bg-surface hover:text-ink'
          )}
        >
          <MoreVertical className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    >
      {(close) => (
        <div className="space-y-0.5">
          <Link
            href={`/project-management/${project.id}`}
            role="menuitem"
            onClick={close}
            className="group/item flex items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] font-medium text-ink transition-colors duration-150 hover:bg-accent-soft/65 hover:text-accent"
          >
            <Eye
              className="h-3.5 w-3.5 text-ink-muted transition-colors group-hover/item:text-accent"
              aria-hidden="true"
            />
            <span>View Details</span>
          </Link>

          <Link
            href={`/project-management/${project.id}/edit`}
            role="menuitem"
            onClick={close}
            className="group/item flex items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] font-medium text-ink transition-colors duration-150 hover:bg-accent-soft/65 hover:text-accent"
          >
            <Edit3
              className="h-3.5 w-3.5 text-ink-muted transition-colors group-hover/item:text-accent"
              aria-hidden="true"
            />
            <span>Edit Project</span>
          </Link>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onDuplicate(project);
            }}
            className="group/item flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-ink transition-colors duration-150 hover:bg-accent-soft/65 hover:text-accent"
          >
            <Copy
              className="h-3.5 w-3.5 text-ink-muted transition-colors group-hover/item:text-accent"
              aria-hidden="true"
            />
            <span>Duplicate Project</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onToggleArchive(project);
            }}
            className="group/item flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-ink transition-colors duration-150 hover:bg-accent-soft/65 hover:text-accent"
          >
            {isArchived ? (
              <ArchiveRestore
                className="h-3.5 w-3.5 text-ink-muted transition-colors group-hover/item:text-accent"
                aria-hidden="true"
              />
            ) : (
              <Archive
                className="h-3.5 w-3.5 text-ink-muted transition-colors group-hover/item:text-accent"
                aria-hidden="true"
              />
            )}
            <span>{isArchived ? 'Restore Project' : 'Archive Project'}</span>
          </button>

          <div className="my-1 border-t border-hairline/80" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onDelete(project);
            }}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-status-danger transition-colors duration-150 hover:bg-status-danger-soft"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete Project</span>
          </button>
        </div>
      )}
    </Dropdown>
  );

  if (viewMode === 'list') {
    return (
      <article
        onClick={handleCardClick}
        style={{ animationDelay: cardDelay }}
        className="animate-card-enter group flex cursor-pointer flex-col gap-4 rounded-2xl border border-hairline/90 bg-surface/82 p-4 backdrop-blur-md shadow-[0_2px_10px_-6px_rgba(24,34,47,0.06),inset_0_1px_0_rgba(255,255,255,0.85)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-hairline-strong hover:bg-surface/94 hover:shadow-[0_16px_32px_-16px_rgba(30,52,75,0.2)] md:flex-row md:items-center md:justify-between"
      >
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-hairline bg-elevated">
            {resolvedImageUrl ? (
              <img
                src={resolvedImageUrl}
                alt={project.name}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-accent-soft text-sm font-semibold text-accent">
                {getInitials(project.name)}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="truncate text-[15px] font-semibold tracking-[-0.015em] text-ink transition-colors group-hover:text-accent">
                {project.name}
              </h3>
              <ProjectStatusBadge status={project.status} />
            </div>
            {project.description ? (
              <p className="mt-1 line-clamp-1 text-xs text-ink-secondary">
                {project.description}
              </p>
            ) : null}
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-secondary">
              <span>Frontend: {frontendLabel}</span>
              <span>Backend: {backendLabel}</span>
              <span>Database: {databaseLabel}</span>
              <span>Host: {serverLabel}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-hairline/75 pt-3 md:border-t-0 md:pt-0">
          <div className="text-left text-[11px] text-ink-muted md:text-right">
            <p>Created: {formatShortDate(project.created_at)}</p>
            <p>Updated: {formatShortDate(project.updated_at)}</p>
          </div>
          {actionMenu}
        </div>
      </article>
    );
  }

  return (
    <article
      onClick={handleCardClick}
      style={{ animationDelay: cardDelay }}
      className={cn(
        'animate-card-enter group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-hairline/90 bg-surface/84 backdrop-blur-md',
        'shadow-[0_2px_12px_-6px_rgba(24,34,47,0.06),inset_0_1px_0_rgba(255,255,255,0.88)]',
        'transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-hairline-strong hover:bg-surface/96 hover:shadow-[0_22px_44px_-20px_rgba(30,52,75,0.22),0_4px_12px_-4px_rgba(24,34,47,0.06)]'
      )}
    >
      {/* Inset Architectural Cover Banner */}
      <div className="relative p-2.5 pb-0">
        <div className="relative h-36 w-full overflow-hidden rounded-xl border border-hairline/80 bg-canvas-secondary/75">
          {resolvedImageUrl ? (
            <img
              src={resolvedImageUrl}
              alt={project.name}
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div
              className="relative flex h-full w-full items-center justify-center overflow-hidden"
              style={{
                background:
                  'linear-gradient(135deg, #E8EEF6 0%, #F5F7FA 52%, #DCE5F2 100%)',
              }}
            >
              {/* Subtle Architectural Contour Accent */}
              <svg
                viewBox="0 0 400 160"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-70"
              >
                <path
                  d="M0,125 C110,75 230,145 400,65 L400,160 L0,160 Z"
                  fill="rgba(255,255,255,0.65)"
                />
                <path
                  d="M0,95 C140,45 250,115 400,38"
                  fill="none"
                  stroke="rgba(30,52,75,0.1)"
                  strokeWidth="1.2"
                />
              </svg>
              <div className="relative z-10 flex h-11 w-11 items-center justify-center rounded-xl border border-white/80 bg-surface/85 text-accent shadow-xs backdrop-blur-xs transition-transform duration-200 group-hover:scale-105">
                <FolderKanban className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
          )}
        </div>

        {/* Top-left floating Status Pill */}
        <div className="absolute top-5 left-5">
          <ProjectStatusBadge status={project.status} floating />
        </div>

        {/* Top-right Quick Live Link & Menu */}
        <div className="absolute top-5 right-5 flex items-center gap-1.5">
          {primaryLiveUrl ? (
            <a
              href={primaryLiveUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              aria-label={`Open live URL for ${project.name}`}
              title="Open primary URL"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-hairline/90 bg-surface/95 text-ink-secondary shadow-[0_2px_6px_-2px_rgba(24,34,47,0.12)] backdrop-blur-md transition-colors duration-150 hover:border-hairline-strong hover:bg-surface hover:text-accent"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : null}
          {actionMenu}
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4 pt-3.5">
        {/* Title Row with Square Icon Badge */}
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl border border-accent/15 bg-accent-soft/80 text-accent transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:-rotate-3 group-hover:border-accent group-hover:bg-accent group-hover:text-white group-hover:shadow-[0_6px_14px_-6px_rgba(30,52,75,0.45)]">
            <Box className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[15.5px] font-bold tracking-[-0.015em] text-ink transition-colors duration-150 group-hover:text-accent">
              {project.name}
            </h3>
            <p className="mt-0.5 truncate font-mono text-[11px] text-ink-muted">
              /{project.slug}
            </p>
            {project.description ? (
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                {project.description}
              </p>
            ) : null}
          </div>
        </div>

        {/* 2-Column Stack + Quick URLs Panel */}
        <div className="mt-3.5 grid grid-cols-12 items-center gap-2 border-t border-hairline/75 pt-3.5">
          {/* Left: Stack */}
          <div className="col-span-7 space-y-2 text-[11px]">
            <div className="flex items-center gap-1.5 truncate">
              <Globe className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              <span className="text-ink-muted">Frontend</span>
              <span className="truncate font-semibold text-ink">
                {frontendLabel}
              </span>
            </div>
            <div className="flex items-center gap-1.5 truncate">
              <Terminal className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              <span className="text-ink-muted">Backend</span>
              <span className="truncate font-semibold text-ink">
                {backendLabel}
              </span>
            </div>
            <div className="flex items-center gap-1.5 truncate">
              <Database className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
              <span className="text-ink-muted">Database</span>
              <span className="truncate font-semibold text-ink">
                {databaseLabel}
              </span>
            </div>
          </div>

          {/* Right: Direct URL Pills */}
          <div className="col-span-5 flex flex-col gap-1.5">
            <UrlPillButton href={frontendUrl} label="Frontend URL" />
            <UrlPillButton href={backendUrl} label="Backend URL" />
            <UrlPillButton href={databaseUrl} label="Database URL" />
          </div>
        </div>

        {/* Footer */}
        <div className="mt-3.5 flex items-center justify-between border-t border-hairline/75 pt-3 text-[11px] text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3 w-3 text-ink-muted" aria-hidden="true" />
            <span>Updated {formatShortDate(project.updated_at)}</span>
          </span>
          <span className="inline-flex max-w-[125px] items-center gap-1 truncate rounded-full border border-hairline bg-elevated px-2 py-0.5 text-[10.5px] font-medium text-ink-secondary">
            <Server className="h-2.5 w-2.5 shrink-0 text-ink-muted" aria-hidden="true" />
            <span className="truncate">{serverLabel}</span>
          </span>
        </div>
      </div>
    </article>
  );
}
