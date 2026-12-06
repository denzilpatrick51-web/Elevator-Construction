import { createHmac, timingSafeEqual } from 'node:crypto';

const sessionCookie = 'elevate_admin_session';
const sessionDuration = 8 * 60 * 60;

function safeEqual(value, expected) {
  const valueBuffer = Buffer.from(value);
  const expectedBuffer = Buffer.from(expected);
  return valueBuffer.length === expectedBuffer.length && timingSafeEqual(valueBuffer, expectedBuffer);
}

export default function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Method not allowed.' });
  }

  const { ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_SESSION_SECRET } = process.env;
  if (!ADMIN_USERNAME || !ADMIN_PASSWORD || !ADMIN_SESSION_SECRET || ADMIN_SESSION_SECRET.length < 32) {
    return response.status(503).json({ error: 'Administrator sign-in is not configured.' });
  }

  const username = typeof request.body?.username === 'string' ? request.body.username : '';
  const password = typeof request.body?.password === 'string' ? request.body.password : '';
  if (!safeEqual(username, ADMIN_USERNAME) || !safeEqual(password, ADMIN_PASSWORD)) {
    return response.status(401).json({ error: 'Invalid username or password.' });
  }

  const payload = Buffer.from(JSON.stringify({ role: 'admin', expires: Math.floor(Date.now() / 1000) + sessionDuration })).toString('base64url');
  const signature = createHmac('sha256', ADMIN_SESSION_SECRET).update(payload).digest('base64url');
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  response.setHeader('Set-Cookie', `${sessionCookie}=${payload}.${signature}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${sessionDuration}${secure}`);
  return response.status(200).json({ authenticated: true });
}