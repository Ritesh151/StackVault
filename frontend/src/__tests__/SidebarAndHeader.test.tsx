import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AppShell } from '@/components/layout/AppShell';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { AuthProvider } from '@/lib/auth-context';
import { authService } from '@/services/auth.service';
import type { User } from '@/types/auth';

let mockPathname = '/dashboard';

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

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

const sampleUser: User = {
  id: 'user-1',
  full_name: 'Jane Admin',
  email: 'jane@example.com',
  role: 'admin',
  is_active: true,
  created_at: '2026-12-29T10:00:00Z',
  updated_at: '2026-12-29T10:00:00Z',
};

function renderShell(onRedirect = vi.fn()) {
  return {
    onRedirect,
    ...render(
      <ToastProvider>
        <AuthProvider initialUser={sampleUser} onRedirect={onRedirect}>
          <AppShell>
            <div>Page Body</div>
          </AppShell>
        </AuthProvider>
      </ToastProvider>
    ),
  };
}

describe('Sidebar navigation, Header, and Logout flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = '/dashboard';
  });

  it('renders exactly the 4 sidebar items and highlights active route', () => {
    mockPathname = '/project-management';
    renderShell();

    const nav = screen.getByRole('navigation', {
      name: /primary sidebar navigation/i,
    });
    const links = Array.from(nav.querySelectorAll('a'));
    const buttons = Array.from(nav.querySelectorAll('button'));

    expect(links.map((el) => el.textContent?.trim())).toEqual([
      'Dashboard',
      'Project Management',
      'Settings',
    ]);
    expect(links.map((el) => el.getAttribute('href'))).toEqual([
      '/dashboard',
      '/project-management',
      '/settings',
    ]);
    expect(buttons.map((el) => el.textContent?.trim())).toEqual(['Logout']);

    const activeLink = screen.getByRole('link', { name: 'Project Management' });
    expect(activeLink.getAttribute('aria-current')).toBe('page');

    // Header shows active page title and user info
    expect(
      screen.getByRole('heading', { level: 1, name: 'Project Management' })
    ).toBeTruthy();
    expect(screen.getByText('Jane Admin')).toBeTruthy();
    expect(screen.getByText('jane@example.com')).toBeTruthy();
  });

  it('supports collapsing and expanding the desktop sidebar', () => {
    renderShell();
    const collapseBtn = screen.getByRole('button', {
      name: /collapse sidebar/i,
    });
    fireEvent.click(collapseBtn);
    expect(
      screen.getByRole('button', { name: /expand sidebar/i })
    ).toBeTruthy();
  });

  it('executes backend logout from sidebar and redirects to /login', async () => {
    const logoutSpy = vi
      .spyOn(authService, 'logout')
      .mockResolvedValueOnce(undefined);
    const onRedirect = vi.fn();
    renderShell(onRedirect);

    const nav = screen.getByRole('navigation', {
      name: /primary sidebar navigation/i,
    });
    const logoutBtn = nav.querySelector('button') as HTMLButtonElement;
    fireEvent.click(logoutBtn);

    await waitFor(() => {
      expect(logoutSpy).toHaveBeenCalledTimes(1);
      expect(onRedirect).toHaveBeenCalledWith('/login');
    });
  });

  it('opens header profile dropdown and triggers logout', async () => {
    const logoutSpy = vi
      .spyOn(authService, 'logout')
      .mockResolvedValueOnce(undefined);
    const onRedirect = vi.fn();
    renderShell(onRedirect);

    fireEvent.click(screen.getByRole('button', { name: /jane admin/i }));
    const menuItem = await screen.findByRole('menuitem', { name: /logout/i });
    fireEvent.click(menuItem);

    await waitFor(() => {
      expect(logoutSpy).toHaveBeenCalledTimes(1);
      expect(onRedirect).toHaveBeenCalledWith('/login');
    });
  });
});
