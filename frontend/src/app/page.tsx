import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/server-auth';

async function RootRedirectGate(): Promise<never> {
  const session = await getServerSession();
  if (session.status === 'authenticated') {
    redirect('/dashboard');
  }
  redirect('/login');
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-transparent">
          <p className="text-sm text-ink-secondary">Redirecting...</p>
        </div>
      }
    >
      <RootRedirectGate />
    </Suspense>
  );
}
