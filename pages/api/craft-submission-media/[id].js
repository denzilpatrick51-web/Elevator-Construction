import { isAdminRequest } from '../../../lib/admin-auth';
import { getCraftSubmission, readCraftSubmissionImage } from '../../../lib/craft-submissions';
import { getAuthenticatedUser } from '../../../lib/user-auth';

export default async function handler(request, response) {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Cache-Control', 'private, no-store');
  response.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    response.status(405).end();
    return;
  }
  const { id } = request.query;
  if (typeof id !== 'string' || !/^[a-f0-9-]{36}$/i.test(id)) {
    response.status(404).end();
    return;
  }

  try {
    const submission = await getCraftSubmission(id);
    const user = await getAuthenticatedUser(request);
    if (!submission || (submission.status !== 'Published'
      && !isAdminRequest(request)
      && submission.userId !== user?.id)) {
      response.status(404).end();
      return;
    }
    const image = await readCraftSubmissionImage(submission);
    if (!image) {
      response.status(404).end();
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(submission.contentType)) {
      response.status(415).end();
      return;
    }
    response.setHeader('Content-Type', submission.contentType);
    response.status(200).send(image);
  } catch (error) {
    console.error('Craft Together media API error:', error.message);
    response.status(503).end();
  }
}
