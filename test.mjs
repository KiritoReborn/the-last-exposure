import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request } from 'node:http';
import { addressSize, matchRoute, sanitizePath } from './public/routes.js';
import { makeServer } from './server.mjs';
import { onRequest as notes } from './functions/api/notes.js';
import { onRequest as report } from './functions/api/report.js';

assert.equal(matchRoute('/logbok'), 'logbook');
assert.equal(matchRoute('/old/gallry/2019'), 'prints');
assert.equal(matchRoute('/abuot'), 'credits');
assert.equal(matchRoute('/zzqqxxv'), null);
assert.equal(matchRoute('/a-very-long-parent-directory-path/another-level/%70rints'), 'prints');

assert.equal(sanitizePath('/fog%20pier/%E2%80%AE%FF%00%0A'), '/fog pier/%FF');
assert.equal(sanitizePath('/%3Cscript%3E'), '/<script>');
assert.equal(sanitizePath('/bad%zz%2Fok/%E0%A4%A'), '/bad%zz/ok/%E0%A4%A');
assert.equal(sanitizePath('/%F0%9F%8C%AB'), '/🌫');
assert.equal(sanitizePath('/' + 'a'.repeat(90)), '/' + 'a'.repeat(46) + '…');
assert.equal(Array.from(sanitizePath('/' + '霧'.repeat(80))).length, 48);
assert.equal(addressSize(sanitizePath('/' + 'a'.repeat(180))), 'dense-address');

const entries = new Map();
const notesEnv = {
  NOTES_IP_SALT: 'unit-test-only-key',
  NOTES: {
    get: async (key) => entries.get(key)?.value ?? null,
    put: async (key, value, { metadata, expirationTtl }) => { entries.set(key, { value, metadata, expirationTtl }); },
    list: async ({ prefix, limit }) => ({
      keys: [...entries.keys()].filter((key) => key.startsWith(prefix)).sort().slice(0, limit)
        .map((key) => ({ name: key, metadata: entries.get(key).metadata })),
    }),
  },
};
const notesUrl = 'https://exchange.example/api/notes';
const postNote = (value, ip = '192.0.2.1') => notes({
  env: notesEnv, request: new Request(notesUrl, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
    body: JSON.stringify(value),
  }),
});
assert.deepEqual(await (await notes({ env: {}, request: new Request(notesUrl) })).json(), { shared: false, notes: [] });
assert.equal((await postNote({ template: 'ringing', detail: '<b>Anything</b>', sign: '' })).status, 400);
assert.equal((await postNote('x'.repeat(700))).status, 400);
const preset = { template: 'ringing', detail: 'line7', sign: 'night-shift' };
const repeated = await Promise.all([postNote(preset), postNote(preset)]);
assert.deepEqual(repeated.map((response) => response.status).sort(), [201, 429]);
const rateEntry = [...entries.keys()].find((key) => key.startsWith('rate:'));
assert.equal(entries.get(rateEntry).expirationTtl, 60);
assert.ok(!JSON.stringify([...entries]).includes('192.0.2.1'));
for (let index = 2; index < 24; index++) {
  assert.equal((await postNote(preset, `192.0.2.${index}`)).status, 201);
}
const messageStream = await (await notes({ env: notesEnv, request: new Request(notesUrl) })).json();
assert.deepEqual(messageStream, { shared: true, notes: Array(20).fill(preset) });

