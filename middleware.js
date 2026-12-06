import { NextResponse } from 'next/server';

const sessionCookie = 'elevate_admin_session';

function decodeBase64Url(value) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

async function isValidSession(token, secret) {
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return false;

  try {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const validSignature = await crypto.subtle.verify('HMAC', key, decodeBase64Url(signature), new TextEncoder().encode(payload));
    if (!validSignature) return false;
    const data = JSON.parse(new TextDecoder().decode(decodeBase64Url(payload)));
    return data.role === 'admin' && Number.isInteger(data.expires) && data.expires > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export async function middleware(request) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  const isAdminDashboard = request.nextUrl.pathname.startsWith('/admin') || request.nextUrl.pathname.startsWith('/admin-dashboard');
  if (isAdminDashboard) {
    const token = request.cookies.get(sessionCookie)?.value;
    if (token && await isValidSession(token, secret)) return NextResponse.next();
    const loginUrl = new URL('/admin-login', request.url);
    loginUrl.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = { matcher: ['/admin/:path*', '/admin-dashboard/:path*'] };