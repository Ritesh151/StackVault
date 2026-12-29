import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  elevated?: boolean;
  interactive?: boolean;
}

export function Card({
  children,
  className,
  elevated = false,
  interactive = false,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-hairline/90 backdrop-blur-md',
        elevated ? 'bg-elevated/80' : 'bg-surface/78',
        'shadow-[0_1px_2px_rgba(32,33,36,0.03),0_10px_28px_-16px_rgba(32,33,36,0.08),inset_0_1px_0_rgba(255,255,255,0.8)]',
        interactive &&
          'transition-all duration-200 ease-out hover:-translate-y-[1.5px] hover:border-hairline-strong hover:bg-surface/88 hover:shadow-[0_14px_30px_-14px_rgba(82,103,217,0.14),0_2px_8px_-2px_rgba(32,33,36,0.05),inset_0_1px_0_rgba(255,255,255,0.9)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('border-b border-hairline/80 px-6 py-4', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardContent({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('px-6 py-5', className)} {...props}>
      {children}
    </div>
  );
}
