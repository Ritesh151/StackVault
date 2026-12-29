export type NavItemKey = 'dashboard' | 'project-management' | 'settings';

export interface SidebarRouteItem {
  key: NavItemKey;
  label: string;
  href: string;
  description: string;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

/**
 * Exact primary navigation routes displayed in the sidebar.
 * Logout is rendered as the 4th item directly below these links.
 */
export const SIDEBAR_ROUTE_ITEMS: readonly SidebarRouteItem[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    href: '/dashboard',
    description: 'System overview and account summary',
  },
  {
    key: 'project-management',
    label: 'Project Management',
    href: '/project-management',
    description: 'Projects, infrastructure, and vault',
  },
  {
    key: 'settings',
    label: 'Settings',
    href: '/settings',
    description: 'Application and workspace configuration',
  },
] as const;

export function getPageTitleFromPathname(pathname: string): string {
  if (pathname === '/project-management/new') {
    return 'New Project';
  }
  if (pathname.startsWith('/project-management/') && pathname.endsWith('/edit')) {
    return 'Edit Project';
  }
  if (pathname.startsWith('/project-management/')) {
    return 'Project Vault';
  }
  const matched = SIDEBAR_ROUTE_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );
  return matched ? matched.label : 'Workspace';
}

export function getBreadcrumbsFromPathname(pathname: string): BreadcrumbItem[] {
  if (pathname === '/dashboard') {
    return [{ label: 'Workspace', href: '/dashboard' }, { label: 'Dashboard' }];
  }
  if (pathname === '/settings') {
    return [{ label: 'Workspace', href: '/dashboard' }, { label: 'Settings' }];
  }
  if (pathname === '/project-management') {
    return [
      { label: 'Workspace', href: '/dashboard' },
      { label: 'Project Management' },
    ];
  }
  if (pathname === '/project-management/new') {
    return [
      { label: 'Project Management', href: '/project-management' },
      { label: 'New Project' },
    ];
  }
  if (pathname.startsWith('/project-management/') && pathname.endsWith('/edit')) {
    const projectId = pathname.split('/')[2];
    return [
      { label: 'Project Management', href: '/project-management' },
      { label: 'Details', href: `/project-management/${projectId}` },
      { label: 'Edit' },
    ];
  }
  if (pathname.startsWith('/project-management/')) {
    return [
      { label: 'Project Management', href: '/project-management' },
      { label: 'Project Vault' },
    ];
  }
  return [{ label: 'Workspace' }];
}
