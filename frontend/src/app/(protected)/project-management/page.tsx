import type { Metadata } from 'next';
import { ProjectManagementDashboard } from '@/components/projects/ProjectManagementDashboard';

export const metadata: Metadata = {
  title: 'Project Management',
};

export default function ProjectManagementPage() {
  return <ProjectManagementDashboard />;
}
