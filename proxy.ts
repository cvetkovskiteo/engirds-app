import { NextResponse, type NextRequest } from 'next/server';

/**
 * 1. Optimistic check only: signed-out visitors to protected areas go to /login.
 *    The real check (session + role) runs in each protected layout and server action
 *    via requireRole() in lib/auth/session.ts.
 * 2. `?intro=0` skips the loading screen (tests): it marks this browser session as
 *    having seen it, for this request and the next ones.
 */
const SESSION_COOKIE = 'tm_session';
const INTRO_COOKIE = 'tm_intro';
const PROTECTED = ['/home', '/app', '/partner', '/admin'];

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const skipIntro = searchParams.get('intro') === '0';
  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (isProtected && !request.cookies.has(SESSION_COOKIE)) {
    const url = new URL('/login', request.url);
    url.searchParams.set('next', pathname + request.nextUrl.search);
    if (skipIntro) url.searchParams.set('intro', '0');
    return NextResponse.redirect(url);
  }

  if (skipIntro && !request.cookies.has(INTRO_COOKIE)) {
    request.cookies.set(INTRO_COOKIE, '1');
    const response = NextResponse.next({ request: { headers: request.headers } });
    response.cookies.set(INTRO_COOKIE, '1', { path: '/', sameSite: 'lax' });
    return response;
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/login', '/signup', '/style-guide', '/home/:path*', '/app/:path*', '/partner/:path*', '/admin/:path*'],
};
