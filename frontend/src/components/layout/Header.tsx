'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Home,
  Loader2,
  LogOut,
  Menu,
  Search,
  User as UserIcon,
} from 'lucide-react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Badge } from '@/components/ui/Badge';
import { Dropdown } from '@/components/ui/Dropdown';
import {
  getBreadcrumbsFromPathname,
  getPageTitleFromPathname,
} from '@/config/navigation';
import { useAuth } from '@/hooks/useAuth';
import { cn, getInitials } from '@/lib/utils';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

export function Header({ onOpenMobileMenu }: HeaderProps) {
  const pathname = usePathname();
  const { user, logout, isLoggingOut } = useAuth();

  const pageTitle = getPageTitleFromPathname(pathname);
  const breadcrumbs = getBreadcrumbsFromPathname(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-hairline/90 bg-elevated/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-hairline bg-surface text-ink-secondary shadow-[0_1px_2px_rgba(24,34,47,0.04)] transition-colors hover:border-hairline-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 lg:hidden"
        >
          <Menu className="h-4.5 w-4.5" aria-hidden="true" />
        </button>

        <div className="flex min-w-0 items-center gap-2.5">
          <div className="lg:hidden">
            <BrandLogo className="h-7.5 w-7.5" />
          </div>

          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-1.5 text-[13px]"
          >
            <Link
              href="/dashboard"
              aria-label="Home"
              className="hidden text-ink-muted transition-colors hover:text-ink sm:inline-flex"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            {breadcrumbs.map((crumb, index) => (
              <span
                key={`${crumb.label}-${index}`}
                className={cn(
                  'flex min-w-0 items-center gap-1.5',
                  index < breadcrumbs.length - 1 ? 'hidden sm:flex' : 'flex'
                )}
              >
                <ChevronRight
                  className={cn(
                    'h-3.5 w-3.5 shrink-0 text-ink-muted/70',
                    index === 0 && 'hidden sm:block'
                  )}
                  aria-hidden="true"
                />
                {crumb.href ? (
                  <Link
                    href={crumb.href}
                    className="truncate font-medium text-ink-secondary transition-colors hover:text-ink"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <h1 className="truncate font-semibold tracking-[-0.015em] text-ink">
                    {pageTitle}
                  </h1>
                )}
              </span>
            ))}
          </nav>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Search Trigger Bar */}
        <Link
          href="/project-management"
          className="group hidden h-9.5 w-56 items-center justify-between gap-2 rounded-full border border-hairline bg-surface/90 px-3.5 text-xs text-ink-muted shadow-[0_1px_2px_rgba(24,34,47,0.03)] transition-all duration-200 hover:-translate-y-[0.5px] hover:border-hairline-strong hover:bg-surface hover:text-ink hover:shadow-[0_6px_16px_-8px_rgba(30,52,75,0.18)] active:scale-[0.985] md:inline-flex lg:w-64"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform duration-200 group-hover:scale-110 group-hover:text-accent" aria-hidden="true" />
            <span className="truncate">Search projects, tech, tags...</span>
          </span>
          <kbd className="shrink-0 rounded-md border border-hairline bg-canvas-secondary/80 px-1.5 py-0.5 font-sans text-[10px] font-medium text-ink-secondary transition-colors group-hover:border-accent/25 group-hover:bg-accent-soft group-hover:text-accent">
            Ctrl K
          </kbd>
        </Link>

        {/* System Status Notification Bell */}
        <Dropdown
          resetKey={pathname}
          menuLabel="System notifications"
          menuClassName="w-72 p-3"
          trigger={({ isOpen, toggle }) => (
            <button
              type="button"
              onClick={toggle}
              aria-expanded={isOpen}
              aria-haspopup="menu"
              aria-label="System notifications"
              className={cn(
                'group relative inline-flex h-9.5 w-9.5 cursor-pointer items-center justify-center rounded-full border border-hairline bg-surface/90 text-ink-secondary shadow-[0_1px_2px_rgba(24,34,47,0.03)] transition-all duration-200',
                'hover:-translate-y-[0.5px] hover:border-hairline-strong hover:bg-surface hover:text-ink hover:shadow-[0_6px_16px_-8px_rgba(30,52,75,0.18)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
              )}
            >
              <Bell className="h-4 w-4 transition-transform duration-200 group-hover:rotate-12" aria-hidden="true" />
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 flex h-2 w-2 items-center justify-center"
              >
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#F59E0B] opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
              </span>
            </button>
          )}
        >
          {() => (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-hairline/80 pb-2">
                <span className="text-xs font-semibold text-ink">
                  Workspace Status
                </span>
                <Badge variant="success">Healthy</Badge>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl bg-canvas-secondary/60 p-2.5 text-xs">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-status-success"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium text-ink">
                    Session & Vault Protected
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
                    HttpOnly JWT session and AES-256-GCM credential encryption are active.
                  </p>
                </div>
              </div>
            </div>
          )}
        </Dropdown>

        {/* User Profile Dropdown */}
        <Dropdown
          resetKey={pathname}
          menuLabel="User profile menu"
          menuClassName="w-64"
          trigger={({ isOpen, toggle }) => (
            <button
              type="button"
              onClick={toggle}
              aria-expanded={isOpen}
              aria-haspopup="menu"
              className={cn(
                'group flex cursor-pointer items-center gap-2.5 rounded-full border border-hairline bg-surface/95 py-1 pr-3 pl-1 text-left shadow-[0_1px_2px_rgba(24,34,47,0.03)] transition-all duration-200',
                'hover:-translate-y-[0.5px] hover:border-hairline-strong hover:bg-surface hover:shadow-[0_6px_16px_-8px_rgba(30,52,75,0.18)] active:scale-[0.985]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
              )}
            >
              <div className="relative flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-white transition-transform duration-200 group-hover:scale-105">
                {user ? getInitials(user.full_name) : 'U'}
                <span
                  aria-hidden="true"
                  className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-status-success"
                />
              </div>
              <div className="hidden min-w-0 sm:block">
                <p className="max-w-[155px] truncate text-xs font-semibold text-ink">
                  {user?.full_name ?? 'Authenticated User'}
                </p>
                <p className="max-w-[155px] truncate text-[10.5px] text-ink-secondary">
                  {user?.email ?? ''}
                </p>
              </div>
              <ChevronDown
                className={cn(
                  'h-3.5 w-3.5 text-ink-muted transition-transform duration-150',
                  isOpen && 'rotate-180'
                )}
                aria-hidden="true"
              />
            </button>
          )}
        >
          {(close) => (
            <>
              <div className="border-b border-hairline/80 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-ink">
                    {user?.full_name}
                  </p>
                  {user ? (
                    <Badge variant="accent" className="capitalize">
                      {user.role}
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-0.5 truncate text-xs text-ink-secondary">
                  {user?.email}
                </p>
              </div>

              <div className="py-1">
                <div className="flex items-center gap-2 px-3 py-2 text-xs text-ink-secondary">
                  <UserIcon className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                  <span>StackVault Workspace</span>
                </div>
              </div>

              <div className="border-t border-hairline/80 pt-1">
                <button
                  type="button"
                  role="menuitem"
                  disabled={isLoggingOut}
                  onClick={() => {
                    close();
                    void logout();
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-status-danger transition-colors hover:bg-status-danger-soft disabled:pointer-events-none disabled:opacity-60"
                >
                  {isLoggingOut ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{isLoggingOut ? 'Signing out...' : 'Logout'}</span>
                </button>
              </div>
            </>
          )}
        </Dropdown>
      </div>
    </header>
  );
}
