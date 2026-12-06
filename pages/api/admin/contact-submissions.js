import { isAdminRequest } from '../../../lib/admin-auth';
import { getContactSubmissions, removeContactSubmission } from '../../../lib/contact-submissions';

const validId = (id) => typeof id === 'string' && /^[a-f0-9-]{36}$/i.test(id);

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (!isAdminRequest(request)) return response.status(401).json({ error: 'Administrator sign-in is required.' });

  try {
    if (request.method === 'GET') {
      return response.status(200).json({ submissions: await getContactSubmissions() });
    }

    if (request.method === 'DELETE') {
      const { id } = request.body || {};
      if (!validId(id)) return response.status(400).json({ error: 'A valid enquiry ID is required.' });
      const deleted = await removeContactSubmission(id);
      if (!deleted) return response.status(404).json({ error: 'Contact enquiry not found.' });
      return response.status(200).json({ deleted: true });
    }

    response.setHeader('Allow', 'GET, DELETE');
    return response.status(405).json({ error: 'Method not allowed.' });
  } catch (error) {
    console.error('Admin contact enquiries API error:', error.message);
    return response.status(503).json({ error: error.message || 'Contact enquiry management is unavailable.' });
  }
}
