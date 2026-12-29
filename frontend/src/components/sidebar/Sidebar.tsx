'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  LayoutDashboard,
  Loader2,
  LogOut,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Tooltip } from '@/components/ui/Tooltip';
import { SIDEBAR_ROUTE_ITEMS, type NavItemKey } from '@/config/navigation';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

const NAV_ICONS: Record<NavItemKey, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  'project-management': FolderKanban,
  settings: Settings,
};

interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const { logout, isLoggingOut } = useAuth();

  useEffect(() => {
    if (!isMobileOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const renderNavigation = (collapsedView: boolean, isMobile = false) => (
    <div className="relative flex h-full flex-col justify-between overflow-hidden">
      {/* Continuous Animated Sidebar Atmospheric Layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      >
        <div
          className="animate-sidebar-aura absolute -top-10 -left-12 h-64 w-64 rounded-full blur-[44px]"
          style={{
            background:
              'radial-gradient(circle at 45% 45%, rgba(84, 128, 198, 0.24), rgba(30, 52, 75, 0.08) 55%, rgba(250, 251, 253, 0) 78%)',
          }}
        />
        <div
          className="animate-sidebar-aura absolute -right-12 bottom-16 h-64 w-64 rounded-full blur-[48px]"
          style={{
            animationDelay: '-4.5s',
            background:
              'radial-gradient(circle at 50% 50%, rgba(114, 146, 208, 0.22), rgba(206, 220, 240, 0.22) 50%, rgba(250, 251, 253, 0) 78%)',
          }}
        />
        <div
          className="animate-sidebar-sheen absolute inset-x-0 top-0 h-44"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.68) 48%, rgba(92,134,198,0.08) 65%, rgba(255,255,255,0) 100%)',
          }}
        />
      </div>

      <div className="relative z-10">
        {/* Brand Header */}
        <div
          className={cn(
            'flex h-16 items-center border-b border-hairline/90 px-4',
            collapsedView ? 'justify-between px-2.5' : 'justify-between'
          )}
        >
          <Link
            href="/dashboard"
            onClick={isMobile ? onCloseMobile : undefined}
            className={cn(
              'group flex items-center gap-2.5 rounded-xl py-1 pr-1 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
              collapsedView && 'pr-0'
            )}
            title={collapsedView ? 'StackVault Workspace' : undefined}
          >
            <div className="relative flex items-center justify-center">
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-xl bg-accent/15 opacity-0 blur-md transition-opacity duration-300 group-hover:opacity-100"
              />
              <BrandLogo className="relative h-8.5 w-8.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:-rotate-3" />
            </div>
            {!collapsedView ? (
              <div className="min-w-0">
                <span className="block truncate text-[15px] font-bold tracking-[-0.02em] text-ink transition-colors duration-200 group-hover:text-accent">
                  StackVault
                </span>
                <span className="block truncate text-[9.5px] font-semibold tracking-[0.12em] text-ink-muted uppercase">
                  Workspace
                </span>
              </div>
            ) : null}
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="rounded-xl p-1.5 text-ink-secondary transition-all duration-150 hover:bg-canvas-secondary hover:text-ink active:scale-95"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <Tooltip
              label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              side="right"
            >
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="group inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-hairline bg-surface/90 text-ink-secondary shadow-[0_1px_2px_rgba(24,34,47,0.04)] transition-all duration-200 hover:border-hairline-strong hover:bg-surface hover:text-ink active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
              >
                {collapsedView ? (
                  <ChevronRight
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <ChevronLeft
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
                    aria-hidden="true"
                  />
                )}
              </button>
            </Tooltip>
          )}
        </div>

        {/* Navigation Links (Exact 4 items: Dashboard, Project Management, Settings, Logout) */}
        <div className="px-3 pt-5">
          {!collapsedView ? (
            <p className="mb-2.5 px-3 text-[10.5px] font-semibold tracking-[0.09em] text-ink-muted uppercase">
              Main
            </p>
          ) : null}

          <nav
            aria-label="Primary Sidebar Navigation"
            className="space-y-1.5"
          >
            {SIDEBAR_ROUTE_ITEMS.map((item, idx) => {
              const Icon = NAV_ICONS[item.key];
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);

              const linkNode = (
                <Link
                  href={item.href}
                  onClick={isMobile ? onCloseMobile : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  style={{ animationDelay: `${idx * 45}ms` }}
                  className={cn(
                    'animate-sidebar-item group relative flex items-center justify-between overflow-hidden rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium tracking-[-0.005em] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
                    'active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
                    collapsedView && 'justify-center px-2.5',
                    isActive
                      ? 'bg-accent text-white shadow-[0_8px_20px_-6px_rgba(30,52,75,0.55),inset_0_1px_0_rgba(255,255,255,0.16)]'
                      : 'text-ink-secondary hover:translate-x-0.5 hover:bg-surface/85 hover:text-ink hover:shadow-[0_4px_12px_-6px_rgba(24,34,47,0.08)]'
                  )}
                >
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="animate-pill-gleam pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-white/22 to-transparent"
                    />
                  ) : null}

                  <span
                    className={cn(
                      'relative z-10 flex min-w-0 items-center gap-3',
                      collapsedView && 'gap-0'
                    )}
                  >
                    <Icon
                      className={cn(
                        'h-[17px] w-[17px] shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
                        isActive
                          ? 'scale-105 text-white'
                          : 'text-ink-muted group-hover:scale-110 group-hover:text-accent'
                      )}
                      aria-hidden="true"
                    />
                    {!collapsedView ? (
                      <span className="truncate">{item.label}</span>
                    ) : null}
                  </span>

                  {!collapsedView ? (
                    isActive ? (
                      <span
                        aria-hidden="true"
                        className="relative z-10 flex h-2 w-2 items-center justify-center"
                      >
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/60 opacity-75" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
                      </span>
                    ) : (
                      <ChevronRight
                        aria-hidden="true"
                        className="relative z-10 h-3.5 w-3.5 shrink-0 -translate-x-1.5 text-ink-muted opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100"
                      />
                    )
                  ) : null}
                </Link>
              );

              return (
                <Tooltip
                  key={item.key}
                  label={item.label}
                  side="right"
                  disabled={!collapsedView || isMobile}
                  className="w-full"
                >
                  {linkNode}
                </Tooltip>
              );
            })}

            <div className="mt-3 border-t border-hairline/80 pt-3">
              <Tooltip
                label="Logout"
                side="right"
                disabled={!collapsedView || isMobile}
                className="w-full"
              >
                <button
                  type="button"
                  onClick={() => void logout()}
                  disabled={isLoggingOut}
                  style={{ animationDelay: '150ms' }}
                  className={cn(
                    'animate-sidebar-item group flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] font-medium tracking-[-0.005em] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
                    'text-ink-secondary hover:translate-x-0.5 hover:bg-status-danger-soft hover:text-status-danger active:scale-[0.985]',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
                    'disabled:pointer-events-none disabled:opacity-55',
                    collapsedView && 'justify-center px-2.5'
                  )}
                >
                  {isLoggingOut ? (
                    <Loader2
                      className="h-[17px] w-[17px] shrink-0 animate-spin text-status-danger"
                      aria-hidden="true"
                    />
                  ) : (
                    <LogOut
                      className="h-[17px] w-[17px] shrink-0 text-ink-muted transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-status-danger"
                      aria-hidden="true"
                    />
                  )}
                  {!collapsedView ? (
                    <span className="truncate">
                      {isLoggingOut ? 'Logging out...' : 'Logout'}
                    </span>
                  ) : null}
                </button>
              </Tooltip>
            </div>
          </nav>

          {!collapsedView ? (
            <div
              style={{ animationDelay: '190ms' }}
              className="animate-sidebar-item group relative mt-5 overflow-hidden rounded-xl border border-hairline/85 bg-surface/78 px-3.5 py-3 text-[11px] shadow-[0_2px_10px_-6px_rgba(24,34,47,0.06)] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-hairline-strong hover:bg-surface/92"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                  <ShieldCheck
                    className="h-3.5 w-3.5 text-accent transition-transform duration-200 group-hover:scale-110"
                    aria-hidden="true"
                  />
                  <span>StackVault Shield</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-status-success">
                  <span className="relative flex h-2 w-2 items-center justify-center">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-status-success opacity-65" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-status-success" />
                  </span>
                  AES-256
                </span>
              </div>
              <p className="mt-1 text-[10px] text-ink-muted">
                Encrypted credentials & live session protection
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        aria-label="Desktop Sidebar"
        className={cn(
          'hidden shrink-0 border-r border-hairline/90 bg-elevated/84 backdrop-blur-xl transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:block',
          isCollapsed ? 'w-[74px]' : 'w-64'
        )}
      >
        <div className="sticky top-0 h-screen">
          {renderNavigation(isCollapsed, false)}
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {isMobileOpen ? (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <div
            className="fixed inset-0 bg-[#18222F]/25 backdrop-blur-[2px] transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="animate-page-enter relative z-50 flex h-full w-72 max-w-[85vw] flex-col border-r border-hairline bg-elevated shadow-2xl">
            {renderNavigation(false, true)}
          </aside>
        </div>
      ) : null}
    </>
  );
}
