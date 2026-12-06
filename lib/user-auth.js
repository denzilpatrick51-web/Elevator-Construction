import { createHmac, randomBytes, randomUUID, scrypt as callbackScrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const scrypt = promisify(callbackScrypt);
const sessionCookie = 'elevate_user_session';
const sessionDuration = 7 * 24 * 60 * 60;
const dataDirectory = process.env.PROJECT_DATA_DIR || path.join(process.cwd(), '.data');
const usersFile = path.join(dataDirectory, 'users.json');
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
    throw new Error('Configure Supabase project and storage credentials before enabling user accounts in production.');
  }
  return null;
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

async function hashPassword(password) {
  const salt = randomBytes(16);
  const derivedKey = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString('base64url')}$${derivedKey.toString('base64url')}`;
}

async function verifyPassword(password, storedHash) {
  const [algorithm, saltValue, hashValue, extra] = (storedHash || '').split('$');
  if (algorithm !== 'scrypt' || !saltValue || !hashValue || extra) return false;
  try {
    const expected = Buffer.from(hashValue, 'base64url');
    const actual = await scrypt(password, Buffer.from(saltValue, 'base64url'), expected.length);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function fromDatabase(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at,
  };
}

function toDatabase(user) {
  return {
    id: user.id,
    full_name: user.fullName,
    email: user.email,
    password_hash: user.passwordHash,
    role: 'user',
    created_at: user.createdAt,
  };
}

async function readLocalUsers() {
  await mkdir(dataDirectory, { recursive: true });
  try {
    return JSON.parse(await readFile(usersFile, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function mutateLocalUsers(mutator) {
  const operation = localMutationQueue.then(async () => {
    const users = await readLocalUsers();
    const result = await mutator(users);
    const temporaryFile = `${usersFile}.${randomUUID()}.tmp`;
    await writeFile(temporaryFile, JSON.stringify(users, null, 2), 'utf8');
    await rename(temporaryFile, usersFile);
    return result;
  });
  localMutationQueue = operation.catch(() => {});
  return operation;
}

export async function createUser({ fullName, email, password }) {
  const normalizedEmail = normalizeEmail(email);
  const passwordHash = await hashPassword(password);
  const user = {
    id: randomUUID(),
    fullName,
    email: normalizedEmail,
    passwordHash,
    role: 'user',
    createdAt: new Date().toISOString(),
  };
  const supabase = getSupabase();
  if (!supabase) {
    return mutateLocalUsers((users) => {
      if (users.some((item) => item.email === normalizedEmail)) return null;
      users.push(user);
      return user;
    });
  }

  const { data, error } = await supabase.from('users').insert(toDatabase(user)).select().single();
  if (error?.code === '23505') return null;
  if (error) throw new Error(`Unable to create account: ${error.message}`);
  return fromDatabase(data);
}

export async function getUserByEmail(email) {
  const normalizedEmail = normalizeEmail(email);
  const supabase = getSupabase();
  if (!supabase) return (await readLocalUsers()).find((user) => user.email === normalizedEmail) || null;
  const { data, error } = await supabase.from('users').select('*').eq('email', normalizedEmail).maybeSingle();
  if (error) throw new Error(`Unable to look up account: ${error.message}`);
  return data ? fromDatabase(data) : null;
}

export async function getUserById(id) {
  const supabase = getSupabase();
  if (!supabase) return (await readLocalUsers()).find((user) => user.id === id && user.role === 'user') || null;
  const { data, error } = await supabase.from('users').select('*').eq('id', id).eq('role', 'user').maybeSingle();
  if (error) throw new Error(`Unable to load account: ${error.message}`);
  return data ? fromDatabase(data) : null;
}

export async function authenticateUser(email, password) {
  const user = await getUserByEmail(email);
  if (!user || user.role !== 'user' || !(await verifyPassword(password, user.passwordHash))) return null;
  return user;
}

function sessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('Configure ADMIN_SESSION_SECRET with at least 32 characters to enable user sessions.');
  return secret;
}

export function createUserSessionCookie(userId) {
  const payload = Buffer.from(JSON.stringify({
    role: 'user',
    userId,
    expires: Math.floor(Date.now() / 1000) + sessionDuration,
  })).toString('base64url');
  const signature = createHmac('sha256', sessionSecret()).update(payload).digest('base64url');
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${sessionCookie}=${payload}.${signature}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${sessionDuration}${secure}`;
}

export function clearUserSessionCookie() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${sessionCookie}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`;
}

export function readUserSession(request) {
  const token = request.cookies?.[sessionCookie]
    || (request.headers.cookie || '').split(';').map((part) => part.trim())
      .find((part) => part.startsWith(`${sessionCookie}=`))?.slice(sessionCookie.length + 1);
  if (!token) return null;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return null;
  try {
    const expected = createHmac('sha256', sessionSecret()).update(payload).digest();
    const actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (data.role !== 'user' || !/^[a-f0-9-]{36}$/i.test(data.userId || '')
      || !Number.isInteger(data.expires) || data.expires <= Math.floor(Date.now() / 1000)) return null;
    return { userId: data.userId };
  } catch {
    return null;
  }
}

export async function getAuthenticatedUser(request) {
  const session = readUserSession(request);
  if (!session) return null;
  const user = await getUserById(session.userId);
  if (!user) return null;
  return { id: user.id, fullName: user.fullName, email: user.email, role: 'user' };
}

export async function requireUser(request, response) {
  const user = await getAuthenticatedUser(request);
  if (user) return user;
  response.status(401).json({ error: 'Sign in to access your account.' });
  return null;
}
