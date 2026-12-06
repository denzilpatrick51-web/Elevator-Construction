import { isAdminRequest } from '../../../lib/admin-auth';
import { deleteCraftSubmissionImage, getCraftSubmissions, removeCraftSubmission, updateCraftSubmission } from '../../../lib/craft-submissions';

const validId = (id) => typeof id === 'string' && /^[a-f0-9-]{36}$/i.test(id);
const statuses = ['Pending', 'Approved', 'Rejected', 'Published'];
const transitions = {
  Pending: ['Approved', 'Rejected'],
  Approved: ['Pending', 'Rejected', 'Published'],
  Rejected: ['Pending'],
  Published: ['Approved'],
};

function requireAdmin(request, response) {
  if (isAdminRequest(request)) return true;
  response.status(401).json({ error: 'Administrator sign-in is required.' });
  return false;
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (!requireAdmin(request, response)) return;
  try {
    if (request.method === 'GET') return response.status(200).json({ submissions: await getCraftSubmissions() });

    if (request.method === 'PATCH') {
      const { id } = request.body || {};
      if (!validId(id)) return response.status(400).json({ error: 'A valid submission ID is required.' });
      const submissions = await getCraftSubmissions();
      const existing = submissions.find((submission) => submission.id === id);
      if (!existing) return response.status(404).json({ error: 'Submission not found.' });

      const updates = {};
      const input = request.body || {};
      if (input.imageTitle !== undefined) {
        if (typeof input.imageTitle !== 'string' || !input.imageTitle.trim() || input.imageTitle.trim().length > 160) {
          return response.status(400).json({ error: 'Title is required and must be 160 characters or fewer.' });
        }
        updates.imageTitle = input.imageTitle.trim();
      }
      if (input.imageDescription !== undefined) {
        if (typeof input.imageDescription !== 'string' || !input.imageDescription.trim() || input.imageDescription.trim().length > 1200) {
          return response.status(400).json({ error: 'Description is required and must be 1,200 characters or fewer.' });
        }
        updates.imageDescription = input.imageDescription.trim();
      }
      if (input.status !== undefined) {
        if (!statuses.includes(input.status)) return response.status(400).json({ error: 'Choose a valid submission status.' });
        if (input.status !== existing.status && !transitions[existing.status].includes(input.status)) {
          return response.status(409).json({ error: `A ${existing.status} submission cannot be changed to ${input.status}.` });
        }
        updates.status = input.status;
        updates.publishedAt = input.status === 'Published'
          ? existing.publishedAt || new Date().toISOString()
          : null;
      }
      if (!Object.keys(updates).length) return response.status(400).json({ error: 'Provide a title, description, or status to update.' });
      updates.updatedAt = new Date().toISOString();
      const submission = await updateCraftSubmission(id, updates);
      if (!submission) return response.status(404).json({ error: 'Submission not found.' });
      return response.status(200).json({ submission });
    }

    if (request.method === 'DELETE') {
      const { id } = request.body || {};
      if (!validId(id)) return response.status(400).json({ error: 'A valid submission ID is required.' });
      const deleted = await removeCraftSubmission(id);
      if (!deleted) return response.status(404).json({ error: 'Submission not found.' });
      let cleanupWarning = '';
      try {
        await deleteCraftSubmissionImage(deleted);
      } catch (error) {
        console.error('Craft Together image cleanup error:', error.message);
        cleanupWarning = 'Submission deleted, but its stored image could not be removed.';
      }
      return response.status(200).json({ deleted: true, cleanupWarning });
    }

    response.setHeader('Allow', 'GET, PATCH, DELETE');
    return response.status(405).json({ error: 'Method not allowed.' });
  } catch (error) {
    console.error('Admin Craft Together API error:', error.message);
    return response.status(503).json({ error: error.message || 'Craft Together submission management is unavailable.' });
  }
}
