import type { ReactNode } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent } from '@/components/ui/Card';
import { AuthProvider } from '@/lib/auth-context';
import { getServerSession } from '@/lib/server-auth';

export async function ProtectedShell({ children }: { children: ReactNode }) {
  const session = await getServerSession();

  if (session.status === 'unauthenticated') {
    redirect('/login');
  }

  if (session.status === 'unavailable') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-transparent px-4">
        <Card className="animate-page-enter w-full max-w-md border-hairline/90 bg-surface/80 backdrop-blur-xl">
          <CardContent className="p-7 text-center">
            <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-status-warning-soft text-status-warning">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="text-lg font-semibold text-ink">
              Backend Connection Unavailable
            </h1>
            <p className="mt-2 text-sm text-ink-secondary">{session.message}</p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/dashboard"
                className="inline-flex h-10 items-center rounded-xl bg-accent px-4 text-sm font-medium text-white shadow-xs transition-colors hover:bg-accent-hover"
              >
                Retry Connection
              </Link>
              <Link
                href="/login"
                className="inline-flex h-10 items-center rounded-xl border border-hairline bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-elevated"
              >
                Back to Login
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <AuthProvider initialUser={session.user}>
      <AppShell>{children}</AppShell>
    </AuthProvider>
  );
}