const reportUrl = 'https://exchange.example/api/report';
const postReport = (value, { ip = '198.51.100.1', type = 'application/json', origin } = {}) => report({
  env: notesEnv, request: new Request(reportUrl, {
    method: 'POST', body: typeof value === 'string' ? value : JSON.stringify(value),
    headers: { 'Content-Type': type, 'CF-Connecting-IP': ip, ...(origin ? { Origin: origin } : {}) },
  }),
});
assert.equal((await report({ env: notesEnv, request: new Request(reportUrl) })).status, 405);
assert.equal((await postReport({ path: '/logbok' }, { type: 'text/plain' })).status, 415);
assert.equal((await postReport('{nope')).status, 400);
assert.equal((await postReport({ path: 'logbok' })).status, 400);
assert.equal((await postReport({ path: 42 })).status, 400);
assert.equal((await postReport({ path: '//evil.example/x' })).status, 400);
assert.equal((await postReport({ path: '/' + 'a'.repeat(1100) })).status, 400);
assert.equal((await postReport({ path: '/x' }, { origin: 'https://evil.example' })).status, 403);
assert.equal((await report({ env: {}, request: new Request(reportUrl, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"path":"/x"}',
}) })).status, 503);
assert.equal((await postReport({ path: '/logbok?token=secret', referrer: 'https://exchange.example/prints/?q=1' })).status, 201);
assert.equal((await postReport({ path: '/logbok' })).status, 429);
assert.equal((await postReport({ path: '/ghost', referrer: 'https://other.example/page' }, { ip: '198.51.100.2' })).status, 201);
const stored = [...entries].filter(([key]) => key.startsWith('report:')).map(([, { metadata }]) => metadata);
assert.equal(stored.length, 2);
assert.ok(stored.some(({ path, referrer }) => path === '/logbok' && referrer === '/prints/'));
assert.ok(stored.some(({ path, referrer }) => path === '/ghost' && referrer === 'external'));
assert.ok(!JSON.stringify([...entries]).includes('198.51.100') && !JSON.stringify(stored).includes('secret'));

const server = await makeServer();
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const { port } = server.address();

function check(path, method = 'GET') {
  return new Promise((resolve, reject) => {
    request({ hostname: '127.0.0.1', port, method, path }, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { body += chunk; });
      response.once('end', () => resolve({ status: response.statusCode, body, headers: response.headers }));
      response.once('error', reject);
    }).once('error', reject).end();
  });
}

try {
  const valid = ['/', '/prints/', '/logbook/', '/credits/', '/style.css', '/room.css', '/controls.css', '/destinations.css',
    '/depth.css', '/instruments.css', '/pages.css', '/bg/bg.css', '/bg/bg.js', '/bg/assets/figure.svg', '/bg/assets/night-skyline.svg',
    '/exchange.js', '/controls.js', '/depth.js', '/instruments.js', '/rope.js', '/destination.js', '/destination-depth.js',
    '/routes.js', '/help.js', '/photograph.js', '/print-room.js', '/sound.js', '/favicon.svg',
    '/materials/walnut.svg', '/materials/paper.svg', '/materials/brass.svg', '/fonts/caveat-latin.woff2', '/sounds/plug.mp3'];
  const missing = ['/ghost', '/deep/lost/page', '/%2e%2e/PLAN.md', '/..%5cPLAN.md', '/prints/photos/missing.jpg', '/references/uiverse/LICENSE.txt'];
  await Promise.all(valid.map(async (path) => assert.equal((await check(path)).status, 200, path)));
  await Promise.all(missing.map(async (path) => {
    const response = await check(path);
    assert.equal(response.status, 404, path);
    assert.match(response.body, /No page at/);
  }));

  const missingPage = await check('/deep/lost/page');
  assert.match(missingPage.body, /<bdi id="missing-path">\/deep\/lost\/page<\/bdi>/);
  const compressed = await fetch(`http://127.0.0.1:${port}/deep/lost/page`, {
    headers: { 'Accept-Encoding': 'gzip' },
  });
  assert.equal(compressed.status, 404);
  assert.equal(compressed.headers.get('Content-Encoding'), 'gzip');
  assert.match(await compressed.text(), /<bdi id="missing-path">\/deep\/lost\/page<\/bdi>/);
  for (const href of ['/', '/prints/', '/logbook/', '/credits/']) {
    assert.ok(missingPage.body.includes(`href="${href}"`));
  }
  const hostile = await check('/%3Cscript%3Ealert(1)%3C/script%3E');
  assert.ok(hostile.body.includes('/&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(!hostile.body.includes('<script>alert(1)'));
  assert.equal((await check('/ghost', 'HEAD')).body, '');
  const probe = await check('/prints/?photo=home', 'HEAD');
  assert.equal(probe.status, 200);
  assert.match(probe.headers['x-exchange-photo'], /^(un)?available$/);
  assert.equal((await check('/prints/?photo=home')).body, probe.headers['x-exchange-photo']);
} finally {
  await new Promise((resolve) => server.close(resolve));
}

console.log('All route matching, path sanitizing, guestbook validation and rate-limit, report validation, and HTTP checks passed.');
