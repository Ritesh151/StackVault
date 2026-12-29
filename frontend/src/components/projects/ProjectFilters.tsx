'use client';

import {
  ChevronDown,
  Code2,
  Database,
  Filter,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  Server,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PROJECT_STATUS_OPTIONS } from '@/config/projects';
import { cn } from '@/lib/utils';
import type {
  ProjectFilterOptions,
  ProjectListQuery,
  ProjectSort,
  ProjectStatus,
} from '@/types/project';

interface ProjectFiltersProps {
  query: ProjectListQuery;
  availableFilters: ProjectFilterOptions;
  viewMode: 'grid' | 'list';
  searchInputId?: string;
  onQueryChange: (patch: Partial<ProjectListQuery>) => void;
  onResetFilters: () => void;
  onViewModeChange: (mode: 'grid' | 'list') => void;
}

const FILTER_SELECT_CLASSES =
  'h-9.5 w-full appearance-none rounded-xl border border-hairline bg-surface/90 pr-8 pl-9 text-xs font-medium text-ink shadow-[0_1px_2px_rgba(24,34,47,0.02)] transition-all duration-150 hover:border-hairline-strong focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/12';

export function ProjectFilters({
  query,
  availableFilters,
  viewMode,
  searchInputId = 'project-hub-search',
  onQueryChange,
  onResetFilters,
  onViewModeChange,
}: ProjectFiltersProps) {
  const hasActiveFilters = Boolean(
    query.search?.trim() ||
      query.status ||
      query.frontend_tech ||
      query.backend_tech ||
      query.database_tech ||
      (query.sort && query.sort !== 'newest')
  );

  return (
    <div
      style={{ animationDelay: '60ms' }}
      className="animate-card-enter space-y-3 rounded-2xl border border-hairline/90 bg-surface/82 p-4 backdrop-blur-md shadow-[0_2px_12px_-6px_rgba(24,34,47,0.06),inset_0_1px_0_rgba(255,255,255,0.85)] transition-shadow duration-200 hover:shadow-[0_8px_24px_-12px_rgba(30,52,75,0.12),inset_0_1px_0_rgba(255,255,255,0.9)]"
    >
      {/* Row 1: Search, Sort, View Layout Toggle */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            id={searchInputId}
            type="search"
            value={query.search ?? ''}
            onChange={(e) => onQueryChange({ search: e.target.value, page: 1 })}
            placeholder="Search projects by name, tags, or technology..."
            aria-label="Search projects"
            className="h-10 w-full rounded-xl border border-hairline bg-elevated/70 pr-4 pl-10 text-sm text-ink placeholder:text-ink-muted transition-all duration-150 hover:border-hairline-strong focus:border-accent focus:bg-surface focus:outline-none focus:ring-3 focus:ring-accent/12"
          />
        </div>

        <div className="flex items-center justify-between gap-2.5 lg:justify-end">
          <div className="flex items-center gap-2">
            <label
              htmlFor="project-sort"
              className="whitespace-nowrap text-xs font-medium text-ink-secondary"
            >
              Sort by
            </label>
            <div className="relative">
              <select
                id="project-sort"
                value={query.sort ?? 'newest'}
                onChange={(e) =>
                  onQueryChange({
                    sort: e.target.value as ProjectSort,
                    page: 1,
                  })
                }
                className="h-10 appearance-none rounded-xl border border-hairline bg-surface pr-8 pl-3.5 text-xs font-medium text-ink shadow-[0_1px_2px_rgba(24,34,47,0.03)] transition-all duration-150 hover:border-hairline-strong focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/12"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="alphabetical">Alphabetical (A–Z)</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
            </div>
          </div>

          <div
            className="inline-flex rounded-xl border border-hairline bg-canvas-secondary/85 p-1"
            role="group"
            aria-label="View layout toggle"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-pressed={viewMode === 'grid'}
              aria-label="Grid view"
              className={cn(
                'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-all duration-150',
                viewMode === 'grid'
                  ? 'bg-accent text-white shadow-[0_2px_6px_-2px_rgba(30,52,75,0.4)]'
                  : 'text-ink-secondary hover:text-ink'
              )}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              aria-pressed={viewMode === 'list'}
              aria-label="List view"
              className={cn(
                'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-all duration-150',
                viewMode === 'list'
                  ? 'bg-accent text-white shadow-[0_2px_6px_-2px_rgba(30,52,75,0.4)]'
                  : 'text-ink-secondary hover:text-ink'
              )}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Technology & Status Icon Filter Pills */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <div className="group/field relative">
          <Filter
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted transition-colors duration-150 group-hover/field:text-accent"
            aria-hidden="true"
          />
          <select
            aria-label="Filter by status"
            value={query.status ?? ''}
            onChange={(e) =>
              onQueryChange({
                status: e.target.value as ProjectStatus | '',
                page: 1,
              })
            }
            className={FILTER_SELECT_CLASSES}
          >
            <option value="">All Statuses</option>
            {PROJECT_STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
        </div>

        <div className="group/field relative">
          <Code2
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted transition-colors duration-150 group-hover/field:text-accent"
            aria-hidden="true"
          />
          <select
            aria-label="Filter by frontend technology"
            value={query.frontend_tech ?? ''}
            onChange={(e) =>
              onQueryChange({ frontend_tech: e.target.value, page: 1 })
            }
            className={FILTER_SELECT_CLASSES}
          >
            <option value="">All Frontend Tech</option>
            {availableFilters.frontend.map((tech) => (
              <option key={tech} value={tech}>
                {tech}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
        </div>

        <div className="group/field relative">
          <Server
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted transition-colors duration-150 group-hover/field:text-accent"
            aria-hidden="true"
          />
          <select
            aria-label="Filter by backend technology"
            value={query.backend_tech ?? ''}
            onChange={(e) =>
              onQueryChange({ backend_tech: e.target.value, page: 1 })
            }
            className={FILTER_SELECT_CLASSES}
          >
            <option value="">All Backend Tech</option>
            {availableFilters.backend.map((tech) => (
              <option key={tech} value={tech}>
                {tech}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
        </div>

        <div className="group/field relative">
          <Database
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted transition-colors duration-150 group-hover/field:text-accent"
            aria-hidden="true"
          />
          <select
            aria-label="Filter by database technology"
            value={query.database_tech ?? ''}
            onChange={(e) =>
              onQueryChange({ database_tech: e.target.value, page: 1 })
            }
            className={FILTER_SELECT_CLASSES}
          >
            <option value="">All Databases</option>
            {availableFilters.database.map((tech) => (
              <option key={tech} value={tech}>
                {tech}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
        </div>

        <div className="flex items-center justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!hasActiveFilters}
            onClick={onResetFilters}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            className="w-full sm:w-auto"
          >
            Reset Filters
          </Button>
        </div>
      </div>
    </div>
  );
}
