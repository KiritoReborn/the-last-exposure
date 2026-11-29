import { addressSize, photoIds, sanitizePath } from '../public/routes.js';

export async function onRequest({ request, env, next }) {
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
  if (response.status !== 404 || request.method !== 'GET') return response;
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
