import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ProjectDetails } from '@/components/projects/ProjectDetails';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';

export const metadata: Metadata = {
  title: 'Project Details',
};

async function ProjectDetailsGate({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProjectDetails projectId={id} />;
}

export default function ProjectDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<LoadingSkeleton variant="details" />}>
      <ProjectDetailsGate params={params} />
    </Suspense>
  );
}
