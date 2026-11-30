import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { makeServer } from './server.mjs';

const base = process.env.EXCHANGE_URL ?? 'http://localhost:4040';
const scripts = process.env.TASTE_SKILL_DIR
  ? pathToFileURL(join(resolve(process.env.TASTE_SKILL_DIR), 'scripts/lib/cdp.mjs'))
  : new URL('../.claude/skills/design-taste-frontend/scripts/lib/cdp.mjs', import.meta.url);
const { Browser, sleep } = await import(scripts);
const shots = process.env.EXCHANGE_SHOTS ? resolve(process.env.EXCHANGE_SHOTS) :
  fileURLToPath(new URL('./.taste-skill/final/', import.meta.url));
await mkdir(shots, { recursive: true });
const offlineShots = fileURLToPath(new URL('./.taste-skill/offline/', import.meta.url));
await mkdir(offlineShots, { recursive: true });
const offlineShot = (page, name) => page.screenshot({ path: join(offlineShots, name + '.jpg'), fullPage: false });
const browser = await Browser.launch({ extraArgs: ['--disable-back-forward-cache', '--disable-gpu'] });
async function openPage(config) {
  const page = await browser.newPage(config);
  // The ghost intro runs once per session; the regular flows start after it.
  if (!config.intro) {
    await page.send('Page.addScriptToEvaluateOnNewDocument', {
      source: "try { sessionStorage.setItem('forgotten-exchange.intro-seen', 'true'); } catch {}",
    });
  }
  page.eval = async (query, arg) => {
    const expression = `(${query})(${arg === undefined ? '' : JSON.stringify(arg)})`;
    const result = await page.send('Runtime.evaluate', { expression, returnByValue: true }, 8000).catch((error) => {
      throw new Error(`Chromium evaluation failed for ${arg ?? String(query).slice(0, 160)}`, { cause: error });
    });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result?.value;
  };
  return page;
}

const state = (page) => page.eval(() => document.querySelector('#workbench').dataset.state);
const go = (page, path, settleMs = 300) => page.goto(base + path, { settleMs, timeoutMs: 8000 });
const screenshot = (page, name, fullPage = false) => page.screenshot({ path: join(shots, name + '.jpg'), fullPage });
const active = (page) => page.eval(() => document.activeElement.dataset.route ?? document.activeElement.id);
const center = (page, selector) => page.eval((query) => {
  const { x, y, width, height } = document.querySelector(query).getBoundingClientRect();
  return { x: x + width / 2, y: y + height / 2 };
}, selector);
const click = (page, selector) => page.eval((query) => document.querySelector(query).click(), selector);
async function assertPlugSeated(page, route) {
  const position = await page.eval(() => {
    const active = document.querySelector('.socket[aria-pressed="true"]');
    const jack = active?.querySelector('.jack').getBoundingClientRect();
    const tip = document.querySelector('.plug-tip').getBoundingClientRect();
    return {
      width: innerWidth,
      route: active?.dataset.route,
      distance: jack ? Math.hypot(tip.x + tip.width / 2 - jack.x - jack.width / 2,
        tip.y + tip.height / 2 - jack.y - jack.height / 2) : null,
    };
  });
  assert.equal(position.route, route, `${position.width}px connected route`);
  assert.ok(position.distance <= 6, `${position.width}px ${route} tip is ${position.distance}px from its jack`);
}
async function press(page, key, vk, modifiers = 0) {
  for (const type of ['keyDown', 'keyUp']) {
    await page.send('Input.dispatchKeyEvent', {
      type, key, code: key.length === 1 ? 'Key' + key.toUpperCase() : key,
      windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers,
      ...(type === 'keyDown' && key === 'Enter' ? { text: '\r' } : {}),
    });
  }
}
async function mouse(page, type, at) {
  await page.send('Input.dispatchMouseEvent', {
    type, ...at, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1,
  });
}
async function waitFor(probe, expected, timeout = 7500) {
  const deadline = Date.now() + timeout;
  let result;
  do {
    result = await probe();
    if (result === expected) return;
    await sleep(175);
  } while (Date.now() < deadline);
  assert.equal(result, expected);
}
const assertRopeFitsBoard = (page) => page.eval(() => {
  const path = document.querySelector('#cord-line');
  const bounds = document.querySelector('.board').getBoundingClientRect();
  const origin = path.ownerSVGElement.getBoundingClientRect();
  for (let step = 0; step <= 40; step++) {
    const p = path.getPointAtLength(path.getTotalLength() * step / 40);
    if (p.y + origin.top + 8 > bounds.bottom || p.x + origin.left < bounds.left) return false;
  }
  return true;
});
function observe(page) {
  const bugs = { errors: [], failedAssets: [], foreign: [], photos: [] };
  const { browser: events, sessionId: id } = page;
  events.on(id, 'Runtime.exceptionThrown', (event) => bugs.errors.push(event));
  events.on(id, 'Log.entryAdded', ({ entry }) => {
    if (entry.level === 'error' && !entry.text.startsWith('Failed to load resource')) bugs.errors.push(entry);
  });
  events.on(id, 'Network.responseReceived', ({ response, type }) => {
    if (response.status >= 400 && type !== 'Document') bugs.failedAssets.push(response.url);
  });
  events.on(id, 'Network.requestWillBeSent', ({ request }) => {
    if (!/^https?:/.test(request.url)) return;
    if (new URL(request.url).origin !== base) bugs.foreign.push(request.url);
    if (request.url.includes('/prints/photos/')) bugs.photos.push(new URL(request.url).pathname);
  });
  return bugs;
}

