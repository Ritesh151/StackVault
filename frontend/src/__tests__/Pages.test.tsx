import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DashboardContent } from '@/components/dashboard/DashboardContent';
import { AnimatedBackground } from '@/components/layout/AnimatedBackground';
import SettingsPage from '@/app/(protected)/settings/page';
import type { DashboardOverview } from '@/types/dashboard';

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const sampleOverview: DashboardOverview = {
  user: {
    id: 'user-1',
    full_name: 'Jane Admin',
    email: 'jane@example.com',
    role: 'admin',
    is_active: true,
    created_at: '2026-12-01T10:00:00Z',
    updated_at: '2026-12-29T10:00:00Z',
  },
  server_time: '2026-12-29T14:30:00Z',
  system_status: 'operational',
  database_connected: true,
  modules: [
    {
      key: 'dashboard',
      name: 'Dashboard',
      route: '/dashboard',
      status: 'active',
      description: 'Workspace overview',
    },
    {
      key: 'project-management',
      name: 'Project Management',
      route: '/project-management',
      status: 'active',
      description: 'Project portfolio and encrypted credential vault',
    },
    {
      key: 'settings',
      name: 'Settings',
      route: '/settings',
      status: 'coming_soon',
      description: 'Upcoming settings module',
    },
  ],
  account: {
    role: 'admin',
    account_status: 'Active',
    active_sessions: 1,
    registered_users: 1,
    member_since: '2026-12-01T10:00:00Z',
  },
  recent_activity: [],
};

describe('Module pages: Dashboard and Settings', () => {
  it('renders Dashboard with welcome message, user details, and empty activity placeholder', () => {
    render(<DashboardContent overview={sampleOverview} />);

    expect(screen.getByText('Welcome back, Jane Admin')).toBeTruthy();
    expect(screen.getByText('jane@example.com')).toBeTruthy();
    expect(screen.getByText('System Operational')).toBeTruthy();
    expect(screen.getByText('No recent activity recorded yet')).toBeTruthy();
    expect(screen.getByText('Awaiting Activation')).toBeTruthy();
  });

  it('renders Settings Coming Soon interface with exact required copy', () => {
    render(<SettingsPage />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'Settings' })
    ).toBeTruthy();
    expect(
      screen.getByText(
        'Application settings and configuration management will be available soon.'
      )
    ).toBeTruthy();
    expect(screen.getByText('Coming Soon')).toBeTruthy();
  });

  it('renders global AnimatedBackground layer behind content without blocking pointer events', () => {
    const { container } = render(<AnimatedBackground />);
    const rootLayer = container.firstElementChild;

    expect(rootLayer).not.toBeNull();
    expect(rootLayer?.getAttribute('aria-hidden')).toBe('true');
    expect(rootLayer?.className).toContain('pointer-events-none');
    expect(
      container.querySelectorAll('[class*="animate-ambient-"]').length
    ).toBeGreaterThanOrEqual(4);
  });
});
