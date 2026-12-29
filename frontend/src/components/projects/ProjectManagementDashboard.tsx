'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Plus,
} from 'lucide-react';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { ProjectFilters } from '@/components/projects/ProjectFilters';
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { useToast } from '@/components/ui/ToastProvider';
import { cn } from '@/lib/utils';
import { projectService } from '@/services/project.service';
import type {
  Project,
  ProjectListData,
  ProjectListQuery,
} from '@/types/project';

const DEFAULT_QUERY: ProjectListQuery = {
  search: '',
  status: '',
  frontend_tech: '',
  backend_tech: '',
  database_tech: '',
  sort: 'newest',
  page: 1,
  page_size: 9,
};

const SEARCH_INPUT_ID = 'project-hub-search';

function getPaginationRange(
  current: number,
  total: number
): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function ProjectManagementDashboard() {
  const { showToast } = useToast();

  const [query, setQuery] = useState<ProjectListQuery>(DEFAULT_QUERY);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [listing, setListing] = useState<ProjectListData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(query.search ?? '');
    }, 250);
    return () => clearTimeout(timer);
  }, [query.search]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        document.getElementById(SEARCH_INPUT_ID)?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const fetchProjects = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await projectService.list({
        search: debouncedSearch,
        status: query.status,
        frontend_tech: query.frontend_tech,
        backend_tech: query.backend_tech,
        database_tech: query.database_tech,
        sort: query.sort,
        page: query.page,
        page_size: query.page_size,
      });
      setListing(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load projects.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    debouncedSearch,
    query.status,
    query.frontend_tech,
    query.backend_tech,
    query.database_tech,
    query.sort,
    query.page,
    query.page_size,
  ]);

  useEffect(() => {
    let active = true;
    projectService
      .list({
        search: debouncedSearch,
        status: query.status,
        frontend_tech: query.frontend_tech,
        backend_tech: query.backend_tech,
        database_tech: query.database_tech,
        sort: query.sort,
        page: query.page,
        page_size: query.page_size,
      })
      .then((data) => {
        if (!active) return;
        setListing(data);
        setError(null);
        setIsLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Unable to load projects.'
        );
        setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    debouncedSearch,
    query.status,
    query.frontend_tech,
    query.backend_tech,
    query.database_tech,
    query.sort,
    query.page,
    query.page_size,
    reloadNonce,
  ]);

  function handleQueryChange(patch: Partial<ProjectListQuery>) {
    setQuery((prev) => ({
      ...prev,
      ...patch,
    }));
  }

  function handleResetFilters() {
    setQuery(DEFAULT_QUERY);
    setDebouncedSearch('');
  }

  async function handleDuplicate(project: Project) {
    try {
      const copy = await projectService.duplicate(project.id);
      showToast({
        title: 'Project duplicated',
        description: `Created "${copy.name}".`,
        variant: 'success',
      });
      setReloadNonce((n) => n + 1);
    } catch (err) {
      showToast({
        title: 'Duplication failed',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    }
  }

  async function handleToggleArchive(project: Project) {
    const willArchive = project.status !== 'Archived';
    try {
      await projectService.toggleArchive(project.id, willArchive);
      showToast({
        title: willArchive ? 'Project archived' : 'Project restored',
        description: `"${project.name}" is now ${willArchive ? 'Archived' : 'Active'}.`,
        variant: 'info',
      });
      setReloadNonce((n) => n + 1);
    } catch (err) {
      showToast({
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await projectService.delete(deleteTarget.id);
      showToast({
        title: 'Project deleted',
        description: `"${deleteTarget.name}" and its encrypted vault records were deleted.`,
        variant: 'success',
      });
      setDeleteTarget(null);
      await fetchProjects();
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setIsDeleting(false);
    }
  }

  const totalProjects = listing?.stats.total_projects ?? 0;
  const pageStart =
    listing && listing.items.length > 0
      ? (listing.page - 1) * listing.page_size + 1
      : 0;
  const pageEnd =
    listing && listing.items.length > 0
      ? pageStart + listing.items.length - 1
      : 0;

  return (
    <div className="space-y-6">
      {/* Architectural Project Hub Header */}
      <section className="animate-card-enter relative overflow-hidden rounded-2xl border border-hairline/85 bg-surface/68 px-6 py-6 backdrop-blur-md shadow-[0_4px_18px_-8px_rgba(24,34,47,0.08),inset_0_1px_0_rgba(255,255,255,0.9)]">
        {/* Continuous Hero Ambient Glows */}
        <div
          aria-hidden="true"
          className="animate-hero-aura pointer-events-none absolute -top-12 right-12 h-56 w-56 rounded-full blur-[48px]"
          style={{
            background:
              'radial-gradient(circle, rgba(92, 134, 198, 0.24), rgba(30, 52, 75, 0.08) 55%, transparent 78%)',
          }}
        />
        <div
          aria-hidden="true"
          className="animate-sidebar-sheen pointer-events-none absolute inset-y-0 right-0 w-72"
          style={{
            background:
              'linear-gradient(120deg, transparent 20%, rgba(255,255,255,0.65) 50%, transparent 80%)',
          }}
        />

        {/* Subtle Architectural Structure Backdrop Artwork */}
        <svg
          viewBox="0 0 600 180"
          preserveAspectRatio="xMaxYMid slice"
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-full w-2/3 opacity-50"
        >
          <defs>
            <linearGradient id="hubStructureGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#DDE5F0" stopOpacity="0.1" />
              <stop offset="65%" stopColor="#B8C8DE" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#94AECB" stopOpacity="0.6" />
            </linearGradient>
          </defs>
          <path
            d="M120,180 C210,130 290,155 410,95 C490,55 545,45 600,32 L600,180 Z"
            fill="url(#hubStructureGrad)"
          />
          <path
            d="M360,180 L360,52 L475,26 L475,180"
            fill="none"
            stroke="rgba(30,52,75,0.14)"
            strokeWidth="1.2"
          />
          <path
            d="M475,26 L565,58 L565,180"
            fill="none"
            stroke="rgba(30,52,75,0.1)"
            strokeWidth="1.2"
          />
          <line x1="395" y1="45" x2="395" y2="180" stroke="rgba(255,255,255,0.65)" strokeWidth="1" />
          <line x1="435" y1="36" x2="435" y2="180" stroke="rgba(255,255,255,0.65)" strokeWidth="1" />
        </svg>

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.12em] text-ink-secondary uppercase">
              <span className="relative flex h-2 w-2 items-center justify-center" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-50" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
              </span>
              <span>Project Hub</span>
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-[-0.025em] text-ink sm:text-[28px]">
              Project Management
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Manage all your projects, infrastructure, and technical configurations in one place.
            </p>
          </div>

          <Link
            href="/project-management/new"
            className="group relative inline-flex h-10.5 shrink-0 items-center justify-center gap-2 overflow-hidden rounded-xl bg-accent px-5 text-sm font-medium text-white shadow-[0_8px_22px_-6px_rgba(30,52,75,0.55),inset_0_1px_0_rgba(255,255,255,0.2)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-[0_12px_28px_-8px_rgba(30,52,75,0.62)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            <span
              aria-hidden="true"
              className="animate-cta-gleam pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-white/24 to-transparent"
            />
            <Plus className="relative z-10 h-4 w-4 transition-transform duration-300 group-hover:rotate-90" aria-hidden="true" />
            <span className="relative z-10">Add New Project</span>
          </Link>
        </div>
      </section>

      {/* Search & Filters */}
      <ProjectFilters
        query={query}
        searchInputId={SEARCH_INPUT_ID}
        availableFilters={
          listing?.available_filters ?? {
            frontend: [],
            backend: [],
            database: [],
          }
        }
        viewMode={viewMode}
        onQueryChange={handleQueryChange}
        onResetFilters={handleResetFilters}
        onViewModeChange={setViewMode}
      />

      {/* Project List / Grid / Empty / Error */}
      {isLoading ? (
        <LoadingSkeleton variant={viewMode} count={6} />
      ) : error ? (
        <Card className="bg-surface/78">
          <CardContent className="p-6">
            <EmptyState
              icon={<FolderKanban className="h-5 w-5" aria-hidden="true" />}
              title="Unable to Load Projects"
              description={error}
              action={
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => void fetchProjects()}
                >
                  Retry
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : !listing || listing.items.length === 0 ? (
        <Card className="bg-surface/78">
          <CardContent className="p-5 sm:p-6">
            <EmptyState
              icon={<FolderKanban className="h-5 w-5" aria-hidden="true" />}
              title={
                totalProjects === 0
                  ? 'No projects stored yet'
                  : 'No projects match your filters'
              }
              description={
                totalProjects === 0
                  ? 'Create your first project to organize infrastructure, tech stacks, URLs, and encrypted credentials.'
                  : 'Try clearing or adjusting your search keywords and technology filters.'
              }
              action={
                totalProjects === 0 ? (
                  <Link
                    href="/project-management/new"
                    className="group relative inline-flex h-10.5 items-center gap-2 overflow-hidden rounded-xl bg-accent px-5 text-sm font-medium text-white shadow-[0_8px_20px_-6px_rgba(30,52,75,0.5),inset_0_1px_0_rgba(255,255,255,0.2)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-accent-hover hover:shadow-[0_12px_26px_-8px_rgba(30,52,75,0.58)] active:scale-[0.98]"
                  >
                    <span
                      aria-hidden="true"
                      className="animate-cta-gleam pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-white/24 to-transparent"
                    />
                    <Plus className="relative z-10 h-4 w-4 transition-transform duration-300 group-hover:rotate-90" aria-hidden="true" />
                    <span className="relative z-10">Add New Project</span>
                  </Link>
                ) : (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleResetFilters}
                  >
                    Reset Filters
                  </Button>
                )
              }
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3'
                : 'space-y-3'
            }
          >
            {listing.items.map((project, idx) => (
              <ProjectCard
                key={project.id}
                project={project}
                viewMode={viewMode}
                index={idx}
                onDuplicate={(p) => void handleDuplicate(p)}
                onToggleArchive={(p) => void handleToggleArchive(p)}
                onDelete={(p) => setDeleteTarget(p)}
              />
            ))}
          </div>

          {/* Architectural Numbered Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-ink-secondary">
            <span>
              Showing <strong className="font-semibold text-ink">{pageStart}</strong> –{' '}
              <strong className="font-semibold text-ink">{pageEnd}</strong> of{' '}
              <strong className="font-semibold text-ink">{listing.total}</strong> projects
            </span>

            {listing.total_pages > 1 ? (
              <nav aria-label="Pagination" className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={listing.page <= 1}
                  aria-label="Previous page"
                  onClick={() =>
                    handleQueryChange({ page: Math.max(1, listing.page - 1) })
                  }
                  className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-xl border border-hairline bg-surface/90 text-ink-secondary shadow-xs transition-colors hover:border-hairline-strong hover:text-ink disabled:pointer-events-none disabled:opacity-45"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                {getPaginationRange(listing.page, listing.total_pages).map(
                  (entry, idx) => {
                    if (entry === 'ellipsis') {
                      return (
                        <span
                          key={`ellipsis-${idx}`}
                          className="inline-flex h-8.5 w-6 items-center justify-center text-xs text-ink-muted"
                        >
                          …
                        </span>
                      );
                    }
                    const pageNumber = entry;
                    const isCurrent = pageNumber === listing.page;
                    return (
                      <button
                        key={pageNumber}
                        type="button"
                        aria-current={isCurrent ? 'page' : undefined}
                        onClick={() => handleQueryChange({ page: pageNumber })}
                        className={cn(
                          'inline-flex h-8.5 min-w-8.5 cursor-pointer items-center justify-center rounded-xl px-2.5 text-xs font-semibold transition-all duration-150',
                          isCurrent
                            ? 'bg-accent text-white shadow-[0_4px_12px_-4px_rgba(30,52,75,0.45)]'
                            : 'border border-hairline bg-surface/90 text-ink-secondary hover:border-hairline-strong hover:text-ink'
                        )}
                      >
                        {pageNumber}
                      </button>
                    );
                  }
                )}

                <button
                  type="button"
                  disabled={listing.page >= listing.total_pages}
                  aria-label="Next page"
                  onClick={() =>
                    handleQueryChange({
                      page: Math.min(listing.total_pages, listing.page + 1),
                    })
                  }
                  className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-xl border border-hairline bg-surface/90 text-ink-secondary shadow-xs transition-colors hover:border-hairline-strong hover:text-ink disabled:pointer-events-none disabled:opacity-45"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </nav>
            ) : null}
          </div>
        </>
      )}

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Project Permanently"
        description={
          <span>
            Are you sure you want to permanently delete{' '}
            <strong className="text-ink">{deleteTarget?.name}</strong>? All
            associated vault credentials and audit logs will also be deleted.
          </span>
        }
        confirmLabel="Delete Project"
        isLoading={isDeleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
