import { del, list, put } from '@vercel/blob';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const ROOT = 'strategy-plan/';
const DEFAULT_PASSWORD_HASH = '94949b785f55f6f61a2925af5da2fe19f58f05944c8393006da1a58d2ba0ba5d';
const SESSION_SECONDS = 60 * 60 * 24 * 7;

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
}

function safePath(value: unknown) {
  if (typeof value !== 'string' || value.length > 180 || !/^[a-zA-Z0-9/_-]+$/.test(value)) return null;
  return value;
}

async function findBlob(path: string) {
  const pathname = `${ROOT}${path}.json`;
  const result = await list({ prefix: pathname, limit: 1000 });
  return result.blobs.find((blob) => blob.pathname === pathname);
}

async function readBlob(path: string) {
  const blob = await findBlob(path);
  if (!blob) return { exists: false, data: null };
  return readBlobUrl(blob.url);
}

async function readBlobUrl(url: string) {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error('No se pudo leer el registro de Blob.');
  return { exists: true, data: await response.json() };
}

function sessionToken() {
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const signature = createHmac('sha256', process.env.BLOB_READ_WRITE_TOKEN || '').update(String(expires)).digest('base64url');
  return `${expires}.${signature}`;
}

function hasValidSession(request: Request) {
  const token = request.headers.get('cookie')?.split(';').map((part) => part.trim()).find((part) => part.startsWith('plan_session='))?.slice('plan_session='.length);
  if (!token) return false;
  const [expires, signature] = token.split('.');
  const expiry = Number(expires);
  if (!Number.isSafeInteger(expiry) || expiry < Math.floor(Date.now() / 1000) || !signature) return false;
  const expected = createHmac('sha256', process.env.BLOB_READ_WRITE_TOKEN || '').update(String(expiry)).digest('base64url');
  const actualBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

function withSessionCookie(response: Response) {
  const headers = new Headers(response.headers);
  headers.append('set-cookie', `plan_session=${sessionToken()}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=${SESSION_SECONDS}`);
  return new Response(response.body, { status: response.status, headers });
}

export default {
  async fetch(request: Request) {
  try {
    if (request.method === 'POST') {
      const { action, password } = await request.json();
      if (action !== 'login' || typeof password !== 'string') return json({ error: 'Solicitud inválida.' }, 400);
      const auth = await readBlob('config/auth');
      const passwordHash = createHash('sha256').update(password).digest('hex');
      if (!auth.exists || auth.data?.version !== 1 || passwordHash !== auth.data?.ph) return json({ error: 'Contraseña incorrecta.' }, 401);
      return withSessionCookie(json({ ok: true }));
    }

    if (request.method === 'GET') {
      const path = new URL(request.url).searchParams.get('path');
      if (path !== null) {
        const validPath = safePath(path);
        if (!validPath) return json({ error: 'Ruta inválida.' }, 400);
        const result = await readBlob(validPath);
        if (validPath === 'config/auth') return json({ exists: result.exists, data: null });
        return json(result);
      }

      const prefix = new URL(request.url).searchParams.get('prefix');
      const validPrefix = safePath(prefix);
      if (!validPrefix) return json({ error: 'Prefijo inválido.' }, 400);
      const result = await list({ prefix: `${ROOT}${validPrefix}`, limit: 1000 });
      const docs = await Promise.all(result.blobs.filter((blob) => blob.pathname.endsWith('.json')).map(async (blob) => {
        const path = blob.pathname.slice(ROOT.length).replace(/\.json$/, '');
        return { path, ...(await readBlobUrl(blob.url)) };
      }));
      return json({ docs });
    }

    if (request.method === 'PUT') {
      const { path, data } = await request.json();
      const validPath = safePath(path);
      if (!validPath || data === undefined) return json({ error: 'Ruta o datos inválidos.' }, 400);
      const currentAuth = await readBlob('config/auth');
      const initialAuthWrite = !currentAuth.exists && validPath === 'config/auth' && data.ph === DEFAULT_PASSWORD_HASH && data.version === 1;
      if (!initialAuthWrite && !hasValidSession(request)) return json({ error: 'Inicia sesión para editar el plan.' }, 401);
      await put(`${ROOT}${validPath}.json`, JSON.stringify(data), {
        access: 'public', addRandomSuffix: false, allowOverwrite: true,
        contentType: 'application/json',
      });
      const response = json({ ok: true });
      return initialAuthWrite ? withSessionCookie(response) : response;
    }

    if (request.method === 'DELETE') {
      const { path } = await request.json();
      const validPath = safePath(path);
      if (!validPath) return json({ error: 'Ruta inválida.' }, 400);
      if (!hasValidSession(request)) return json({ error: 'Inicia sesión para editar el plan.' }, 401);
      const blob = await findBlob(validPath);
      if (blob) await del(blob.url);
      return json({ ok: true });
    }

    return json({ error: 'Método no permitido.' }, 405);
  } catch (error) {
    console.error('Vercel Blob data API error:', error);
    return json({ error: 'No se pudo completar la operación de almacenamiento.' }, 500);
  }
  }
};
