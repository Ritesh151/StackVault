'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, FolderKanban } from 'lucide-react';
import { ProjectForm } from '@/components/projects/ProjectForm';
import { EmptyState } from '@/components/shared/EmptyState';
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton';
import { Card, CardContent } from '@/components/ui/Card';
import { projectService } from '@/services/project.service';
import type { Project } from '@/types/project';

export function EditProjectContainer({ projectId }: { projectId: string }) {
  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    projectService
      .getById(projectId)
      .then((data) => {
        if (active) {
          setProject(data);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load project for editing.'
          );
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  if (isLoading) {
    return <LoadingSkeleton variant="form" />;
  }

  if (error || !project) {
    return (
      <Card className="bg-surface/78">
        <CardContent className="py-12">
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" aria-hidden="true" />}
            title="Unable to Load Project"
            description={error ?? 'Project could not be found.'}
            action={
              <Link
                href="/project-management"
                className="inline-flex h-9.5 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-white shadow-xs transition-colors hover:bg-accent-hover"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Projects</span>
              </Link>
            }
          />
        </CardContent>
      </Card>
    );
  }

  return <ProjectForm mode="edit" initialProject={project} />;
}
