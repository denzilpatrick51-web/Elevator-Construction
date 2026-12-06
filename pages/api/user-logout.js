import { clearUserSessionCookie } from '../../lib/user-auth';

export default function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Method not allowed.' });
  }
  response.setHeader('Set-Cookie', clearUserSessionCookie());
  return response.status(200).json({ loggedOut: true });
}
