import type { Metadata } from 'next';
import { ComingSoonState } from '@/components/shared/ComingSoonState';

export const metadata: Metadata = {
  title: 'Settings',
};

export default function SettingsPage() {
  return (
    <ComingSoonState
      heading="Settings"
      description="Application settings and configuration management will be available soon."
      badgeText="Coming Soon"
      variant="settings"
    />
  );
}
