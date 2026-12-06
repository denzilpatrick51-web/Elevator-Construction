import { randomUUID } from 'node:crypto';
import { createContactSubmission } from '../../lib/contact-submissions';

const validEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Method not allowed.' });
  }

  const input = request.body || {};
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
  const message = typeof input.message === 'string' ? input.message.trim() : '';
  const sendChannel = input.sendChannel;

  if (!name || name.length > 160) return response.status(400).json({ error: 'Enter your name (up to 160 characters).' });
  if (!validEmail(email) || email.length > 254) return response.status(400).json({ error: 'Enter a valid email address.' });
  if (!phone || phone.length > 40) return response.status(400).json({ error: 'Enter your phone number (up to 40 characters).' });
  if (!message || message.length > 5000) return response.status(400).json({ error: 'Project details are required (up to 5,000 characters).' });
  if (!['whatsapp', 'email'].includes(sendChannel)) return response.status(400).json({ error: 'Choose WhatsApp or email as the delivery method.' });

  const submission = {
    id: randomUUID(),
    name,
    email,
    phone,
    message,
    sendChannel,
    createdAt: new Date().toISOString(),
  };

  try {
    await createContactSubmission(submission);
    return response.status(201).json({ message: 'Your enquiry has been received.', submission: { id: submission.id } });
  } catch (error) {
    console.error('Contact enquiry API error:', error.message);
    return response.status(202).json({
      message: 'Your enquiry could not be stored, but it is ready to send.',
      storageWarning: error.message || 'Contact enquiry storage is unavailable.',
      submission: { id: submission.id },
    });
  }
}
