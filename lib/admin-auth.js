import { createHmac, timingSafeEqual } from 'node:crypto';

const sessionCookie = 'elevate_admin_session';

export function isAdminRequest(request) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) return false;

  const cookie = (request.headers.cookie || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${sessionCookie}=`));
  const token = cookie?.slice(sessionCookie.length + 1);
  if (!token) return false;

  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return false;

  try {
    const expected = createHmac('sha256', secret).update(payload).digest();
    const actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return false;

    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.role === 'admin' && Number.isInteger(data.expires) && data.expires > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export function requireAdmin(request, response) {
  if (isAdminRequest(request)) return true;
  response.status(401).json({ error: 'Administrator sign-in is required.' });
  return false;
}