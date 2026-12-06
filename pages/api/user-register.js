import { createUser, createUserSessionCookie } from '../../lib/user-auth';

function validEmail(email) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Method not allowed.' });
  }

  const { fullName, email, password, confirmPassword } = request.body || {};
  if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 100) {
    return response.status(400).json({ error: 'Enter your full name (2–100 characters).' });
  }
  if (typeof email !== 'string' || !validEmail(email.trim())) {
    return response.status(400).json({ error: 'Enter a valid email address.' });
  }
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
    return response.status(400).json({ error: 'Use a password between 12 and 128 characters.' });
  }
  if (password !== confirmPassword) return response.status(400).json({ error: 'Passwords do not match.' });

  try {
    const user = await createUser({ fullName: fullName.trim(), email: email.trim(), password });
    if (!user) return response.status(409).json({ error: 'An account with that email already exists.' });
    response.setHeader('Set-Cookie', createUserSessionCookie(user.id));
    return response.status(201).json({ user: { id: user.id, fullName: user.fullName, email: user.email } });
  } catch (error) {
    console.error('User registration error:', error.message);
    return response.status(503).json({ error: error.message || 'Registration is unavailable.' });
  }
}
