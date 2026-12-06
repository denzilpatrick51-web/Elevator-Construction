import { authenticateUser, createUserSessionCookie } from '../../lib/user-auth';

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Method not allowed.' });
  }
  const { email, password } = request.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return response.status(400).json({ error: 'Enter your email address and password.' });
  }

  try {
    const user = await authenticateUser(email, password);
    if (!user) return response.status(401).json({ error: 'The email or password is incorrect.' });
    response.setHeader('Set-Cookie', createUserSessionCookie(user.id));
    return response.status(200).json({ user: { id: user.id, fullName: user.fullName, email: user.email } });
  } catch (error) {
    console.error('User login error:', error.message);
    return response.status(503).json({ error: error.message || 'Sign in is unavailable.' });
  }
}
