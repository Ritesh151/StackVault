import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type BadgeVariant =
  | 'neutral'
  | 'indigo'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';

const variantMap: Record<BadgeVariant, string> = {
  neutral: 'bg-canvas-secondary text-ink-secondary border-hairline',
  indigo: 'bg-accent-soft text-accent border-accent/20',
  accent: 'bg-accent-soft text-accent border-accent/20',
  success: 'bg-status-success-soft text-status-success border-status-success/20',
  warning: 'bg-status-warning-soft text-status-warning border-status-warning/25',
  danger: 'bg-status-danger-soft text-status-danger border-status-danger/20',
  info: 'bg-status-info-soft text-status-info border-status-info/20',
};

export function Badge({
  children,
  variant = 'neutral',
  className,
}: {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-[0.01em] transition-colors duration-150',
        variantMap[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
