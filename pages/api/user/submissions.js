import { getCraftSubmissions } from '../../../lib/craft-submissions';
import { requireUser } from '../../../lib/user-auth';

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: 'Method not allowed.' });
  }
  try {
    const user = await requireUser(request, response);
    if (!user) return;
    const submissions = await getCraftSubmissions();
    return response.status(200).json({
      submissions: submissions
        .filter((submission) => submission.userId === user.id)
        .map(({ id, imageUrl, imageTitle, imageDescription, status, createdAt, updatedAt, publishedAt }) => ({
          id, imageUrl, imageTitle, imageDescription, status, createdAt, updatedAt, publishedAt,
        })),
    });
  } catch (error) {
    console.error('User submissions API error:', error.message);
    return response.status(503).json({ error: 'Unable to load your submissions.' });
  }
}
