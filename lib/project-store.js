import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { serviceCatalog, serviceSlug } from './services';
import { portfolioCategorySlug } from './portfolio';

const tableName = process.env.SUPABASE_PROJECTS_TABLE || 'service_projects';
const bucketName = process.env.SUPABASE_STORAGE_BUCKET || 'project-media';
const dataDirectory = process.env.PROJECT_DATA_DIR || path.join(process.cwd(), '.data');
const projectsFile = path.join(dataDirectory, 'projects.json');
const portfolioProjectsFile = path.join(dataDirectory, 'portfolio-projects.json');
let localMutationQueue = Promise.resolve();

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && serviceKey) return { url, serviceKey };
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Configure Supabase project and storage credentials before using project management in production.');
  }
  return null;
}

function getSupabase() {
  const config = getSupabaseConfig();
  if (!config) return null;
  return createClient(config.url, config.serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function fromDatabase(row) {
  return {
    id: row.id,
    service: row.service,
    title: row.title,
    shortDescription: row.short_description,
    description: row.description,
    location: row.location || '',
    year: row.year || '',
    clientType: row.client_type || '',
    images: row.images || [],
    video: row.video || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toDatabase(project) {
  return {
    id: project.id,
    service: project.service,
    title: project.title,
    short_description: project.shortDescription,
    description: project.description,
    location: project.location,
    year: project.year,
    client_type: project.clientType,
    images: project.images,
    video: project.video || null,
    created_at: project.createdAt,
    updated_at: project.updatedAt,
  };
}

function fromPortfolioDatabase(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    shortDescription: row.short_description,
    description: row.description,
    location: row.location || '',
    year: row.year || '',
    images: row.images || [],
    video: row.video || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toPortfolioDatabase(project) {
  return {
    id: project.id,
    title: project.title,
    category: project.category,
    short_description: project.shortDescription,
    description: project.description,
    location: project.location,
    year: project.year,
    images: project.images,
    video: project.video || null,
    created_at: project.createdAt,
    updated_at: project.updatedAt,
  };
}

async function readLocalProjects() {
  await mkdir(dataDirectory, { recursive: true });
  try {
    return JSON.parse(await readFile(projectsFile, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function mutateLocalProjects(mutator) {
  const operation = localMutationQueue.then(async () => {
    const projects = await readLocalProjects();
    const result = await mutator(projects);
    const temporaryFile = `${projectsFile}.${randomUUID()}.tmp`;
    await writeFile(temporaryFile, JSON.stringify(projects, null, 2), 'utf8');
    await rename(temporaryFile, projectsFile);
    return result;
  });
  localMutationQueue = operation.catch(() => {});
  return operation;
}

async function readLocalPortfolioProjects() {
  await mkdir(dataDirectory, { recursive: true });
  try {
    return JSON.parse(await readFile(portfolioProjectsFile, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function mutateLocalPortfolioProjects(mutator) {
  const operation = localMutationQueue.then(async () => {
    const projects = await readLocalPortfolioProjects();
    const result = await mutator(projects);
    const temporaryFile = `${portfolioProjectsFile}.${randomUUID()}.tmp`;
    await writeFile(temporaryFile, JSON.stringify(projects, null, 2), 'utf8');
    await rename(temporaryFile, portfolioProjectsFile);
    return result;
  });
  localMutationQueue = operation.catch(() => {});
  return operation;
}

export async function getProjects() {
  const supabase = getSupabase();
  if (!supabase) return readLocalProjects();

  const { data, error } = await supabase.from(tableName).select('*').order('created_at', { ascending: false });
  if (error) throw new Error(`Unable to load projects: ${error.message}`);
  return (data || []).map(fromDatabase);
}

export async function getPortfolioProjects() {
  const supabase = getSupabase();
  if (!supabase) return readLocalPortfolioProjects();

  const { data, error } = await supabase.from('portfolio_projects').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(`Unable to load portfolio projects: ${error.message}`);
  return (data || []).map(fromPortfolioDatabase);
}

export async function saveProject(project) {
  const supabase = getSupabase();
  if (!supabase) {
    return mutateLocalProjects((projects) => {
      const index = projects.findIndex((item) => item.id === project.id);
      if (index === -1) projects.unshift(project);
      else projects[index] = project;
      return project;
    });
  }

  const { data, error } = await supabase.from(tableName).upsert(toDatabase(project), { onConflict: 'id' }).select().single();
  if (error) throw new Error(`Unable to save project: ${error.message}`);
  return fromDatabase(data);
}

export async function savePortfolioProject(project) {
  const supabase = getSupabase();
  if (!supabase) {
    return mutateLocalPortfolioProjects((projects) => {
      const index = projects.findIndex((item) => item.id === project.id);
      if (index === -1) projects.unshift(project);
      else projects[index] = project;
      return project;
    });
  }

  const { data, error } = await supabase.from('portfolio_projects').upsert(toPortfolioDatabase(project), { onConflict: 'id' }).select().single();
  if (error) throw new Error(`Unable to save portfolio project: ${error.message}`);
  return fromPortfolioDatabase(data);
}

export async function removeProject(id) {
  const supabase = getSupabase();
  if (!supabase) {
    return mutateLocalProjects((projects) => {
      const index = projects.findIndex((project) => project.id === id);
      if (index === -1) return null;
      return projects.splice(index, 1)[0];
    });
  }

  const { data, error } = await supabase.from(tableName).delete().eq('id', id).select().maybeSingle();
  if (error) throw new Error(`Unable to delete project: ${error.message}`);
  return data ? fromDatabase(data) : null;
}

export async function removePortfolioProject(id) {
  const supabase = getSupabase();
  if (!supabase) {
    return mutateLocalPortfolioProjects((projects) => {
      const index = projects.findIndex((project) => project.id === id);
      if (index === -1) return null;
      return projects.splice(index, 1)[0];
    });
  }

  const { data, error } = await supabase.from('portfolio_projects').delete().eq('id', id).select().maybeSingle();
  if (error) throw new Error(`Unable to delete portfolio project: ${error.message}`);
  return data ? fromPortfolioDatabase(data) : null;
}

export async function uploadProjectMedia({ buffer, contentType, extension, projectId, service, portfolioCategory }) {
  const supabase = getSupabase();
  const filename = `${randomUUID()}${extension}`;
  const categoryPath = portfolioCategorySlug(portfolioCategory);
  const servicePath = categoryPath ? `portfolio/${categoryPath}` : serviceSlug(service);
  if (!servicePath) throw new Error('Choose a valid project service or portfolio category.');

  if (!supabase) {
    const projectDirectory = path.join(dataDirectory, 'uploads', ...servicePath.split('/'), projectId);
    await mkdir(projectDirectory, { recursive: true });
    await writeFile(path.join(projectDirectory, filename), buffer, { flag: 'wx' });
    return { url: `/api/project-media/${servicePath}/${projectId}/${filename}` };
  }

  const objectPath = `${servicePath}/${projectId}/${filename}`;
  const { error } = await supabase.storage.from(bucketName).upload(objectPath, buffer, {
    contentType,
    cacheControl: '31536000',
    upsert: false,
  });
  if (error) throw new Error(`Unable to upload project media: ${error.message}`);

  const { data } = supabase.storage.from(bucketName).getPublicUrl(objectPath);
  return { url: data.publicUrl };
}

export async function deleteProjectMedia(urls) {
  const supabase = getSupabase();
  if (!supabase) {
    await Promise.all(urls.map(async (mediaUrl) => {
      const match = mediaUrl.match(/^\/api\/project-media\/(portfolio\/(?:interiors|commercial|renovation)|[a-z0-9-]+)\/([a-f0-9-]{36})\/([a-f0-9-]{36}\.(?:jpg|jpeg|png|webp|mp4|webm))$/i);
      if (!match) return;
      const filePath = path.join(dataDirectory, 'uploads', ...match[1].split('/'), match[2], match[3]);
      try {
        await unlink(filePath);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }));
    return;
  }

  const paths = urls.flatMap((mediaUrl) => {
    try {
      const pathname = new URL(mediaUrl).pathname;
      const marker = '/object/public/';
      const markerIndex = pathname.indexOf(marker);
      if (markerIndex === -1) return [];
      const [bucket, ...parts] = decodeURIComponent(pathname.slice(markerIndex + marker.length)).split('/');
      return bucket === bucketName && parts.length ? [parts.join('/')] : [];
    } catch {
      return [];
    }
  });
  if (!paths.length) return;

  const { error } = await supabase.storage.from(bucketName).remove(paths);
  if (error) throw new Error(`Unable to remove unused project media: ${error.message}`);
}

export async function readLocalProjectMedia(mediaPath, projectId, filename) {
  if (getSupabase()) return null;
  const isPortfolioPath = /^portfolio\/(?:interiors|commercial|renovation)$/i.test(mediaPath);
  if ((!isPortfolioPath && !serviceCatalog.some((service) => service.slug === mediaPath || service.legacySlugs?.includes(mediaPath))) || !/^[a-f0-9-]{36}$/i.test(projectId) || !/^[a-f0-9-]{36}\.(?:jpg|jpeg|png|webp|mp4|webm)$/i.test(filename)) return null;
  const filePath = path.join(dataDirectory, 'uploads', ...mediaPath.split('/'), projectId, filename);
  try {
    return await readFile(filePath);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

export function localMediaType(filename) {
  const extension = path.extname(filename).toLowerCase();
  return {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
  }[extension] || 'application/octet-stream';
}