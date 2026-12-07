import { isAdminRequest } from '../../lib/admin-auth';
import { deleteProjectMedia, getPortfolioProjects, getProjects, uploadProjectMedia } from '../../lib/project-store';
import { portfolioCategories } from '../../lib/portfolio';
import { serviceNames } from '../../lib/services';

export const config = { api: { bodyParser: false } };

const mediaTypes = {
  'image/jpeg': { extension: '.jpg', maximum: 15 * 1024 * 1024, kind: 'image' },
  'image/png': { extension: '.png', maximum: 15 * 1024 * 1024, kind: 'image' },
  'image/webp': { extension: '.webp', maximum: 15 * 1024 * 1024, kind: 'image' },
  'video/mp4': { extension: '.mp4', maximum: 100 * 1024 * 1024, kind: 'video' },
  'video/webm': { extension: '.webm', maximum: 100 * 1024 * 1024, kind: 'video' },
};

async function readRequest(request, maximum) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maximum) throw new Error('The selected file is too large.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function validSignature(buffer, contentType) {
  if (contentType === 'image/jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (contentType === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (contentType === 'image/webp') return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  if (contentType === 'video/mp4') return buffer.toString('ascii', 4, 8) === 'ftyp';
  if (contentType === 'video/webm') return buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  return false;
}

function detectMediaType(buffer) {
  return Object.entries(mediaTypes).find(([contentType]) => validSignature(buffer, contentType)) || [];
}

function isAdmin(request, response) {
  if (isAdminRequest(request)) return true;
  response.status(401).json({ error: 'Administrator sign-in is required.' });
  return false;
}

export default async function handler(request, response) {
  try {
    if (!isAdmin(request, response)) return;

    if (request.method === 'POST') {
      const contentType = (request.headers['content-type'] || '').split(';')[0].toLowerCase();
      const mediaType = mediaTypes[contentType];
      const kind = request.headers['x-upload-kind'];
      const projectId = request.headers['x-project-id'];
      const service = request.headers['x-project-service'];
      const portfolioCategory = request.headers['x-project-category'];
      if (!mediaType || kind !== mediaType.kind) return response.status(415).json({ error: 'Choose a supported JPG, PNG, WebP, MP4, or WebM file.' });
      const isPortfolioUpload = portfolioCategories.includes(portfolioCategory);
      if (!/^[a-f0-9-]{36}$/i.test(projectId || '') || (!isPortfolioUpload && !serviceNames.includes(service))) {
        return response.status(400).json({ error: 'A valid project and category are required for uploads.' });
      }

      const buffer = await readRequest(request, mediaType.maximum);
      const [detectedContentType, detectedMediaType] = detectMediaType(buffer);
      if (!detectedMediaType || detectedMediaType.kind !== kind) {
        return response.status(415).json({ error: 'This file is not a supported image or video. Choose a valid JPG, PNG, WebP, MP4, or WebM file.' });
      }
      const media = await uploadProjectMedia({
        buffer,
        contentType: detectedContentType,
        extension: detectedMediaType.extension,
        projectId,
        service,
        portfolioCategory: isPortfolioUpload ? portfolioCategory : undefined,
      });
      return response.status(201).json(media);
    }

    if (request.method === 'DELETE') {
      const body = JSON.parse((await readRequest(request, 64 * 1024)).toString('utf8') || '{}');
      const urls = Array.isArray(body.urls) ? body.urls.filter((url) => typeof url === 'string') : [];
      const [projects, portfolioProjects] = await Promise.all([getProjects(), getPortfolioProjects()]);
      const inUse = new Set([...projects, ...portfolioProjects].flatMap((project) => [...project.images, project.video].filter(Boolean)));
      await deleteProjectMedia([...new Set(urls.filter((url) => !inUse.has(url)))]);
      return response.status(200).json({ deleted: true });
    }

    response.setHeader('Allow', 'POST, DELETE');
    return response.status(405).json({ error: 'Method not allowed.' });
  } catch (error) {
    const status = error.message === 'The selected file is too large.' ? 413 : 503;
    return response.status(status).json({ error: error.message || 'Project media storage is unavailable.' });
  }
}