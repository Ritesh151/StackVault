'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Lightweight GPU-accelerated page entrance wrapper triggered on route changes.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div key={pathname} className="animate-page-enter">
      {children}
    </div>
  );
}
