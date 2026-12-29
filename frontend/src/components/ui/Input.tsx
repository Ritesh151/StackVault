import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  leadingIcon?: ReactNode;
  trailingElement?: ReactNode;
}

export function Input({
  label,
  error,
  hint,
  leadingIcon,
  trailingElement,
  id,
  className,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  return (
    <div className="w-full space-y-1.5">
      <label
        htmlFor={inputId}
        className="block text-[13px] font-medium tracking-[-0.005em] text-ink"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        {leadingIcon ? (
          <span
            className="pointer-events-none absolute left-3.5 text-ink-muted transition-colors"
            aria-hidden="true"
          >
            {leadingIcon}
          </span>
        ) : null}
        <input
          id={inputId}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={cn(
            'h-10.5 w-full rounded-xl border bg-surface text-sm text-ink placeholder:text-ink-muted',
            'shadow-[0_1px_2px_rgba(32,33,36,0.02)] transition-all duration-150',
            'focus:outline-none focus:ring-3',
            'disabled:cursor-not-allowed disabled:bg-canvas-secondary/60 disabled:opacity-75',
            leadingIcon ? 'pl-10' : 'pl-3.5',
            trailingElement ? 'pr-11' : 'pr-3.5',
            error
              ? 'border-status-danger/60 focus:border-status-danger focus:ring-status-danger/15'
              : 'border-hairline hover:border-hairline-strong focus:border-accent focus:ring-accent/15',
            className
          )}
          {...props}
        />
        {trailingElement ? (
          <div className="absolute right-2.5 flex items-center">
            {trailingElement}
          </div>
        ) : null}
      </div>
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-status-danger"
        >
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-ink-secondary">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
