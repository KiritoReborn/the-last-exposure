import { rateKey } from './notes.js';

const maxBody = 1024;
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (value, status = 200) => Response.json(value, { status, headers });

// Keep only a same-origin path: no query strings, fragments or foreign sites in storage.
function cleanPath(value, origin) {
  if (typeof value !== 'string' || value.length > 512) return null;
  try {
    const url = new URL(value, origin);
    return url.origin === origin ? url.pathname.slice(0, 256) : null;
  } catch { return null; }
}

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return Response.json({}, { status: 405, headers: { ...headers, Allow: 'POST' } });
  const { origin } = new URL(request.url);
  const sender = request.headers.get('Origin');
  if (sender && sender !== origin) return json({}, 403);
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') ?? '')) return json({}, 415);
  const text = await request.text().catch(() => '');
  if (!text || text.length > maxBody) return json({}, 400);
  let body;
  try { body = JSON.parse(text); } catch { return json({}, 400); }
  const path = typeof body?.path === 'string' && body.path.startsWith('/') ? cleanPath(body.path, origin) : null;
  if (!path || path.startsWith('/api/')) return json({}, 400);
  const referrer = body.referrer ? cleanPath(body.referrer, origin) : '';
  if (referrer === null && body.referrer && !URL.canParse(body.referrer)) return json({}, 400);

  const kv = env.NOTES;
  const ip = request.headers.get('CF-Connecting-IP');
  if (!kv || !env.NOTES_IP_SALT || !ip) return json({ stored: false }, 503);
  try {
    const key = await rateKey(ip, env.NOTES_IP_SALT, 'report-rate:');
    if (await kv.get(key)) return json({}, 429);
    await kv.put(key, '1', { expirationTtl: 60 });
    const order = String(9999999999999 - Date.now()).padStart(13, '0');
    await kv.put(`report:${order}:${crypto.randomUUID()}`, '', {
      metadata: { path, referrer: referrer ?? 'external', at: new Date().toISOString().slice(0, 10) },
      expirationTtl: 30 * 24 * 60 * 60,
    });
    return json({ stored: true }, 201);
  } catch {
    return json({ stored: false }, 503);
  }
}
