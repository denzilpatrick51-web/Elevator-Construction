import { localMediaType, readLocalProjectMedia } from '../../../lib/project-store';

export default async function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).end();
  }

  const mediaPath = request.query.mediaPath || [];
  const isPortfolioPath = mediaPath[0] === 'portfolio';
  const [scope, categoryOrId, idOrFilename, filename, extra] = isPortfolioPath
    ? mediaPath
    : [mediaPath[0], null, mediaPath[1], mediaPath[2], mediaPath[3]];
  const storedPath = isPortfolioPath ? `${scope}/${categoryOrId}` : scope;
  const projectId = isPortfolioPath ? idOrFilename : idOrFilename;
  const mediaFilename = isPortfolioPath ? filename : mediaPath[2];
  if (!storedPath || !projectId || !mediaFilename || extra) return response.status(404).end();

  try {
    const content = await readLocalProjectMedia(storedPath, projectId, mediaFilename);
    if (!content) return response.status(404).end();
    response.setHeader('Content-Type', localMediaType(mediaFilename));
    response.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return response.status(200).send(content);
  } catch {
    return response.status(503).end();
  }
}