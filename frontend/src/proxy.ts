import { NextResponse, type NextRequest } from 'next/server';
import { AUTH_COOKIE_NAME } from '@/config/env';

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/project-management',
  '/settings',
] as const;

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSessionCookie = Boolean(
    request.cookies.get(AUTH_COOKIE_NAME)?.value
  );

  if (pathname === '/') {
    const target = hasSessionCookie ? '/dashboard' : '/login';
    return NextResponse.redirect(new URL(target, request.url));
  }

  // Optimistic protection for all authenticated application routes.
  // Authoritative token & session validation is enforced by the FastAPI backend
  // in Server Components and on every API request.
  if (isProtectedPath(pathname) && !hasSessionCookie) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
