import { addressSize, decodedPath, photoIds, sanitizePath } from '../public/routes.js';

function countMiss(context, env, pathname) {
  const path = Array.from(decodedPath(pathname).replace(/[\p{Cc}\p{Cf}]/gu, '').toLowerCase())
    .slice(0, 120)
    .join('') || '/';
  if (!env.NOTES || path.startsWith('/api/') ||
      /\.(?:avif|bmp|css|eot|gif|ico|jpe?g|js|json|map|mp3|ogg|otf|pdf|png|svg|txt|ttf|wasm|webmanifest|webp|woff2?)$/.test(path)) {
    return;
  }

  try {
    context.waitUntil((async () => {
      try {
        const key = `miss:${path}`;
        const current = Number(await env.NOTES.get(key));
        const count = Number.isSafeInteger(current) && current > 0 ? current : 0;
        await env.NOTES.put(key, String(count + 1));
      } catch (error) {
        console.error('Unable to count a missed address.', error);
      }
    })());
  } catch (error) {
    console.error('Unable to schedule missed-address counting.', error);
  }
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const photo = url.searchParams.get('photo');
  if ((request.method === 'GET' || request.method === 'HEAD') &&
      url.pathname === '/prints/' && photoIds.has(photo)) {
    const file = new URL(`/prints/photos/${photo}.jpg`, url);
    const asset = await env.ASSETS.fetch(new Request(file, { method: 'HEAD' }));
    const result = asset.ok && asset.headers.get('content-type')?.startsWith('image/jpeg') ? 'available' : 'unavailable';
    return new Response(request.method === 'HEAD' ? null : result, { headers: {
      'content-type': 'text/plain; charset=utf-8',
      'x-exchange-photo': result,
      'cache-control': 'no-store',
    } });
  }
  const response = await next();
  if (response.status !== 404) return response;
  countMiss(context, env, url.pathname);
  if (request.method !== 'GET') return response;
  if (!response.headers.get('content-type')?.includes('text/html')) return response;

  const path = sanitizePath(url.pathname);
  return new HTMLRewriter()
    .on('#missing-path', { element(element) { element.setInnerContent(path); } })
    .on('#error-title', {
      element(element) {
        const size = addressSize(path);
        if (size) element.setAttribute('class', size);
      },
    })
    .transform(response);
}
