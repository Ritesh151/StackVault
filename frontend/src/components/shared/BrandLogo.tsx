import { cn } from '@/lib/utils';

/**
 * Geometric 3D isometric cube mark matching the StackVault architectural workspace brand.
 */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={cn('h-8.5 w-8.5 shrink-0', className)}
    >
      <path
        d="M18 3L31 10.5V25.5L18 33L5 25.5V10.5L18 3Z"
        fill="#1E344B"
      />
      <path
        d="M18 3L31 10.5L18 18L5 10.5L18 3Z"
        fill="#35526E"
      />
      <path
        d="M18 18L31 10.5V25.5L18 33V18Z"
        fill="#274059"
      />
      <path
        d="M18 9.2L24.8 13.1V22.9L18 26.8L11.2 22.9V13.1L18 9.2Z"
        stroke="#FFFFFF"
        strokeOpacity="0.28"
        strokeWidth="1.2"
      />
    </svg>
  );
}
