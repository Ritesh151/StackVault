import { Suspense, type ReactNode } from 'react';
import { AppShellSkeleton } from '@/components/layout/AppShellSkeleton';
import { ProtectedShell } from '@/components/layout/ProtectedShell';

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <ProtectedShell>{children}</ProtectedShell>
    </Suspense>
  );
}
