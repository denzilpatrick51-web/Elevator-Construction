import { randomUUID } from 'node:crypto';
import { isAdminRequest } from '../../lib/admin-auth';
import { getPortfolioProjects, getProjects, removeProject, saveProject, deleteProjectMedia } from '../../lib/project-store';
import { serviceNames } from '../../lib/services';

const isValidId = (id) => typeof id === 'string' && /^[a-f0-9-]{36}$/i.test(id);

function validateProject(input, existing) {
  if (!serviceNames.includes(input.service)) return 'Choose a valid service category.';
  if (typeof input.title !== 'string' || !input.title.trim()) return 'Project title is required.';
  if (typeof input.shortDescription !== 'string' || !input.shortDescription.trim()) return 'A short description is required.';
  if (typeof input.description !== 'string' || !input.description.trim()) return 'Project details are required.';
  if (!Array.isArray(input.images) || input.images.length === 0 || input.images.some((image) => typeof image !== 'string' || !/^https:\/\//i.test(image) && !image.startsWith('/api/project-media/'))) return 'Add at least one valid project image.';
  if (input.video && typeof input.video !== 'string') return 'Project video is invalid.';
  if (input.video && !/^https:\/\//i.test(input.video) && !input.video.startsWith('/api/project-media/')) return 'Project video must use HTTPS or be an uploaded project file.';
  if (input.images.length > 30) return 'A project can have up to 30 images.';

  const now = new Date().toISOString();
  return {
    id: input.id || randomUUID(),
    service: input.service,
    title: input.title.trim().slice(0, 160),
    shortDescription: input.shortDescription.trim().slice(0, 300),
    description: input.description.trim().slice(0, 10000),
    location: typeof input.location === 'string' ? input.location.trim().slice(0, 160) : '',
    year: typeof input.year === 'string' ? input.year.trim().slice(0, 4) : '',
    clientType: typeof input.clientType === 'string' ? input.clientType.trim().slice(0, 160) : '',
    images: input.images,
    video: input.video || '',
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
}

async function removeUnusedMedia(candidates) {
  if (!candidates.length) return;
  const [projects, portfolioProjects] = await Promise.all([getProjects(), getPortfolioProjects()]);
  const inUse = new Set([...projects, ...portfolioProjects].flatMap((project) => [...project.images, project.video].filter(Boolean)));
  await deleteProjectMedia([...new Set(candidates.filter((url) => !inUse.has(url)))]);
}

function requireAdmin(request, response) {
  if (isAdminRequest(request)) return true;
  response.status(401).json({ error: 'Administrator sign-in is required.' });
  return false;
}

export default async function handler(request, response) {
  try {
    if (request.method === 'GET') {
      return response.status(200).json({ projects: await getProjects() });
    }

    if (!['POST', 'PUT', 'DELETE'].includes(request.method)) {
      response.setHeader('Allow', 'GET, POST, PUT, DELETE');
      return response.status(405).json({ error: 'Method not allowed.' });
    }
    if (!requireAdmin(request, response)) return;

    if (request.method === 'DELETE') {
      const { id } = request.body || {};
      if (!isValidId(id)) return response.status(400).json({ error: 'A valid project ID is required.' });
      const deleted = await removeProject(id);
      if (!deleted) return response.status(404).json({ error: 'Project not found.' });
      let cleanupWarning = '';
      try {
        await removeUnusedMedia([...deleted.images, deleted.video].filter(Boolean));
      } catch {
        cleanupWarning = 'Project deleted, but some unused media could not be removed.';
      }
      return response.status(200).json({ project: deleted, cleanupWarning });
    }

    const input = request.body || {};
    if (request.method === 'PUT' && !isValidId(input.id)) {
      return response.status(400).json({ error: 'A valid project ID is required.' });
    }
    if (input.id !== undefined && !isValidId(input.id)) return response.status(400).json({ error: 'A valid project ID is required.' });
    const existingProjects = await getProjects();
    const existing = existingProjects.find((project) => project.id === input.id);
    if (request.method === 'PUT' && !existing) return response.status(404).json({ error: 'Project not found.' });
    if (request.method === 'POST' && existing) return response.status(409).json({ error: 'A project with that ID already exists.' });

    const project = validateProject(input, existing);
    if (typeof project === 'string') return response.status(400).json({ error: project });
    const saved = await saveProject(project);
    let cleanupWarning = '';
    if (existing) {
      try {
        const currentMedia = new Set([...saved.images, saved.video].filter(Boolean));
        await removeUnusedMedia([...existing.images, existing.video].filter((url) => url && !currentMedia.has(url)));
      } catch {
        cleanupWarning = 'Project saved, but some unused media could not be removed.';
      }
    }
    return response.status(request.method === 'POST' ? 201 : 200).json({ project: saved, cleanupWarning });
  } catch (error) {
    const details = error instanceof Error ? error.message : 'Unknown project storage error.';
    console.error('Project API error:', details.slice(0, 500));
    return response.status(503).json({ error: 'Projects are temporarily unavailable.' });
  }
}