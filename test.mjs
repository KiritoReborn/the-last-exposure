import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request } from 'node:http';
import { addressSize, matchRoute, sanitizePath } from './public/routes.js';
import { makeServer } from './server.mjs';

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
    '/routes.js', '/photograph.js', '/print-room.js', '/sound.js', '/favicon.svg',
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

console.log('All route matching, path sanitizing, and HTTP checks passed.');
