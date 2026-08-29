
import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const ACCESS_TOKEN_COOKIE = 'accessToken';

// JWT secret used by NestJS AuthService
const JWT_SECRET = process.env.JWT_SECRET;

type SessionType = 'ECOSYSTEM' | 'CANDIDATE' | 'EMPLOYER';

async function getSessionType(
  request: NextRequest,
): Promise<SessionType | null> {
  const token = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;

  console.log('🍪 accessToken exists:', !!token);
  console.log('🔐 JWT_SECRET exists:', !!JWT_SECRET);

  if (!token || !JWT_SECRET) {
    return null;
  }

  try {
    const secret = new TextEncoder().encode(JWT_SECRET);

    const { payload } = await jwtVerify(token, secret);

    console.log('🔑 JWT payload:', payload);

    // AuthService uses "portal" in the JWT payload.
    const sessionType = payload.portal;

    console.log('👤 sessionType:', sessionType);

    if (
      sessionType === 'ECOSYSTEM' ||
      sessionType === 'CANDIDATE' ||
      sessionType === 'EMPLOYER'
    ) {
      return sessionType;
    }

    return null;
  } catch (error) {
    console.error('❌ JWT verification failed:', error);
    return null;
  }
}

export async function middleware(request: NextRequest) {
  console.log('🔥 MIDDLEWARE:', request.nextUrl.pathname);

  const { pathname } = request.nextUrl;

  const sessionType = await getSessionType(request);

  console.log('🎯 SESSION TYPE:', sessionType);

  // ============================================================
  // CANDIDATE LOGIN
  // ============================================================

  if (
    pathname === '/candidate-login' ||
    pathname === '/candidate/login'
  ) {
    // Candidate and Ecosystem sessions can enter candidate portal.
    if (
      sessionType === 'CANDIDATE' ||
      sessionType === 'ECOSYSTEM'
    ) {
      return NextResponse.redirect(
        new URL('/candidate', request.url),
      );
    }

    // Employer should not access candidate login while logged in.
    if (sessionType === 'EMPLOYER') {
      return NextResponse.redirect(
        new URL('/employer', request.url),
      );
    }

    // No session → show candidate login page.
    return NextResponse.next();
  }

  // ============================================================
  // EMPLOYER LOGIN
  // ============================================================

  if (
    pathname === '/employer-login' ||
    pathname === '/employer/login'
  ) {
    // Employer and Ecosystem sessions can enter employer portal.
    if (
      sessionType === 'EMPLOYER' ||
      sessionType === 'ECOSYSTEM'
    ) {
      return NextResponse.redirect(
        new URL('/employer', request.url),
      );
    }

    // Candidate should not access employer login while logged in.
    if (sessionType === 'CANDIDATE') {
      return NextResponse.redirect(
        new URL('/candidate', request.url),
      );
    }

    // No session → show employer login page.
    return NextResponse.next();
  }

  // ============================================================
  // ECOSYSTEM LOGIN
  // ============================================================

  if (pathname === '/login') {
    // Only Ecosystem session can access ecosystem dashboard.
    if (sessionType === 'ECOSYSTEM') {
      return NextResponse.redirect(
        new URL('/dashboard', request.url),
      );
    }

    // Candidate session → candidate portal.
    if (sessionType === 'CANDIDATE') {
      return NextResponse.redirect(
        new URL('/candidate', request.url),
      );
    }

    // Employer session → employer portal.
    if (sessionType === 'EMPLOYER') {
      return NextResponse.redirect(
        new URL('/employer', request.url),
      );
    }

    // No session → show ecosystem login.
    return NextResponse.next();
  }

  // ============================================================
  // OTHER PUBLIC ROUTES
  // ============================================================

  const publicRoutes = [
    '/register',
    '/forgot-password',
    '/reset-password',
    '/verify-email',
  ];

  const isPublicRoute = publicRoutes.some(
    (route) =>
      pathname === route ||
      pathname.startsWith(`${route}/`),
  );

  if (isPublicRoute) {
    return NextResponse.next();
  }

  // ============================================================
  // CANDIDATE PORTAL
  // ============================================================

  if (
    pathname === '/candidate' ||
    pathname.startsWith('/candidate/')
  ) {
    // Candidate → allowed
    if (sessionType === 'CANDIDATE') {
      return NextResponse.next();
    }

    // Ecosystem → allowed
    if (sessionType === 'ECOSYSTEM') {
      return NextResponse.next();
    }

    // Employer → candidate portal not allowed
    if (sessionType === 'EMPLOYER') {
      return NextResponse.redirect(
        new URL('/employer', request.url),
      );
    }

    // No session → candidate login
    return NextResponse.redirect(
      new URL('/candidate-login', request.url),
    );
  }

  // ============================================================
  // EMPLOYER PORTAL
  // ============================================================

  if (
    pathname === '/employer' ||
    pathname.startsWith('/employer/')
  ) {
    // Employer → allowed
    if (sessionType === 'EMPLOYER') {
      return NextResponse.next();
    }

    // Ecosystem → allowed
    if (sessionType === 'ECOSYSTEM') {
      return NextResponse.next();
    }

    // Candidate → employer portal not allowed
    if (sessionType === 'CANDIDATE') {
      return NextResponse.redirect(
        new URL('/candidate', request.url),
      );
    }

    // No session → employer login
    return NextResponse.redirect(
      new URL('/employer-login', request.url),
    );
  }

  // ============================================================
  // ECOSYSTEM DASHBOARD
  // ============================================================

  if (
    pathname === '/dashboard' ||
    pathname.startsWith('/dashboard/')
  ) {
    // Only Ecosystem session can access this.
    if (sessionType === 'ECOSYSTEM') {
      return NextResponse.next();
    }

    // Candidate cannot access Ecosystem dashboard.
    if (sessionType === 'CANDIDATE') {
      return NextResponse.redirect(
        new URL('/candidate', request.url),
      );
    }

    // Employer cannot access Ecosystem dashboard.
    if (sessionType === 'EMPLOYER') {
      return NextResponse.redirect(
        new URL('/employer', request.url),
      );
    }

    // No session → Ecosystem login.
    return NextResponse.redirect(
      new URL('/login', request.url),
    );
  }

  // ============================================================
  // DEFAULT
  // ============================================================

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api).*)',
  ],
};

