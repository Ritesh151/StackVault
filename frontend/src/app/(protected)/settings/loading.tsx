import { Skeleton } from '@/components/ui/Skeleton';

export default function SettingsLoading() {
  return (
    <div className="mx-auto max-w-3xl py-8">
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );
}
