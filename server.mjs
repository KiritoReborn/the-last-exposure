import { createServer } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { addressSize, photoIds, sanitizePath } from './public/routes.js';

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.txt': 'text/plain; charset=utf-8',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
};
const escaped = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export async function makeServer() {
  const root = await realpath(fileURLToPath(new URL('./public/', import.meta.url)));
  const fallback = await readFile(resolve(root, '404.html'), 'utf8');

  async function publicFile(pathname) {
    const decoded = decodeURIComponent(pathname);
    if (!decoded.startsWith('/') || /[\\:\x00-\x1f]/.test(decoded) ||
        decoded.split('/').some((part) => /^\.{1,2} *$/.test(part))) {
      throw new Error('Outside the public directory');
    }
    let file = resolve(root, '.' + decoded);
    if ((await stat(file)).isDirectory()) file = resolve(file, 'index.html');
    file = await realpath(file);
    const local = relative(root, file);
    if (local === '..' || local.startsWith('..' + sep) || isAbsolute(local)) {
      throw new Error('Outside the public directory');
    }
    if (!(await stat(file)).isFile()) throw new Error('Not a file');
    return file;
  }

  return createServer(async (req, res) => {
    const end = (status, type, body, extra = {}) => {
      res.writeHead(status, {
        'content-type': type,
        'content-length': Buffer.byteLength(body),
        'x-content-type-options': 'nosniff',
        ...extra,
      });
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return end(405, 'text/plain; charset=utf-8', 'Method not allowed', { allow: 'GET, HEAD' });
    }

    // Read the raw request target. URL normalization would discard traversal segments.
    const [pathname, query] = (req.url ?? '/').split('?', 2);
    const photo = new URLSearchParams(query).get('photo');
    if (pathname === '/prints/' && photoIds.has(photo)) {
      const available = await publicFile(`/prints/photos/${photo}.jpg`).then(() => true, () => false);
      const result = available ? 'available' : 'unavailable';
      return end(200, mime['.txt'], result, {
        'x-exchange-photo': result,
        'cache-control': 'no-store',
      });
    }

    try {
      const file = await publicFile(pathname);
      const body = await readFile(file);
      end(200, mime[extname(file).toLowerCase()] ?? 'application/octet-stream', body);
    } catch {
      const label = sanitizePath(pathname);
      const value = label.replace(/[&<>"']/g, (character) => escaped[character]);
      const size = addressSize(label);
      let body = fallback.replace('id="missing-path">this address', () => `id="missing-path">${value}`);
      if (size) body = body.replace('id="error-title"', `id="error-title" class="${size}"`);
      end(404, mime['.html'], body, { 'cache-control': 'no-store' });
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = await makeServer();
  const port = Number(process.env.PORT ?? 4040);
  server.listen(port, () => console.log(`The exchange is listening on http://localhost:${server.address().port}`));
}
