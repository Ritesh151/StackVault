import { Badge } from '@/components/ui/Badge';
import type { ProjectStatus } from '@/types/project';

const STATUS_BADGE_MAP: Record<
  ProjectStatus,
  {
    variant: 'neutral' | 'accent' | 'success' | 'warning' | 'info';
    dot: string;
  }
> = {
  Planning: { variant: 'neutral', dot: 'bg-ink-muted' },
  'In Development': { variant: 'warning', dot: 'bg-status-warning' },
  Active: { variant: 'success', dot: 'bg-status-success' },
  'On Hold': { variant: 'warning', dot: 'bg-status-warning' },
  Completed: { variant: 'info', dot: 'bg-status-info' },
  Archived: { variant: 'neutral', dot: 'bg-ink-muted' },
};

export function ProjectStatusBadge({
  status,
  floating = false,
}: {
  status: ProjectStatus;
  floating?: boolean;
}) {
  const cfg = STATUS_BADGE_MAP[status] ?? STATUS_BADGE_MAP.Planning;
  const isLive = status === 'Active';
  return (
    <Badge
      variant={cfg.variant}
      className={
        floating
          ? 'border-hairline/90 bg-surface/95 shadow-[0_2px_8px_-2px_rgba(24,34,47,0.14)] backdrop-blur-sm'
          : 'backdrop-blur-xs'
      }
    >
      <span className="relative flex h-2 w-2 items-center justify-center" aria-hidden="true">
        {isLive ? (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-65 ${cfg.dot}`}
          />
        ) : null}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      </span>
      <span>{status}</span>
    </Badge>
  );
}
