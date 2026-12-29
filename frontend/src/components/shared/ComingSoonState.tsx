import Link from 'next/link';
import {
  ArrowLeft,
  Clock,
  FolderKanban,
  Layers,
  Settings,
  SlidersHorizontal,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent } from '@/components/ui/Card';

interface ComingSoonStateProps {
  heading: string;
  description: string;
  badgeText?: string;
  variant: 'project-management' | 'settings';
}

export function ComingSoonState({
  heading,
  description,
  badgeText = 'Coming Soon',
  variant,
}: ComingSoonStateProps) {
  const isProjects = variant === 'project-management';

  return (
    <div className="mx-auto max-w-3xl py-4 sm:py-10">
      <Card
        elevated
        className="animate-card-enter group relative overflow-hidden border-hairline/90 bg-surface/78 backdrop-blur-xl"
      >
        {/* Continuous Ambient Glow Halo inside Coming Soon Card */}
        <div
          aria-hidden="true"
          className="animate-hero-aura pointer-events-none absolute -top-20 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full blur-[54px]"
          style={{
            background:
              'radial-gradient(circle, rgba(92, 134, 198, 0.25), rgba(30, 52, 75, 0.08) 55%, transparent 78%)',
          }}
        />
        <div
          aria-hidden="true"
          className="animate-sidebar-sheen pointer-events-none absolute inset-x-0 top-0 h-44"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.6) 50%, rgba(255,255,255,0) 100%)',
          }}
        />

        <CardContent className="relative z-10 px-6 py-12 sm:px-12 sm:py-16">
          <div className="mx-auto flex max-w-lg flex-col items-center text-center">
            <div className="relative mb-6 flex items-center justify-center">
              <span
                aria-hidden="true"
                className="animate-orbit-slow absolute h-24 w-24 rounded-full border border-dashed border-accent/20"
              >
                <span className="absolute -top-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-accent/55" />
              </span>
              <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-accent/20 bg-accent-soft text-accent shadow-[0_8px_22px_-6px_rgba(30,52,75,0.28)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:-rotate-3">
                {isProjects ? (
                  <FolderKanban className="h-8 w-8" aria-hidden="true" />
                ) : (
                  <Settings className="h-8 w-8" aria-hidden="true" />
                )}
                <span className="absolute -right-1.5 -bottom-1.5 flex h-6.5 w-6.5 items-center justify-center rounded-full border border-hairline bg-surface text-ink-secondary shadow-xs">
                  {isProjects ? (
                    <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </span>
              </div>
            </div>

            <Badge variant="accent" className="mb-4 px-3 py-1 text-xs">
              <span className="relative flex h-2 w-2 items-center justify-center" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-50" />
                <Clock className="relative h-3 w-3" aria-hidden="true" />
              </span>
              <span>{badgeText}</span>
            </Badge>

            <h2 className="text-2xl font-bold tracking-[-0.025em] text-ink sm:text-3xl">
              {heading}
            </h2>

            <p className="mt-3 text-[15px] leading-relaxed text-ink-secondary">
              {description}
            </p>

            <div className="mt-8 grid w-full grid-cols-1 gap-3 border-t border-hairline/80 pt-8 sm:grid-cols-3">
              <div className="rounded-xl border border-hairline bg-elevated/90 px-4 py-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-hairline-strong hover:bg-surface hover:shadow-xs">
                <p className="text-[11px] font-medium tracking-wide text-ink-muted uppercase">
                  Module Status
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  In Development
                </p>
              </div>
              <div className="rounded-xl border border-hairline bg-elevated/90 px-4 py-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-hairline-strong hover:bg-surface hover:shadow-xs">
                <p className="text-[11px] font-medium tracking-wide text-ink-muted uppercase">
                  Architecture
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  Route Provisioned
                </p>
              </div>
              <div className="rounded-xl border border-hairline bg-elevated/90 px-4 py-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-hairline-strong hover:bg-surface hover:shadow-xs">
                <p className="text-[11px] font-medium tracking-wide text-ink-muted uppercase">
                  Access Policy
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  Authenticated Only
                </p>
              </div>
            </div>

            <div className="mt-8">
              <Link
                href="/dashboard"
                className="group/back inline-flex h-10 items-center gap-2 rounded-xl border border-hairline bg-surface px-4 text-sm font-medium text-ink shadow-[0_1px_2px_rgba(24,34,47,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-hairline-strong hover:bg-elevated hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
              >
                <ArrowLeft className="h-4 w-4 text-ink-secondary transition-transform duration-200 group-hover/back:-translate-x-0.5" aria-hidden="true" />
                <span>Return to Dashboard</span>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