try {
  const page = await openPage({ width: 1440, height: 900 });
  const monitor = observe(page);
  for (const domain of ['Runtime', 'Network', 'Log']) await page.send(domain + '.enable');
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.layoutShift = 0;
    window.audioStartCount = 0;
    window.recordedCueCount = 0;
    const recordings = new WeakSet();
    window.AudioContext = class extends AudioContext {
      constructor(...args) { super(...args); window.audioStartCount++; }
      async decodeAudioData(data) {
        const buffer = await super.decodeAudioData(data);
        recordings.add(buffer);
        return buffer;
      }
    };
    const startSource = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (recordings.has(this.buffer)) window.recordedCueCount++;
      return startSource.apply(this, args);
    };
    new PerformanceObserver((records) => {
      for (const entry of records.getEntries()) if (!entry.hadRecentInput) window.layoutShift += entry.value;
    }).observe({ type: 'layout-shift', buffered: true });
  ` });
  await go(page, '/logbok');
  assert.ok(await page.eval(() => document.body.hasAttribute('data-opening')));
  assert.ok(await page.eval(() => {
    const button = document.querySelector('#skip-opening');
    return button && !button.hidden && button.getBoundingClientRect().width > 0;
  }), 'An explicit skip control is visible during the opening');
  assert.equal(await page.eval(() => document.querySelector('h1').textContent), 'No page at /logbok');
  assert.equal(await page.eval(() => document.querySelector('.is-suggested').dataset.route), 'logbook');
  await press(page, 'Tab', 9);
  assert.ok(await page.eval(() => document.activeElement.matches('.home-link:focus-visible') && !document.body.hasAttribute('data-opening')));
  await sleep(850);
  assert.ok(monitor.photos.length <= 2 && monitor.photos.includes('/prints/photos/home.jpg'));
  assert.ok(await page.eval(() => document.querySelector('#cord-line').getAttribute('d').split(' Q ').length >= 24));
  const cls = await page.eval(() => window.layoutShift);
  assert.ok(cls < .025, 'Initial layout shift ' + cls);

  // Live bug 2. Focus stays in sequence in both directions after keyboard printing.
  await page.eval(() => document.querySelector('[data-route=prints]').focus());
  await press(page, 'Enter', 13);
  await waitFor(() => state(page), 'ready');
  await assertPlugSeated(page, 'prints');
  assert.equal(await active(page), 'prints');
  await press(page, 'Tab', 9);
  assert.equal(await active(page), 'logbook');
  await press(page, 'Tab', 9, 8);
  assert.equal(await active(page), 'prints');
  assert.equal(await page.eval(() => document.querySelector('#destination').pathname), '/prints/');
  await screenshot(page, 'desktop-ready');

  // Live bugs 1 and 8. Disconnect a seated plug and magnetize only near a jack; home turns inward.
  const grip = await center(page, '.plug-hardware');
  const missed = { x: 450, y: 230 };
  await mouse(page, 'mousePressed', grip);
  assert.equal(await state(page), 'interrupted');
  await mouse(page, 'mouseMoved', missed);
  await mouse(page, 'mouseReleased', missed);
  assert.ok(await page.eval(() => !document.querySelector('.socket[aria-pressed=true]')));
  await sleep(550);
  const parked = await center(page, '.plug-hardware');
  const home = await center(page, '[data-route=home] .jack');
  await mouse(page, 'mousePressed', parked);
  await mouse(page, 'mouseMoved', { x: home.x, y: home.y - 61 });
  assert.equal(await page.eval(() => document.querySelector('.is-drop-target')), null);
  await mouse(page, 'mouseMoved', { x: home.x, y: home.y + 29 });
  await waitFor(() => page.eval(() => document.querySelector('.is-drop-target')?.dataset.route), 'home', 1500);
  await mouse(page, 'mouseReleased', { x: home.x, y: home.y + 29 });
  await waitFor(() => state(page), 'ready');
  assert.ok(await page.eval(() => {
    const [x, y] = document.querySelector('#cord-line').getAttribute('d').split(' L ').at(-1).split(' ').map(Number);
    const origin = document.querySelector('#cord').getBoundingClientRect();
    const jack = document.querySelector('[data-route=home] .jack').getBoundingClientRect();
    return Number.isFinite(y) && x + origin.left > jack.x + jack.width / 2;
  }));

  // Live bug 6. A secret print clears the previous href and leaves a visible reset action.
  await click(page, '[data-route=secret]');
  await waitFor(() => state(page), 'ready');
  assert.ok(await page.eval(() => {
    const link = document.querySelector('#destination');
    return link.hidden && !link.hasAttribute('href') && !document.querySelector('#reset-line').hidden;
  }));
  assert.match(await page.eval(() => document.querySelector('#line-status').textContent), /Last print received/);
  assert.equal(await page.eval(() => window.audioStartCount), 0);
  const soundPoint = await center(page, '#sound-toggle');
  await mouse(page, 'mousePressed', soundPoint);
  await mouse(page, 'mouseReleased', soundPoint);
  await waitFor(() => page.eval(() => document.querySelector('#sound-toggle').getAttribute('aria-pressed')), 'true');
  assert.equal(await page.eval(() => window.audioStartCount), 1);
  await sleep(200);
  await click(page, '#quick-connect');
  await waitFor(() => page.eval(() => window.recordedCueCount >= 2), true);

  // Physical console sequence, denied out-of-order operation, teletype and navigation dance.
  await go(page, '/ghost/deep');
  assert.equal(await page.eval(() => document.querySelector('#sound-toggle').textContent), 'Resume sound');
  const objective = () => page.eval(() => document.querySelector('#objective').innerText.toUpperCase());
  assert.equal(await objective(), 'POWER THE BOARD');
  await click(page, '#ring-crank');
  assert.match(await page.eval(() => document.querySelector('#dispatch-text').textContent), /Main power is off/);
  await page.eval(() => document.querySelector('#power-guard').focus());
  await press(page, 'Enter', 13);
  assert.equal(await page.eval(() => document.querySelector('#power-guard').getAttribute('aria-pressed')), 'true');
  assert.equal(await page.eval(() => document.querySelector('#main-power').getAttribute('aria-disabled')), 'false');
  await click(page, '#main-power');
  assert.equal(await objective(), 'RING THE LINE');
  assert.match(await page.eval(() => document.querySelector('.meter-value').textContent), /30 percent/);
  await page.eval(() => document.querySelector('#ring-crank').focus());
  await press(page, 'Enter', 13);
  await waitFor(() => page.eval(() => document.querySelector('#line-selector').disabled), false);
  assert.equal(await objective(), 'PATCH A JACK');
  await page.eval(() => document.querySelector('#line-selector').focus());
  await press(page, 'End', 35);
  assert.equal(await page.eval(() => document.querySelector('#line-selector').value), 'credits');
  // Choosing a line routes the cord by itself: no second pick needed.
  await waitFor(() => state(page), 'patched');
  await assertPlugSeated(page, 'credits');
  // Plugging a different jack moves the selector to follow the cord.
  await page.eval(() => document.querySelector('[data-route=prints]').focus());
  await press(page, 'Enter', 13);
  assert.equal(await page.eval(() => document.querySelector('#line-selector').value), 'prints');
  await click(page, '[data-route=credits]');
  assert.equal(await state(page), 'patched');
  assert.equal(await objective(), 'PULL PRINT');
  await assertPlugSeated(page, 'credits');
  await page.eval(() => document.querySelector('#print-lever').focus());
  await press(page, 'Enter', 13);
  await waitFor(() => state(page), 'receiving');
  // Poll for the feed bar mid-run rather than sampling one fixed instant.
  await waitFor(() => page.eval(() => {
    const progress = document.querySelector('#feed-progress');
    return !progress.hidden && progress.value > 0 && progress.value < progress.max;
  }), true, 3000);
  assert.ok(await page.eval(() => {
    const progress = document.querySelector('#feed-progress');
    return !progress.hidden && progress.value > 0;
  }));
  await screenshot(page, 'desktop-feeding');
  await waitFor(() => state(page), 'ready');
  await assertPlugSeated(page, 'credits');
  assert.ok(await page.eval(() => document.querySelector('.delivered-stamp').getClientRects().length === 1));
  assert.equal(await active(page), 'print-lever');
  await press(page, 'Tab', 9);
  assert.equal(await active(page), 'destination');
  await press(page, 'Enter', 13);
  await sleep(550);
  await waitFor(() => page.eval(() => location.pathname), '/credits/');
  assert.equal(await page.eval(() => document.querySelector('h1').textContent), 'Credits');
  assert.equal(await page.eval(() => window.audioStartCount), 0, 'Saved sound remains off until toggled on a new document');

  // Exercise restoration with a new document and no browser back/forward cache.
  const back = await openPage({ width: 1440, height: 900, reducedMotion: true });
  await go(back, '/logbok');
  await click(back, '#quick-connect');
  assert.equal(await state(back), 'ready');
  await back.eval(() => document.querySelector('#destination').scrollIntoView({ block: 'center' }));
  const keyCenter = await center(back, '#destination');
  await mouse(back, 'mousePressed', keyCenter);
  await mouse(back, 'mouseReleased', keyCenter);
  await sleep(600);
  const navigation = await back.send('Page.getNavigationHistory');
  assert.ok(navigation.entries[navigation.currentIndex].url.endsWith('/logbook/'));
  await back.send('Page.navigateToHistoryEntry', { entryId: navigation.entries[navigation.currentIndex - 1].id });
  await sleep(750);
  const restored = await back.send('Runtime.evaluate', {
    expression: `[location.pathname, document.body.dataset.state, document.querySelector('#destination')?.pathname,
      document.body.classList.contains('leaving-room')]`,
    returnByValue: true,
  }, 4500);
  assert.deepEqual(restored.result.value, ['/logbok', 'ready', '/logbook/', false]);
  await back.close();
  console.log('Desktop input, navigation and restoration passed.');

  await go(page, '/old/gallry/2019');
  await click(page, '[data-route=prints]');
  await sleep(210);
  await page.setViewport({ width: 390, height: 844, mobile: true });
  await waitFor(() => state(page), 'ready');
  await assertPlugSeated(page, 'prints');
  assert.ok(await assertRopeFitsBoard(page), 'Resizing during feed must re-anchor the cable');
  await page.setViewport({ width: 1440, height: 900 });
  await go(page, '/' + 'a'.repeat(180), 2600);
  assert.ok(await page.eval(() => {
    const path = document.querySelector('#missing-path');
    return path.textContent.length === 48 && !path.querySelector('wbr') &&
      document.querySelector('#error-title').getBoundingClientRect().height < 120;
  }));
  await screenshot(page, 'desktop-long-address');

  await page.eval(() => localStorage.clear());
  const firstVisits = [];
  for (let i = 0; i < 3; i++) {
    await go(page, '/ghost/deep', 420);
    firstVisits.push(await page.eval(() => document.querySelector('#photograph').toDataURL()));
  }
  assert.equal(firstVisits[0], firstVisits[1]);
  assert.notEqual(firstVisits[1], firstVisits[2]);
  assert.deepEqual(monitor.errors, []);
  assert.deepEqual(monitor.failedAssets, []);
  assert.deepEqual(monitor.foreign, []);
  console.log('Desktop accessibility and same-origin network passed.');
  await page.close();

  const viewports = [[1440, 900], [768, 1024], [390, 844], [360, 740]];
  for (const route of ['home', 'prints', 'logbook', 'credits', 'secret']) {
    const alignment = await openPage({ width: 1440, height: 900, reducedMotion: true });
    await go(alignment, '/ghost/deep');
    await click(alignment, `[data-route="${route}"]`);
    await assertPlugSeated(alignment, route);
    for (const [width, height] of [...viewports.slice(1), viewports[0]]) {
      await alignment.setViewport({ width, height, mobile: width < 500 });
      await sleep(90);
      await assertPlugSeated(alignment, route);
    }
    await alignment.close();
  }
  console.log('All five plug tips stayed within 6px through all four viewport widths.');

  for (const [width, height] of [[680, 800], [768, 1024], [390, 844], [360, 740]]) {
    const device = await openPage({ width, height, mobile: width < 500, reducedMotion: true });
    await go(device, '/old/gallry/2019');
    assert.ok(await device.eval(() => document.documentElement.scrollWidth === innerWidth));
    assert.equal(await device.eval(() => document.body.hasAttribute('data-opening')), false);
    assert.equal(await device.eval(() => document.querySelector('.is-suggested').dataset.route), 'prints');

    // Live bugs 3 and 5. Screws don't intersect heading and all plates have one height.
    assert.ok(await device.eval(() => {
      const title = document.querySelector('#board-title').getBoundingClientRect();
      const screw = document.querySelector('.fasteners i').getBoundingClientRect();
      const all = [...document.querySelectorAll('.sockets .engraving')];
      return (screw.right <= title.left || screw.bottom <= title.top) &&
        new Set(all.map((plate) => plate.getBoundingClientRect().height)).size === 1 &&
        all.every((plate) => getComputedStyle(plate, '::before').display === 'none');
    }));
    await screenshot(device, `initial-${width}`);
    if (width < 500) {
      assert.ok(await device.eval(() => [...document.querySelectorAll('.retired')]
        .filter((jack) => jack.getClientRects().length)
        .every((jack) => jack.querySelector('.engraving').getClientRects().length)));
      const point = await center(device, '[data-route=prints]');
      assert.ok(point.y < height, 'Phone socket is initially reachable');
      await device.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      await device.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else await click(device, '#quick-connect');
    assert.equal(await state(device), 'ready');
    assert.equal(await device.eval(() => getComputedStyle(document.querySelector('#cord-signal')).animationName), 'none');
    assert.equal(await device.eval(() => document.querySelector('#destination').pathname), '/prints/');

    // Live bugs 4 and 7. No cord falls off the phone board; wrapped notes have a real paper margin.
    if (width < 500) assert.ok(await assertRopeFitsBoard(device), 'Prints rope exceeds phone board');
    assert.ok(await device.eval(() => {
      const caption = document.querySelector('#print-note').getBoundingClientRect();
      const paper = document.querySelector('.print').getBoundingClientRect();
      const key = document.querySelector('#destination').getBoundingClientRect();
      return paper.bottom - caption.bottom >= 4 && key.top > paper.bottom;
    }));
    await click(device, '[data-route=secret]');
    assert.equal(await state(device), 'ready');
    assert.ok(await device.eval(() => {
      const cover = document.querySelector('#power-guard i').getBoundingClientRect();
      const gauges = document.querySelector('.meters').getBoundingClientRect();
      return cover.top >= gauges.bottom - 1;
    }), `Open guard overlaps the gauges at ${width}px`);
    if (width < 500) assert.ok(await assertRopeFitsBoard(device), 'Secret rope exceeds phone board');
    await screenshot(device, `secret-${width}`, true);
    await device.eval(() => {
      document.querySelector('.directory details').open = true;
      document.querySelector('.directory').scrollIntoView({ block: 'end' });
    });
    assert.ok(await device.eval(() => document.querySelector('.home-link').getBoundingClientRect().top >= 0));
    assert.ok(await device.eval(() => [...document.querySelectorAll('.directory a')].every((link) => link.getBoundingClientRect().bottom <= innerHeight)));
    await device.close();
    console.log(`${width}px view and regression checks passed.`);
  }

  const noScript = await openPage({ width: 390, height: 844, mobile: true });
  await noScript.send('Emulation.setScriptExecutionDisabled', { value: true });
  await go(noScript, '/deep/lost/page');
  assert.equal(await noScript.eval(() => document.querySelector('h1').textContent), 'No page at /deep/lost/page');
  assert.equal(await noScript.eval(() => document.querySelectorAll('.directory a').length), 4);
  assert.ok(await noScript.eval(() => document.querySelector('.directory details').open));
  assert.equal(await noScript.eval(() => document.querySelector('.home-link').pathname), '/');
  assert.ok(await noScript.eval(() => document.querySelector('#workbench').hidden &&
    document.querySelector('.desk-ledger').getBoundingClientRect().top > document.querySelector('.mast p').getBoundingClientRect().bottom));
  await screenshot(noScript, 'no-script');

  const cable = await openPage({ width: 1440, height: 900, reducedMotion: true });
  await go(cable, '/gallry');
  assert.ok(await cable.eval(() => document.querySelector('.exchange-bg').classList.contains('is-static')));
  await cable.eval(() => document.querySelector('.exchange-bg__torch-key').focus());
  await press(cable, 'Enter', 13);
  assert.equal(await cable.eval(() => document.querySelector('#wall-chalk').getAttribute('aria-hidden')), 'false');
  await click(cable, '#quick-connect');
  const gripPoint = await cable.eval(() => {
    const path = document.querySelector('#cord-grab');
    const point = path.getPointAtLength(path.getTotalLength() * .55);
    const box = path.ownerSVGElement.getBoundingClientRect();
    return { x: box.left + point.x, y: box.top + point.y };
  });
  await mouse(cable, 'mousePressed', gripPoint);
  assert.equal(await state(cable), 'interrupted', 'The cable can be picked up midway along its length');
  await mouse(cable, 'mouseMoved', { x: gripPoint.x - 95, y: gripPoint.y - 48 });
  await mouse(cable, 'mouseReleased', { x: gripPoint.x - 95, y: gripPoint.y - 48 });
  await cable.eval(() => document.querySelector('[data-digit="1"]').focus());
  for (const digit of ['4', '0', '4']) await press(cable, digit, 48 + Number(digit));
  await waitFor(() => state(cable), 'ready');
  await assertPlugSeated(cable, 'secret');
  assert.ok(await cable.eval(() => !document.querySelector('.exchange-bg').classList.contains('is-lightning')));
  assert.equal(await cable.eval(() => localStorage.getItem('exchange.achievement.echo')), 'yes');
  await click(cable, '#flip-print');
  assert.equal(await cable.eval(() => getComputedStyle(document.querySelector('.print-faces .exposure')).visibility), 'hidden');
  assert.equal(await cable.eval(() => getComputedStyle(document.querySelector('#print-back')).visibility), 'visible');
  assert.equal(await cable.eval(() => localStorage.getItem('exchange.achievement.secret')), 'yes');
  await cable.eval(() => {
    for (let turns = 0; turns < 5; turns++) document.querySelector('#ring-crank').click();
  });
  assert.equal(await cable.eval(() => localStorage.getItem('exchange.achievement.rings')), 'yes');
  await cable.close();

  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const room = await openPage({ width, height, mobile: width === 390 });
    const monitor = observe(room);
    for (const domain of ['Runtime', 'Network', 'Log']) await room.send(domain + '.enable');
    if (width === 390) {
      await room.send('Page.addScriptToEvaluateOnNewDocument', { source: `
        Object.defineProperty(DeviceOrientationEvent, 'requestPermission', {
          value: async () => 'granted', configurable: true
        });
      ` });
    }
    await go(room, '/gallry');
    await waitFor(() => room.eval(() => document.body.hasAttribute('data-opening')), false);
    if (width === 1440) {
      await room.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1190, y: 620 });
      await waitFor(() => room.eval(() => Number(document.body.style.getPropertyValue('--room-x')) > .5), true);
    }
    await sleep(350);
    assert.ok(await room.eval(() => document.documentElement.scrollWidth === innerWidth));
    assert.ok(await room.eval(() => document.querySelector('.exchange-bg__wipe').getClientRects().length === 1));
    assert.equal(await room.eval(() => document.querySelectorAll('.exchange-bg__corridor .exchange-bg__board').length), 3);
    await screenshot(room, `room-${width}`, width === 390);
    if (width === 390) await screenshot(room, 'fold-390');

    if (width === 390) {
      await click(room, '#handset');
      assert.match(await room.eval(() => document.querySelector('#handset-caption').textContent), /third switchboard/);
      await click(room, '#desk-drawer summary');
      assert.equal(await room.eval(() => document.querySelector('#desk-drawer a').pathname), '/');
      await click(room, '#desk-drawer summary');
      await click(room, '#desk-envelopes summary');
      assert.equal(await room.eval(() => document.querySelector('#desk-envelopes').open), true);
      await click(room, '#desk-envelopes summary');
      await click(room, '#desk-bell');
      await click(room, '#lamp-chain');
      assert.equal(await room.eval(() => document.querySelector('#lamp-chain').getAttribute('aria-pressed')), 'false');
      assert.equal(await room.eval(() => document.documentElement.dataset.lights), 'out');
      assert.ok(await room.eval(() => {
        const home = document.querySelector('.home-link');
        const { width, height } = home.getBoundingClientRect();
        return width > 0 && height > 0 && getComputedStyle(home).visibility === 'visible';
      }), 'Home stays visible with the lamp off');
      await click(room, '#lamp-chain');
      assert.equal(await room.eval(() => document.querySelector('#lamp-chain').getAttribute('aria-pressed')), 'true');
      assert.equal(await room.eval(() => document.documentElement.dataset.lights), undefined);
      await click(room, '#equip-loupe');
      await click(room, '#loupe');
      assert.match(await room.eval(() => document.querySelector('#loupe-caption').textContent), /III/);
      await click(room, '#equip-loupe');
      await room.eval(() => window.scrollTo(0, 0));
      assert.match(await room.eval(() => document.querySelector('#discovery-count').textContent), /^[3-9]\/9$/);
      assert.equal(await room.eval(() => localStorage.getItem('exchange.achievement.loupe')), 'yes');
      await click(room, '#line-notes summary');
      await waitFor(() => room.eval(() => !document.querySelector('.note-composer').hidden), true);
      await click(room, '.note-composer button');
      await waitFor(() => room.eval(() => document.querySelector('.note-feedback').textContent), 'Saved on this device.');
      assert.equal(await room.eval(() => document.querySelector('.note-list li').textContent), 'Line 7 was still ringing.');
      await screenshot(room, 'message-spool-390', true);
      await click(room, '#line-notes summary');
    }

    if (width === 1440) {
      await click(room, '#power-guard');
      await click(room, '#main-power');
      const poised = await center(room, '#ring-crank');
      await room.send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...poised });
      await sleep(360);
      const crank = await center(room, '#ring-crank i');
      await mouse(room, 'mousePressed', crank);
      const end = { x: crank.x + 43, y: crank.y + 5 };
      await mouse(room, 'mouseMoved', end);
      const turn = () => room.eval(() => parseFloat(document.querySelector('#ring-crank').style.getPropertyValue('--turn')));
      const dragged = await turn();
      assert.ok(dragged > 30, `The wheel follows the pointer (${dragged}°)`);
      await mouse(room, 'mouseReleased', end);
      assert.ok(await turn() > dragged, 'The crank coasts on release');
      assert.ok(await room.eval(() => document.querySelector('.exchange-bg').classList.contains('is-headlights')));
      await waitFor(() => room.eval(() => document.querySelector('#line-selector').disabled), false);
      const dial = await center(room, '.rotary');
      const digit = await center(room, '[data-digit="2"]');
      const dx = digit.x - dial.x;
      const dy = digit.y - dial.y;
      const spin = Math.PI / 5;
      const dialed = {
        x: dial.x + dx * Math.cos(spin) - dy * Math.sin(spin),
        y: dial.y + dx * Math.sin(spin) + dy * Math.cos(spin),
      };
      await mouse(room, 'mousePressed', digit);
      await mouse(room, 'mouseMoved', dialed);
      assert.ok(await room.eval(() => document.querySelector('.finger-wheel').classList.contains('is-turning')));
      await mouse(room, 'mouseReleased', dialed);
      assert.equal(await room.eval(() => document.querySelector('#line-selector').value), 'prints');
      await click(room, '[data-route=prints]');
      assert.ok(await room.eval(() => document.querySelector('.exchange-bg').classList.contains('is-surge')));
      await sleep(720);
      await room.eval(() => document.querySelector('#print-lever').scrollIntoView({ block: 'nearest' }));
      const lever = await center(room, '#print-lever');
      const pulledTo = { x: lever.x, y: lever.y + 41 };
      await mouse(room, 'mousePressed', lever);
      await mouse(room, 'mouseMoved', pulledTo);
      const leverTravel = await room.eval(() => parseFloat(document.querySelector('#print-lever').style.getPropertyValue('--pull-angle')));
      assert.ok(leverTravel > 35 && leverTravel < 70, 'The lever resists a full throw while held');
      await mouse(room, 'mouseReleased', pulledTo);
      assert.ok(await room.eval(() => !document.querySelector('#print-lever').style.getPropertyValue('--pull-angle')));
    } else {
      await click(room, '#tilt-toggle');
      await waitFor(() => room.eval(() => document.querySelector('#tilt-toggle').getAttribute('aria-pressed')), 'true');
      await room.eval(() => {
        for (const [beta, gamma] of [[40, 0], [53, -11]]) {
          dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta, gamma }));
        }
      });
      await waitFor(() => room.eval(() => Number(document.body.style.getPropertyValue('--room-x')) < -.4), true);
      await click(room, '[data-route=prints]');
    }
    await waitFor(() => state(room), 'ready');
    assert.ok(await room.eval(() => document.querySelector('.exchange-bg').classList.contains('has-delivery')));
    await assertPlugSeated(room, 'prints');
    if (width === 1440) {
      await room.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 220, y: 460 });
      await sleep(350);
      await assertPlugSeated(room, 'prints');
    } else {
      await click(room, '#tilt-toggle');
      await waitFor(() => room.eval(() => document.querySelector('#tilt-toggle').getAttribute('aria-pressed')), 'false');
    }
    await sleep(850);
    await screenshot(room, `delivered-${width}`, true);
    await click(room, '#flip-print');
    assert.equal(await room.eval(() => document.querySelector('#print-back').getAttribute('aria-hidden')), 'false');
    assert.equal(await room.eval(() => localStorage.getItem('exchange.achievement.flip')), 'yes');
    assert.ok(await room.eval(() => document.querySelector('#developed-progress').value >= 1));
    await sleep(660);
    await screenshot(room, `print-back-${width}`, true);
    await click(room, '#flip-print');
    await click(room, '.discovery-tray summary');
    assert.equal(await room.eval(() => document.querySelectorAll('#discovery-list li').length), 9);
    await screenshot(room, `discoveries-${width}`, true);
    await click(room, '.discovery-tray summary');
    if (width === 1440) {
      assert.ok(await room.eval(() => {
        for (const digit of ['4', '0', '4']) document.querySelector(`[data-digit="${digit}"]`).click();
        const wall = document.querySelector('.exchange-bg');
        const figure = wall.querySelector('.exchange-bg__figure');
        return wall.classList.contains('is-lightning') && figure.complete && figure.naturalWidth > 0;
      }));
    }
    assert.deepEqual(monitor.errors, []);
    assert.deepEqual(monitor.failedAssets, []);
    await room.close();
  }

  const language = await openPage({ width: 360, height: 740, mobile: true, reducedMotion: true });
  await go(language, '/logbok');
  await language.eval(() => document.querySelector('#exchange-language').focus());
  await press(language, 'ArrowDown', 40);
  await waitFor(() => language.eval(() => document.documentElement.lang), 'hi');
  assert.match(await language.eval(() => document.querySelector('#quick-route').textContent), /रोजनामचा/);
  await screenshot(language, 'hindi-360', true);
  await press(language, 'ArrowDown', 40);
  await waitFor(() => language.eval(() => document.documentElement.lang), 'te');
  await go(language, '/logbok');
  assert.match(await language.eval(() => document.querySelector('h1').textContent), /చిరునామాలో/);
  assert.equal(await language.eval(() => document.querySelector('#sound-toggle').getAttribute('aria-label')), 'శబ్దం ఆఫ్');
  await click(language, '#quick-connect');
  await waitFor(() => state(language), 'ready');
  assert.match(await language.eval(() => document.querySelector('#line-status').textContent), /ఫోటో అందింది/);
  assert.ok(await language.eval(() => document.documentElement.scrollWidth === innerWidth));
  await screenshot(language, 'telugu-360', true);
  await language.eval(() => localStorage.removeItem('forgotten-exchange.language'));
  await language.close();

  for (const [pathname, selector] of [['/', '.operator-note'], ['/prints/', '.print-line'], ['/logbook/', '.ledger-spread'], ['/credits/', '.plaque']]) {
    const name = pathname.split('/')[1] || 'front';
    for (const width of [1440, 390]) {
      const destination = await openPage({ width, height: width === 1440 ? 900 : 844, mobile: width === 390, reducedMotion: true });
      const monitor = observe(destination);
      for (const domain of ['Runtime', 'Network', 'Log']) await destination.send(domain + '.enable');
      await go(destination, pathname);
      assert.ok(await destination.eval((query) => Boolean(document.querySelector(query)) && document.documentElement.scrollWidth === innerWidth, selector));
      assert.equal(await destination.eval(() => document.querySelector('.back-desk').pathname), '/');
      await screenshot(destination, `${name}-${width}`);
      if (pathname === '/prints/') {
        assert.equal(await destination.eval(() => document.querySelectorAll('[data-inspect]').length), 4);
        await click(destination, '[data-inspect]');
        assert.ok(await destination.eval(() => document.querySelector('dialog').open));
        await press(destination, 'Escape', 27);
        assert.ok(await destination.eval(() => !document.querySelector('dialog').open));
      }
      if (pathname === '/logbook/') {
        await click(destination, '[data-turn-page]');
        assert.equal(await destination.eval(() => document.querySelector('.ledger-leaf--one').getAttribute('aria-hidden')), 'true');
        // The leaf hides once its page-turn animation (760 ms) completes.
        await waitFor(() => destination.eval(() => getComputedStyle(document.querySelector('.ledger-leaf--one')).visibility), 'hidden');
        assert.equal(await destination.eval(() => getComputedStyle(document.querySelector('.ledger-leaf--two')).visibility), 'visible');
      }
      assert.deepEqual(monitor.errors, []);
      assert.deepEqual(monitor.failedAssets, []);
      await destination.close();
    }
  }
  // Help desk: search with arrows, copy, report fallback, then online screenshots.
  for (const width of [1440, 390]) {
    const help = await openPage({ width, height: width === 390 ? 844 : 900, mobile: width === 390, reducedMotion: true });
    await help.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await help.send('Browser.grantPermissions', { origin: new URL(base).origin, permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] }).catch(() => {});
    await go(help, '/logbok');
    assert.match(await help.eval(() => document.querySelector('#help-what').textContent), /typo of The logbook/);
    assert.equal(await help.eval(() => document.querySelector('#help-match a').getAttribute('href')), '/logbook/');
    await click(help, '#help-desk summary');
    await help.eval(() => document.querySelector('#help-search').focus());
    await help.send('Input.insertText', { text: 'jour' });
    assert.deepEqual(await help.eval(() => [...document.querySelectorAll('#help-pages li')].filter((li) => !li.hidden).map((li) => li.dataset.page)), ['logbook']);
    await press(help, 'ArrowDown', 40);
    assert.equal(await help.eval(() => document.activeElement.getAttribute('href')), '/logbook/');
    await press(help, 'ArrowUp', 38);
    assert.equal(await help.eval(() => document.activeElement.id), 'help-search');
    await help.eval(() => { const box = document.querySelector('#help-search'); box.value = ''; box.dispatchEvent(new Event('input')); });
    assert.equal(await help.eval(() => document.querySelectorAll('#help-pages li:not([hidden])').length), 4);
    await help.eval(() => document.querySelector('#help-copy').scrollIntoView({ block: 'center' }));
    const copyAt = await center(help, '#help-copy');
    await mouse(help, 'mousePressed', copyAt);
    await mouse(help, 'mouseReleased', copyAt);
    await waitFor(() => help.eval(() => document.querySelector('#help-status').textContent), 'Copied');
    await click(help, '#help-report');
    await waitFor(() => help.eval(() => /operator/.test(document.querySelector('#help-status').textContent)), true);
    await help.eval(() => document.querySelector('#help-status').scrollIntoView({ block: 'center' }));
    await offlineShot(help, `online-${width}`);
    await help.close();
  }

  const offline = await openPage({ width: 390, height: 844, mobile: true, reducedMotion: true });
  const offlineServer = await makeServer();
  await new Promise((resolve) => offlineServer.listen(0, '127.0.0.1', resolve));
  const offlineOrigin = `http://127.0.0.1:${offlineServer.address().port}`;
  try {
    await offline.send('Network.enable');
    await offline.goto(offlineOrigin + '/');
    await waitFor(() => offline.eval(() => Boolean(navigator.serviceWorker.controller)), true, 15000);
  } finally {
    // CDP's tab-level offline flag alone does not disconnect a service worker's fetches.
    offlineServer.closeAllConnections();
    await new Promise((resolve) => offlineServer.close(resolve));
  }
  await offline.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await offline.goto(offlineOrigin + '/offline/new/interrupted-line');
  assert.equal(await offline.eval(() => performance.getEntriesByType('navigation')[0].responseStatus), 404);
  assert.equal(await offline.eval(() => document.querySelector('#missing-path').textContent), '/offline/new/interrupted-line');
  assert.ok(await offline.eval(() => !document.querySelector('#offline-note').hidden && !document.querySelector('#workbench').hidden));
  await screenshot(offline, 'offline-390');
  // Drop one page from the cache so one jack is honestly dead.
  await offline.eval(() => caches.keys().then((keys) => Promise.all(keys.map(async (name) => (await caches.open(name)).delete('/logbook/')))));
  await offline.goto(offlineOrigin + '/logbok');
  assert.equal(await offline.eval(() => performance.getEntriesByType('navigation')[0].responseStatus), 404);
  await waitFor(() => offline.eval(() => document.querySelector('#objective').textContent), 'NO DIAL TONE: you are offline.');
  assert.match(await offline.eval(() => document.querySelector('#offline-note').textContent), /Pages saved on this device still open/);
  assert.ok(await offline.eval(() => !document.querySelector('#offline-note').hidden));
  assert.equal(await offline.eval(() => getComputedStyle(document.querySelector('.meter')).getPropertyValue('--bearing').trim()), '-66deg');
  await click(offline, '[data-route=logbook]');
  assert.equal(await offline.eval(() => document.querySelector('#dispatch-text').textContent), 'Not saved on this device. Reconnect to open The logbook.');
  assert.equal(await offline.eval(() => document.querySelector('[data-route=logbook]').getAttribute('aria-pressed')), 'false');
  assert.ok(!(await offline.eval(() => document.querySelector('#dispatch-text').textContent.includes('Line connected'))));
  await click(offline, '#quick-connect');
  await waitFor(() => state(offline), 'ready');
  assert.equal(await offline.eval(() => document.querySelector('.socket[aria-pressed="true"]').dataset.route), 'home');
  await click(offline, '#reset-line');
  await click(offline, '[data-route=prints]');
  assert.equal(await offline.eval(() => document.querySelector('[data-route=prints]').getAttribute('aria-pressed')), 'true');
  assert.match(await offline.eval(() => document.querySelector('#status, #line-status').textContent), /Saved copy of Developed prints connected|Print received/);
  await offline.eval(() => document.querySelector('[data-route=logbook]').scrollIntoView({ block: 'center' }));
  await offlineShot(offline, 'offline-390');
  await offline.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await sleep(400);
  await offline.eval(() => scrollTo(0, 0));
  await offlineShot(offline, 'offline-1440');
  await offline.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await waitFor(() => offline.eval(() => document.querySelector('#dispatch-text').textContent), 'DIAL TONE RESTORED.');
  assert.ok(await offline.eval(() => document.querySelector('#offline-note').hidden && !document.querySelector('.socket.is-dead')));
  await offline.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await offline.goto(offlineOrigin + '/');
  assert.match(await offline.eval(() => document.querySelector('h1').textContent), /The Forgotten\s+Exchange/);
  await offline.close();

  {
    const ghost = await openPage({ width: 1440, height: 900, intro: true });
    await go(ghost, '/ghost');
    await waitFor(() => ghost.eval(() => document.documentElement.dataset.intro === 'active'), true, 3000);
    assert.ok(await ghost.eval(() => !!document.querySelector('.intro-enter-silent')));
    assert.equal(await ghost.eval(() => document.querySelector('.home-link').getAttribute('href')), '/');
    await ghost.eval(() => document.querySelector('.intro-enter-silent').click());
    await press(ghost, 'Escape', 27);
    await waitFor(() => ghost.eval(() => !document.documentElement.dataset.intro), true, 12000);
    await ghost.close();
    console.log('Ghost intro: gate, silent entry, skip and Home passed.');
  }
  console.log(`Chromium passed keyboard, print delivery, plug seating, destinations, offline 404 and navigation, accessibility, and same-origin requests. Initial CLS ${cls.toFixed(4)}.`);
} finally {
  await browser.close();
}
