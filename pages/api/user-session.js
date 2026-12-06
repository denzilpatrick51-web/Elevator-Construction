import { getAuthenticatedUser } from '../../lib/user-auth';

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: 'Method not allowed.' });
  }
  try {
    return response.status(200).json({ user: await getAuthenticatedUser(request) });
  } catch (error) {
    console.error('User session API error:', error.message);
    return response.status(503).json({ error: 'Unable to verify your session.' });
  }
}
