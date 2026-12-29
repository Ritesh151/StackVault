import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/auth/LoginForm';
import { Card, CardContent } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { AuthProvider } from '@/lib/auth-context';
import { getServerSession } from '@/lib/server-auth';

export const metadata: Metadata = {
  title: 'Sign In',
};

function LoginCardSkeleton() {
  return (
    <Card className="w-full max-w-[430px] border-hairline/90 bg-surface/78 backdrop-blur-xl">
      <CardContent className="space-y-5 p-8">
        <div className="flex flex-col items-center space-y-3">
          <Skeleton className="h-12 w-12 rounded-2xl" />
          <Skeleton className="h-6 w-52" />
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="space-y-4 pt-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      </CardContent>
    </Card>
  );
}

async function LoginSessionGate() {
  const session = await getServerSession();
  if (session.status === 'authenticated') {
    redirect('/dashboard');
  }

  return (
    <AuthProvider initialUser={null}>
      <LoginForm />
    </AuthProvider>
  );
}

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-transparent px-4 py-12">
      {/* Soft localized ambient halo behind the login card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[64px]"
        style={{
          background:
            'radial-gradient(circle, rgba(34, 100, 209, 0.12) 0%, rgba(30, 52, 75, 0.08) 42%, rgba(250, 251, 253, 0) 74%)',
        }}
      />

      <div className="animate-page-enter relative z-10 flex w-full justify-center">
        <Suspense fallback={<LoginCardSkeleton />}>
          <LoginSessionGate />
        </Suspense>
      </div>
    </main>
  );
}
