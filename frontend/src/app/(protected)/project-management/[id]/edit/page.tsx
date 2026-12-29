import type { Metadata } from 'next';
import { Suspense } from 'react';
import { EditProjectContainer } from '@/components/projects/EditProjectContainer';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';

export const metadata: Metadata = {
  title: 'Edit Project',
};

async function EditProjectGate({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditProjectContainer projectId={id} />;
}

export default function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<LoadingSkeleton variant="form" />}>
      <EditProjectGate params={params} />
    </Suspense>
  );
}
