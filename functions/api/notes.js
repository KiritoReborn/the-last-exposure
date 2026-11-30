import { formatNote } from '../../public/note-presets.js';

const recentPosts = new Map();
const minute = 60;
const maxBody = 512;
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (value, status = 200, extra) => Response.json(value, { status, headers: { ...headers, ...extra } });

async function readPreset(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') ?? '')) return null;
  if (!request.body || Number(request.headers.get('Content-Length')) > maxBody) return null;
  const reader = request.body.getReader();
  const data = new Uint8Array(maxBody);
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) return JSON.parse(new TextDecoder().decode(data.subarray(0, length)));
    if (length + value.byteLength > maxBody) {
      void reader.cancel().catch(() => {});
      return null;
    }
    data.set(value, length);
    length += value.byteLength;
  }
}

export async function rateKey(ip, salt, prefix = 'rate:') {
  const encode = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encode.encode(salt), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, encode.encode(ip));
  return prefix + Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function onRequest({ request, env }) {
  if (!['GET', 'POST'].includes(request.method)) return json({}, 405, { Allow: 'GET, POST' });
  const kv = env.NOTES;
  if (!kv || !env.NOTES_IP_SALT) return json({ shared: false, notes: [] });

  if (request.method === 'GET') {
    try {
      const { keys } = await kv.list({ prefix: 'note:', limit: 20 });
      return json({ shared: true, notes: keys.map(({ metadata }) => metadata).filter(formatNote) });
    } catch { return json({ shared: false, notes: [] }); }
  }

  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return json({}, 403);
  const preset = await readPreset(request).catch(() => null);
  if (!formatNote(preset)) return json({}, 400);
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return json({ shared: false, notes: [] });

  const key = await rateKey(ip, env.NOTES_IP_SALT);
  const now = Date.now();
  for (const [entry, expires] of recentPosts) {
    if (expires > now) break;
    recentPosts.delete(entry);
  }
  if (recentPosts.has(key)) return json({}, 429, { 'Retry-After': '60' });
  recentPosts.set(key, now + minute * 1000);
  try {
    if (await kv.get(key)) return json({}, 429, { 'Retry-After': '60' });
    await kv.put(key, '1', { expirationTtl: minute });
    // KV lists keys lexicographically. The reversed timestamp puts the newest notes first.
    const order = String(9999999999999 - Date.now()).padStart(13, '0');
    await kv.put(`note:${order}:${crypto.randomUUID()}`, '', { metadata: preset, expirationTtl: 30 * 24 * 60 * 60 });
    return json({ shared: true, note: preset }, 201);
  } catch {
    recentPosts.delete(key);
    return json({ shared: false, notes: [] });
  }
}
