import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const tableName = 'craft_together_submissions';
const bucketName = process.env.CRAFT_SUBMISSIONS_BUCKET || 'craft-submissions';
const dataDirectory = process.env.PROJECT_DATA_DIR || path.join(process.cwd(), '.data');
const submissionsFile = path.join(dataDirectory, 'craft-submissions.json');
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
    throw new Error('Configure Supabase project and storage credentials before using Craft Together submissions in production.');
  }
  return null;
}

function fromDatabase(row) {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    userEmail: row.user_email,
    imageUrl: row.image_url,
    storagePath: row.storage_path,
    contentType: row.content_type,
    imageTitle: row.image_title,
    imageDescription: row.image_description,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
  };
}

function toDatabase(submission) {
  return {
    id: submission.id,
    user_id: submission.userId || null,
    user_name: submission.userName,
    user_email: submission.userEmail,
    image_url: submission.imageUrl,
    storage_path: submission.storagePath,
    content_type: submission.contentType,
    image_title: submission.imageTitle,
    image_description: submission.imageDescription,
    status: submission.status,
    created_at: submission.createdAt,
    updated_at: submission.updatedAt,
    published_at: submission.publishedAt,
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

export async function getCraftSubmissions() {
  const supabase = getSupabase();
  if (!supabase) return readLocalSubmissions();
  const { data, error } = await supabase.from(tableName).select('*').order('created_at', { ascending: false });
  if (error) throw new Error(`Unable to load Craft Together submissions: ${error.message}`);
  return (data || []).map(fromDatabase);
}

export async function getCraftSubmission(id) {
  const supabase = getSupabase();
  if (!supabase) return (await readLocalSubmissions()).find((submission) => submission.id === id) || null;
  const { data, error } = await supabase.from(tableName).select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(`Unable to load Craft Together submission: ${error.message}`);
  return data ? fromDatabase(data) : null;
}

export async function createCraftSubmission(submission) {
  const supabase = getSupabase();
  if (!supabase) {
    return mutateLocalSubmissions((submissions) => {
      submissions.unshift(submission);
      return submission;
    });
  }
  const { data, error } = await supabase.from(tableName).insert(toDatabase(submission)).select().single();
  if (error) throw new Error(`Unable to save Craft Together submission: ${error.message}`);
  return fromDatabase(data);
}

export async function updateCraftSubmission(id, updates) {
  const supabase = getSupabase();
  if (!supabase) {
    return mutateLocalSubmissions((submissions) => {
      const submission = submissions.find((item) => item.id === id);
      if (!submission) return null;
      Object.assign(submission, updates);
      return submission;
    });
  }

  const current = await getCraftSubmission(id);
  if (!current) return null;
  const updated = { ...current, ...updates, updatedAt: new Date().toISOString() };
  const { data, error } = await supabase.from(tableName).update(toDatabase(updated)).eq('id', id).select().maybeSingle();
  if (error) throw new Error(`Unable to update Craft Together submission: ${error.message}`);
  return data ? fromDatabase(data) : null;
}

export async function removeCraftSubmission(id) {
  const supabase = getSupabase();
  if (!supabase) {
    return mutateLocalSubmissions((submissions) => {
      const index = submissions.findIndex((submission) => submission.id === id);
      if (index === -1) return null;
      return submissions.splice(index, 1)[0];
    });
  }
  const { data, error } = await supabase.from(tableName).delete().eq('id', id).select().maybeSingle();
  if (error) throw new Error(`Unable to delete Craft Together submission: ${error.message}`);
  return data ? fromDatabase(data) : null;
}

export async function uploadCraftSubmissionImage({ id, buffer, contentType, extension }) {
  const storagePath = `${id}/${id}${extension}`;
  const supabase = getSupabase();
  if (!supabase) {
    const directory = path.join(dataDirectory, 'uploads', 'craft-together', id);
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, `${id}${extension}`), buffer, { flag: 'wx' });
  } else {
    const { error } = await supabase.storage.from(bucketName).upload(storagePath, buffer, {
      contentType,
      cacheControl: '0',
      upsert: false,
    });
    if (error) throw new Error(`Unable to upload Craft Together image: ${error.message}`);
  }
  return { storagePath, imageUrl: `/api/craft-submission-media/${id}` };
}

export async function readCraftSubmissionImage(submission) {
  if (!/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.(?:jpg|png|webp)$/i.test(submission.storagePath || '')
    || !submission.storagePath.startsWith(`${submission.id}/`)) return null;

  const supabase = getSupabase();
  if (!supabase) {
    try {
      return await readFile(path.join(dataDirectory, 'uploads', 'craft-together', submission.storagePath));
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      throw error;
    }
  }

  const { data, error } = await supabase.storage.from(bucketName).download(submission.storagePath);
  if (error) throw new Error(`Unable to read Craft Together image: ${error.message}`);
  if (!data) return null;
  return Buffer.from(await data.arrayBuffer());
}

export async function deleteCraftSubmissionImage(submission) {
  if (!/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.(?:jpg|png|webp)$/i.test(submission.storagePath || '')
    || !submission.storagePath.startsWith(`${submission.id}/`)) return;

  const supabase = getSupabase();
  if (!supabase) {
    try {
      await unlink(path.join(dataDirectory, 'uploads', 'craft-together', submission.storagePath));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    return;
  }
  const { error } = await supabase.storage.from(bucketName).remove([submission.storagePath]);
  if (error) throw new Error(`Unable to delete Craft Together image: ${error.message}`);
}
