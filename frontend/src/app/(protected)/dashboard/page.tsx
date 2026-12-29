import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { DashboardContent } from '@/components/dashboard/DashboardContent';
import { Card, CardContent } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { getServerDashboardOverview } from '@/lib/server-auth';

export const metadata: Metadata = {
  title: 'Dashboard',
};

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-24 w-full rounded-2xl" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Skeleton className="h-72 w-full rounded-2xl lg:col-span-7" />
        <Skeleton className="h-72 w-full rounded-2xl lg:col-span-5" />
      </div>
    </div>
  );
}

async function DashboardOverviewLoader() {
  const result = await getServerDashboardOverview();

  if (result.status === 'unauthenticated') {
    redirect('/login');
  }

  if (result.status === 'error') {
    return (
      <Card className="border-status-danger/30 bg-surface/80">
        <CardContent className="flex flex-col items-center py-10 text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-status-danger-soft text-status-danger">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-ink">
            Unable to Load Dashboard Overview
          </h2>
          <p className="mt-1 max-w-md text-sm text-ink-secondary">
            {result.message}
          </p>
          <Link
            href="/dashboard"
            className="mt-5 inline-flex h-9 items-center rounded-lg bg-accent px-4 text-sm font-medium text-white shadow-[0_1px_2px_rgba(32,33,36,0.06)] transition-all duration-200 hover:bg-accent-hover"
          >
            Try Again
          </Link>
        </CardContent>
      </Card>
    );
  }

  return <DashboardContent overview={result.overview} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardOverviewLoader />
    </Suspense>
  );
}
