import { AUTH_COOKIE_NAME, env } from '@/config/env';
import type { ApiResponse } from '@/types/api';
import type { AuthUserData, User } from '@/types/auth';
import type { DashboardOverview } from '@/types/dashboard';
import { cookies } from 'next/headers';

export type ServerSessionResult =
  | { status: 'authenticated'; user: User }
  | { status: 'unauthenticated' }
  | { status: 'unavailable'; message: string };

export type ServerDashboardResult =
  | { status: 'ok'; overview: DashboardOverview }
  | { status: 'unauthenticated' }
  | { status: 'error'; message: string };

async function getSessionCookie(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_COOKIE_NAME)?.value ?? null;
}

export async function getServerSession(): Promise<ServerSessionResult> {
  const token = await getSessionCookie();
  if (!token) {
    return { status: 'unauthenticated' };
  }

  try {
    const response = await fetch(`${env.internalApiBaseUrl}/api/v1/auth/me`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Cookie: `${AUTH_COOKIE_NAME}=${token}`,
      },
      cache: 'no-store',
    });

    if (response.status === 401 || response.status === 403) {
      return { status: 'unauthenticated' };
    }

    if (!response.ok) {
      return {
        status: 'unavailable',
        message: 'Authentication service is temporarily unavailable.',
      };
    }

    const body = (await response.json()) as ApiResponse<AuthUserData>;
    if (!body.success || !body.data?.user) {
      return { status: 'unauthenticated' };
    }

    return { status: 'authenticated', user: body.data.user };
  } catch {
    return {
      status: 'unavailable',
      message: 'Unable to reach the authentication service.',
    };
  }
}

export async function getServerDashboardOverview(): Promise<ServerDashboardResult> {
  const token = await getSessionCookie();
  if (!token) {
    return { status: 'unauthenticated' };
  }

  try {
    const response = await fetch(
      `${env.internalApiBaseUrl}/api/v1/dashboard/overview`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Cookie: `${AUTH_COOKIE_NAME}=${token}`,
        },
        cache: 'no-store',
      }
    );

    if (response.status === 401 || response.status === 403) {
      return { status: 'unauthenticated' };
    }

    const body = (await response.json()) as ApiResponse<DashboardOverview>;
    if (!response.ok || !body.success || !body.data) {
      return {
        status: 'error',
        message: body?.message || 'Unable to load dashboard overview.',
      };
    }

    return { status: 'ok', overview: body.data };
  } catch {
    return {
      status: 'error',
      message: 'Unable to reach the backend dashboard service.',
    };
  }
}
