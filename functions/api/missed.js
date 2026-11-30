function jsonResponse(rows, status = 200) {
  const body = JSON.stringify(rows).replace(/[<>&]/g, (character) => ({
    '<': '\\u003c',
    '>': '\\u003e',
    '&': '\\u0026',
  })[character]);
  return new Response(body, {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}

export async function onRequest({ request, env }) {
  if (request.method !== 'GET') {
    return new Response(null, { status: 405, headers: { allow: 'GET' } });
  }

  const kv = env.NOTES;
  if (!kv) return jsonResponse([]);

  try {
    const entries = [];
    let cursor;
    do {
      const page = await kv.list({ prefix: 'miss:', limit: 1000, ...(cursor ? { cursor } : {}) });
      const counts = await Promise.all(page.keys.map(async ({ name }) => ({
        path: name.slice('miss:'.length),
        count: Number(await kv.get(name)),
      })));
      entries.push(...counts.filter(({ count }) => Number.isSafeInteger(count) && count > 0));
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);

    entries.sort((a, b) => b.count - a.count || a.path.localeCompare(b.path));
    return jsonResponse(entries.slice(0, 10));
  } catch (error) {
    console.error('Unable to read missed addresses.', error);
    return new Response(null, {
      status: 503,
      headers: { 'cache-control': 'no-store' },
    });
  }
}
