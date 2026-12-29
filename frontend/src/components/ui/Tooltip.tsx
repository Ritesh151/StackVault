import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface TooltipProps {
  label: string;
  children: ReactNode;
  side?: 'right' | 'top' | 'bottom';
  disabled?: boolean;
  className?: string;
}

export function Tooltip({
  label,
  children,
  side = 'top',
  disabled = false,
  className,
}: TooltipProps) {
  if (disabled) return <>{children}</>;

  const positionClasses =
    side === 'right'
      ? 'left-full top-1/2 -translate-y-1/2 ml-2.5'
      : side === 'bottom'
        ? 'top-full left-1/2 -translate-x-1/2 mt-2'
        : 'bottom-full left-1/2 -translate-x-1/2 mb-2';

  return (
    <span className={cn('group/tooltip relative inline-flex', className)}>
      {children}
      <span
        role="tooltip"
        className={cn(
          'pointer-events-none absolute z-50 whitespace-nowrap rounded-lg border border-hairline bg-ink px-2.5 py-1 text-[11px] font-medium text-white shadow-md',
          'opacity-0 scale-95 transition-all duration-150 ease-out',
          'group-hover/tooltip:opacity-100 group-hover/tooltip:scale-100 group-focus-within/tooltip:opacity-100 group-focus-within/tooltip:scale-100',
          positionClasses
        )}
      >
        {label}
      </span>
    </span>
  );
}
