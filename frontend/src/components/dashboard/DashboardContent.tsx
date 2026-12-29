import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  KeyRound,
  Layers,
  Mail,
  Shield,
  UserCheck,
  Users,
} from 'lucide-react';
import { EmptyState } from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { formatLongDate, formatShortDate } from '@/lib/utils';
import type { DashboardOverview } from '@/types/dashboard';

interface DashboardContentProps {
  overview: DashboardOverview;
}

export function DashboardContent({ overview }: DashboardContentProps) {
  const { user, server_time, database_connected, modules, account } = overview;
  const activeModuleCount = modules.filter((m) => m.status === 'active').length;
  const upcomingModuleCount = modules.filter(
    (m) => m.status === 'coming_soon'
  ).length;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <Card
        elevated
        className="animate-card-enter relative overflow-hidden border-hairline/90 bg-elevated/78 backdrop-blur-md"
      >
        <div
          aria-hidden="true"
          className="animate-hero-aura pointer-events-none absolute -top-10 right-16 h-48 w-48 rounded-full blur-[44px]"
          style={{
            background:
              'radial-gradient(circle, rgba(92, 134, 198, 0.22), rgba(30, 52, 75, 0.06) 55%, transparent 78%)',
          }}
        />
        <CardContent className="relative z-10 flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl">
                Welcome back, {user.full_name}
              </h2>
              <Badge variant={database_connected ? 'success' : 'warning'}>
                <span className="relative flex h-2 w-2 items-center justify-center" aria-hidden="true">
                  {database_connected ? (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-status-success opacity-65" />
                  ) : null}
                  <span
                    className={`relative inline-flex h-1.5 w-1.5 rounded-full ${
                      database_connected ? 'bg-status-success' : 'bg-status-warning'
                    }`}
                  />
                </span>
                <span>
                  {database_connected ? 'System Operational' : 'Degraded'}
                </span>
              </Badge>
            </div>
            <p className="mt-2 flex items-center gap-2 text-sm text-ink-secondary">
              <Calendar className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <span>{formatLongDate(server_time)}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-surface/95 px-3 py-2 text-xs font-medium text-ink shadow-[0_1px_2px_rgba(24,34,47,0.03)]">
              <Shield className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span className="capitalize">{user.role} Access</span>
            </span>

            <Link
              href="/project-management"
              className="group relative inline-flex h-9.5 items-center gap-2 overflow-hidden rounded-xl bg-accent px-4 text-xs font-medium text-white shadow-[0_8px_18px_-6px_rgba(30,52,75,0.48),inset_0_1px_0_rgba(255,255,255,0.18)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-accent-hover active:scale-[0.98]"
            >
              <span
                aria-hidden="true"
                className="animate-cta-gleam pointer-events-none absolute inset-y-0 left-0 w-14 bg-gradient-to-r from-transparent via-white/24 to-transparent"
              />
              <FolderKanban className="relative z-10 h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110" aria-hidden="true" />
              <span className="relative z-10">Open Project Vault</span>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Summary & Placeholder Cards */}
      <section aria-label="Workspace Summary">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card
            interactive
            style={{ animationDelay: '45ms' }}
            className="animate-card-enter group bg-surface/78 backdrop-blur-md"
          >
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-[0.06em] text-ink-secondary uppercase">
                  Active Modules
                </span>
                <div className="flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-accent-soft text-accent transition-all duration-200 group-hover:scale-110 group-hover:bg-accent group-hover:text-white">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-[-0.02em] text-ink tabular-nums">
                {activeModuleCount} / {modules.length}
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                {upcomingModuleCount} module{upcomingModuleCount === 1 ? '' : 's'} scheduled
              </p>
            </CardContent>
          </Card>

          <Card
            interactive
            style={{ animationDelay: '90ms' }}
            className="animate-card-enter group bg-surface/78 backdrop-blur-md"
          >
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-[0.06em] text-ink-secondary uppercase">
                  Active Sessions
                </span>
                <div className="flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-status-success-soft text-status-success transition-transform duration-200 group-hover:scale-110">
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-[-0.02em] text-ink tabular-nums">
                {account.active_sessions}
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                Verified server-side sessions
              </p>
            </CardContent>
          </Card>

          <Card
            interactive
            style={{ animationDelay: '135ms' }}
            className="animate-card-enter group bg-surface/78 backdrop-blur-md"
          >
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-[0.06em] text-ink-secondary uppercase">
                  {account.registered_users !== null
                    ? 'Registered Accounts'
                    : 'Account Status'}
                </span>
                <div className="flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-canvas-secondary text-ink transition-transform duration-200 group-hover:scale-110">
                  {account.registered_users !== null ? (
                    <Users className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                  )}
                </div>
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-[-0.02em] text-ink tabular-nums">
                {account.registered_users !== null
                  ? account.registered_users
                  : account.account_status}
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                {account.registered_users !== null
                  ? 'Total users in MongoDB'
                  : 'Verified active account'}
              </p>
            </CardContent>
          </Card>

          <Card
            elevated
            style={{ animationDelay: '180ms' }}
            className="animate-card-enter border-dashed border-hairline-strong bg-elevated/74"
          >
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-[0.06em] text-ink-secondary uppercase">
                  Module Metrics
                </span>
                <Badge variant="neutral">Placeholder</Badge>
              </div>
              <p className="mt-3 text-lg font-semibold tracking-[-0.015em] text-ink">
                Awaiting Activation
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                Telemetry cards will expand as workspace analytics launch.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Main Content Split: Activity Placeholder + User & Modules */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card
          style={{ animationDelay: '210ms' }}
          className="animate-card-enter bg-surface/78 backdrop-blur-md lg:col-span-7"
        >
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                Recent Activity
              </h3>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Workspace audit stream and module activity log
              </p>
            </div>
            <Badge variant="neutral">Standby</Badge>
          </CardHeader>
          <CardContent>
            <EmptyState
              icon={<Activity className="h-5 w-5" aria-hidden="true" />}
              title="No recent activity recorded yet"
              description="Real activity events will appear here automatically once workspace activity streams are connected."
            />
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card
            style={{ animationDelay: '250ms' }}
            className="animate-card-enter bg-surface/78 backdrop-blur-md"
          >
            <CardHeader>
              <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                Authenticated Profile
              </h3>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Current account details from database
              </p>
            </CardHeader>
            <CardContent className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between gap-4 border-b border-hairline/75 pb-3">
                <span className="text-ink-secondary">Full Name</span>
                <span className="font-medium text-ink">{user.full_name}</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-hairline/75 pb-3">
                <span className="flex items-center gap-1.5 text-ink-secondary">
                  <Mail className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                  <span>Email</span>
                </span>
                <span className="truncate font-medium text-ink">
                  {user.email}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-hairline/75 pb-3">
                <span className="text-ink-secondary">Role & Status</span>
                <div className="flex items-center gap-2">
                  <Badge variant="accent" className="capitalize">
                    {user.role}
                  </Badge>
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    <span>{account.account_status}</span>
                  </Badge>
                </div>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-ink-secondary">Member Since</span>
                <span className="font-medium text-ink">
                  {formatShortDate(account.member_since)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card
            style={{ animationDelay: '290ms' }}
            className="animate-card-enter bg-surface/78 backdrop-blur-md"
          >
            <CardHeader>
              <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                Application Modules
              </h3>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Registered system routes and availability
              </p>
            </CardHeader>
            <CardContent className="divide-y divide-hairline/75 p-0">
              {modules.map((mod) => (
                <Link
                  key={mod.key}
                  href={mod.route}
                  className="group flex items-center justify-between gap-3 px-6 py-3.5 transition-colors duration-150 hover:bg-canvas-secondary/45"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink transition-colors group-hover:text-accent">
                      {mod.name}
                    </p>
                    <p className="truncate text-xs text-ink-secondary">
                      {mod.description}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {mod.status === 'active' ? (
                      <Badge variant="success">Active</Badge>
                    ) : (
                      <Badge variant="neutral">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>Coming Soon</span>
                      </Badge>
                    )}
                    <ArrowUpRight
                      className="h-4 w-4 text-ink-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
