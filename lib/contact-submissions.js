import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const tableName = 'contact_submissions';
const dataDirectory = process.env.PROJECT_DATA_DIR || path.join(process.cwd(), '.data');
const submissionsFile = path.join(dataDirectory, 'contact-submissions.json');
let localMutationQueue = Promise.resolve();

function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && serviceKey) {
    return createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Configure Supabase project and storage credentials before accepting contact enquiries.');
  }
  return null;
}

function fromDatabase(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    message: row.message,
    sendChannel: row.send_channel,
    createdAt: row.created_at,
  };
}

function toDatabase(submission) {
  return {
    id: submission.id,
    name: submission.name,
    email: submission.email,
    phone: submission.phone,
    message: submission.message,
    send_channel: submission.sendChannel,
    created_at: submission.createdAt,
  };
}

async function readLocalSubmissions() {
  await mkdir(dataDirectory, { recursive: true });
  try {
    return JSON.parse(await readFile(submissionsFile, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function mutateLocalSubmissions(mutator) {
  const operation = localMutationQueue.then(async () => {
    const submissions = await readLocalSubmissions();
    const result = await mutator(submissions);
    const temporaryFile = `${submissionsFile}.${randomUUID()}.tmp`;
    await writeFile(temporaryFile, JSON.stringify(submissions, null, 2), 'utf8');
    await rename(temporaryFile, submissionsFile);
    return result;
  });
  localMutationQueue = operation.catch(() => {});
  return operation;
}

export async function getContactSubmissions() {
  const supabase = getSupabase();
  if (!supabase) return (await readLocalSubmissions()).sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt));

  const { data, error } = await supabase.from(tableName).select('*').order('created_at', { ascending: false });
  if (error) throw new Error(`Unable to load contact enquiries: ${error.message}`);
  return (data || []).map(fromDatabase);
}

export async function createContactSubmission(submission) {
  const supabase = getSupabase();
  if (!supabase) {
    return mutateLocalSubmissions((submissions) => {
      submissions.unshift(submission);
      return submission;
    });
  }

  const { data, error } = await supabase.from(tableName).insert(toDatabase(submission)).select().single();
  if (error) throw new Error(`Unable to save contact enquiry: ${error.message}`);
  return fromDatabase(data);
}

export async function removeContactSubmission(id) {
  const supabase = getSupabase();
  if (!supabase) {
    return mutateLocalSubmissions((submissions) => {
      const index = submissions.findIndex((submission) => submission.id === id);
      if (index === -1) return null;
      return submissions.splice(index, 1)[0];
    });
  }

  const { data, error } = await supabase.from(tableName).delete().eq('id', id).select().maybeSingle();
  if (error) throw new Error(`Unable to delete contact enquiry: ${error.message}`);
  return data ? fromDatabase(data) : null;
}
