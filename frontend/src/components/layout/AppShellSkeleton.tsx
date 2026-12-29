import { Skeleton } from '@/components/ui/Skeleton';

export function AppShellSkeleton() {
  return (
    <div className="flex min-h-screen bg-transparent">
      <aside className="hidden w-64 shrink-0 border-r border-hairline bg-elevated/88 p-4 backdrop-blur-md lg:block">
        <Skeleton className="h-9 w-40" />
        <div className="mt-8 space-y-2.5">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </aside>
      <div className="flex flex-1 flex-col">
        <div className="flex h-16 items-center justify-between border-b border-hairline bg-elevated/82 px-6 backdrop-blur-md">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-9 w-44 rounded-xl" />
        </div>
        <main className="mx-auto w-full max-w-7xl space-y-6 p-6 sm:p-8">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-28 w-full rounded-2xl" />
            <Skeleton className="h-28 w-full rounded-2xl" />
            <Skeleton className="h-28 w-full rounded-2xl" />
            <Skeleton className="h-28 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-64 w-full rounded-2xl" />
        </main>
      </div>
    </div>
  );
}
