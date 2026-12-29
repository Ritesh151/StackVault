import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'animate-card-enter group relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-hairline-strong/90 bg-elevated/55 px-6 py-12 text-center backdrop-blur-sm',
        className
      )}
    >
      {/* Subtle Internal Ambient Halo */}
      <div
        aria-hidden="true"
        className="animate-hero-aura pointer-events-none absolute -top-16 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full blur-[46px]"
        style={{
          background:
            'radial-gradient(circle, rgba(92, 134, 198, 0.2), rgba(30, 52, 75, 0.06) 55%, transparent 78%)',
        }}
      />

      {/* Animated Concentric Icon Stage */}
      <div className="relative z-10 mb-4 flex items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute h-20 w-20 rounded-full border border-accent/10 transition-transform duration-500 group-hover:scale-110"
        />
        <span
          aria-hidden="true"
          className="animate-orbit-slow absolute h-16 w-16 rounded-full border border-dashed border-accent/20"
        >
          <span className="absolute -top-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-accent/45" />
        </span>
        <div className="relative flex h-12.5 w-12.5 items-center justify-center rounded-2xl border border-hairline bg-surface text-accent shadow-[0_6px_16px_-6px_rgba(30,52,75,0.14),inset_0_1px_0_rgba(255,255,255,0.9)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-hover:scale-105">
          {icon}
        </div>
      </div>

      <h3 className="relative z-10 text-base font-semibold tracking-[-0.015em] text-ink">
        {title}
      </h3>
      <p className="relative z-10 mt-1.5 max-w-md text-xs leading-relaxed text-ink-secondary sm:text-sm">
        {description}
      </p>
      {action ? <div className="relative z-10 mt-5">{action}</div> : null}
    </div>
  );
}
