import { del, list, put } from '@vercel/blob';

const ROOT = 'strategy-plan/';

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

export default {
  async fetch(request: Request) {
  try {
    if (request.method === 'GET') {
      const path = new URL(request.url).searchParams.get('path');
      if (path !== null) {
        const validPath = safePath(path);
        if (!validPath) return json({ error: 'Ruta inválida.' }, 400);
        return json(await readBlob(validPath));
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
      await put(`${ROOT}${validPath}.json`, JSON.stringify(data), {
        access: 'public', addRandomSuffix: false, allowOverwrite: true,
        contentType: 'application/json',
      });
      return json({ ok: true });
    }

    if (request.method === 'DELETE') {
      const { path } = await request.json();
      const validPath = safePath(path);
      if (!validPath) return json({ error: 'Ruta inválida.' }, 400);
      const blob = await findBlob(validPath);
      if (blob) await del(blob.url);
      return json({ ok: true });
    }

    return json({ error: 'Método no permitido.' }, 405);
  } catch (error) {
    console.error('Vercel Blob data API error:', error);
    return json({ error: 'No se pudo completar la operación de almacenamiento.' }, 500);
  }
};
