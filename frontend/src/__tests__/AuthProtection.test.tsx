import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { proxy } from '@/proxy';

const mockRedirect = vi.fn((destination: string) => {
  throw new Error(`NEXT_REDIRECT:${destination}`);
});
const mockCookiesGet = vi.fn();

vi.mock('next/navigation', () => ({
  redirect: (destination: string) => mockRedirect(destination),
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: mockCookiesGet,
  }),
}));

describe('Route protection proxy and server session verification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('redirects unauthenticated proxy requests for root and protected pages to /login', () => {
    const rootResponse = proxy(new NextRequest('http://localhost:3000/'));
    expect(rootResponse.status).toBe(307);
    expect(rootResponse.headers.get('location')).toBe('http://localhost:3000/login');

    for (const path of ['/dashboard', '/project-management', '/settings']) {
      const request = new NextRequest(`http://localhost:3000${path}`);
      const response = proxy(request);
      expect(response.status).toBe(307);
      const location = response.headers.get('location') ?? '';
      expect(location).toContain('/login');
      expect(location).toContain(`from=${encodeURIComponent(path)}`);
    }
  });

  it('allows protected route requests carrying session cookie to proceed to backend verification', () => {
    const request = new NextRequest('http://localhost:3000/dashboard', {
      headers: { cookie: 'access_token=jwt.token.here' },
    });
    const response = proxy(request);
    expect(response.status).toBe(200);
    expect(response.headers.get('location')).toBeNull();
  });

  it('verifies session via FastAPI /api/v1/auth/me in getServerSession', async () => {
    const { getServerSession } = await import('@/lib/server-auth');

    // No cookie
    mockCookiesGet.mockReturnValueOnce(undefined);
    expect(await getServerSession()).toEqual({ status: 'unauthenticated' });

    // Backend rejects invalid cookie with 401
    mockCookiesGet.mockReturnValueOnce({ value: 'revoked.jwt' });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(new Response(null, { status: 401 }))
    );
    expect(await getServerSession()).toEqual({ status: 'unauthenticated' });

    // Backend accepts valid cookie and returns user
    mockCookiesGet.mockReturnValueOnce({ value: 'valid.jwt' });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            message: 'ok',
            data: {
              user: {
                id: '1',
                full_name: 'Admin User',
                email: 'admin@example.com',
                role: 'admin',
                is_active: true,
                created_at: '2026-12-29T10:00:00Z',
                updated_at: '2026-12-29T10:00:00Z',
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
    );
    const result = await getServerSession();
    expect(result.status).toBe('authenticated');
  });

  it('ProtectedShell redirects unauthenticated users to /login', async () => {
    const { ProtectedShell } = await import('@/components/layout/ProtectedShell');
    mockCookiesGet.mockReturnValueOnce(undefined);

    await expect(
      ProtectedShell({ children: <div>Secret</div> })
    ).rejects.toThrow('NEXT_REDIRECT:/login');
  });
});
