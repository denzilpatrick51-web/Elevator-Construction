import { randomUUID } from 'node:crypto';
import { createCraftSubmission, getCraftSubmissions, uploadCraftSubmissionImage, deleteCraftSubmissionImage } from '../../lib/craft-submissions';
import { requireUser } from '../../lib/user-auth';

export const config = { api: { bodyParser: false } };

const imageTypes = {
  'image/jpeg': { extension: '.jpg', maximum: 8 * 1024 * 1024 },
  'image/png': { extension: '.png', maximum: 8 * 1024 * 1024 },
  'image/webp': { extension: '.webp', maximum: 8 * 1024 * 1024 },
};

async function readRequest(request, maximum) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maximum) throw new Error('The selected image is too large. Maximum size is 8 MB.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function validSignature(buffer, contentType) {
  if (contentType === 'image/jpeg') return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (contentType === 'image/png') return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (contentType === 'image/webp') return buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  return false;
}

function readField(request, name) {
  const value = request.headers[`x-submission-${name}`];
  if (typeof value !== 'string') return '';
  try {
    return decodeURIComponent(value).trim();
  } catch {
    return '';
  }
}

function publicSubmission(submission) {
  return {
    id: submission.id,
    userName: submission.userName,
    imageUrl: submission.imageUrl,
    imageTitle: submission.imageTitle,
    imageDescription: submission.imageDescription,
    publishedAt: submission.publishedAt,
  };
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  try {
    if (request.method === 'GET') {
      const submissions = await getCraftSubmissions();
      const published = submissions
        .filter((submission) => submission.status === 'Published')
        .sort((left, right) => new Date(right.publishedAt).getTime() - new Date(left.publishedAt).getTime())
        .map(publicSubmission);
      return response.status(200).json({ submissions: published });
    }

    if (request.method !== 'POST') {
      response.setHeader('Allow', 'GET, POST');
      return response.status(405).json({ error: 'Method not allowed.' });
    }
    const user = await requireUser(request, response);
    if (!user) return;

    const contentType = (request.headers['content-type'] || '').split(';')[0].toLowerCase();
    const imageType = imageTypes[contentType];
    if (!imageType) return response.status(415).json({ error: 'Choose a supported JPG, PNG, or WebP image.' });
    const title = readField(request, 'title');
    const description = readField(request, 'description');
    if (!title || title.length > 160) return response.status(400).json({ error: 'Enter an image title (up to 160 characters).' });
    if (!description || description.length > 1200) return response.status(400).json({ error: 'Enter a short description (up to 1,200 characters).' });
    const contentLength = Number(request.headers['content-length'] || 0);
    if (contentLength > imageType.maximum) return response.status(413).json({ error: 'The selected image is too large. Maximum size is 8 MB.' });

    const buffer = await readRequest(request, imageType.maximum);
    if (!buffer.length || !validSignature(buffer, contentType)) {
      return response.status(415).json({ error: 'The file contents do not match a supported image format.' });
    }

    const id = randomUUID();
    const now = new Date().toISOString();
    let media;
    try {
      media = await uploadCraftSubmissionImage({ id, buffer, contentType, extension: imageType.extension });
      const submission = await createCraftSubmission({
        id,
        userId: user.id,
        userName: user.fullName,
        userEmail: user.email,
        imageUrl: media.imageUrl,
        storagePath: media.storagePath,
        contentType,
        imageTitle: title,
        imageDescription: description,
        status: 'Pending',
        createdAt: now,
        updatedAt: now,
        publishedAt: null,
      });
      return response.status(201).json({
        message: 'Your image has been submitted successfully and is waiting for approval.',
        submission: { id: submission.id, status: submission.status },
      });
    } catch (error) {
      if (media) {
        try {
          await deleteCraftSubmissionImage({ id, storagePath: media.storagePath });
        } catch (cleanupError) {
          console.error('Craft Together upload cleanup error:', cleanupError.message);
        }
      }
      throw error;
    }
  } catch (error) {
    const status = error.message.includes('too large') ? 413 : 503;
    console.error('Craft Together submissions API error:', error.message);
    return response.status(status).json({ error: error.message || 'Craft Together submissions are unavailable.' });
  }
}
