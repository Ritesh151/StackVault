import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'destructive';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingText?: string;
  leftIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'relative overflow-hidden bg-accent text-white border border-accent shadow-[0_6px_18px_-6px_rgba(30,52,75,0.45),inset_0_1px_0_rgba(255,255,255,0.18)] hover:-translate-y-[0.5px] hover:bg-accent-hover hover:border-accent-hover hover:shadow-[0_10px_24px_-6px_rgba(30,52,75,0.55),inset_0_1px_0_rgba(255,255,255,0.22)]',
  secondary:
    'bg-surface/90 text-ink border border-hairline shadow-[0_1px_2px_rgba(24,34,47,0.04)] hover:-translate-y-[0.5px] hover:bg-surface hover:border-hairline-strong hover:shadow-[0_6px_14px_-6px_rgba(24,34,47,0.1)]',
  outline:
    'bg-transparent text-ink border border-hairline-strong hover:bg-canvas-secondary/70 hover:border-hairline-strong',
  ghost:
    'bg-transparent text-ink-secondary border border-transparent hover:bg-canvas-secondary/80 hover:text-ink',
  danger:
    'bg-status-danger text-white border border-status-danger shadow-[0_4px_12px_-4px_rgba(209,67,67,0.35)] hover:brightness-95',
  destructive:
    'bg-status-danger text-white border border-status-danger shadow-[0_4px_12px_-4px_rgba(209,67,67,0.35)] hover:brightness-95',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8.5 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
  icon: 'h-9 w-9 p-0 rounded-xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  loadingText,
  leftIcon,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={cn(
        'inline-flex items-center justify-center font-medium tracking-[-0.005em]',
        'transition-all duration-150 ease-out active:scale-[0.985]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/35 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
        'disabled:pointer-events-none disabled:opacity-55 cursor-pointer select-none',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {variant === 'primary' && !isDisabled ? (
        <span
          aria-hidden="true"
          className="animate-cta-gleam pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-white/22 to-transparent"
        />
      ) : null}
      {isLoading ? (
        <>
          <Loader2 className="relative z-10 h-4 w-4 animate-spin" aria-hidden="true" />
          <span className="relative z-10">{loadingText ?? children}</span>
        </>
      ) : (
        <>
          {leftIcon ? <span className="relative z-10 shrink-0">{leftIcon}</span> : null}
          {children ? <span className="relative z-10">{children}</span> : null}
        </>
      )}
    </button>
  );
}
