import { addressSize, matchRoute, routes, sanitizePath, secret } from './routes.js';
import { drawExposure, hash, loadPhoto } from './photograph.js';
import { createSound } from './sound.js';
import { makeRope } from './rope.js';
import { makeConsole } from './controls.js';
import { addRoomDepth } from './depth.js';
import { makeAchievements, startRotary, startScope } from './instruments.js';
import { initBackground } from './bg/bg.js';
import { addDeskObjects } from './desk.js';
import { makeLocale } from './locale.js';
import { mountHelp } from './help.js';

const locale = makeLocale(document.querySelector('#exchange-language'));
const { t } = locale;
const renderHelp = mountHelp(t);
const rawPath = window.location.pathname;
const address = document.querySelector('#missing-path');
const displayPath = sanitizePath(rawPath);
const segments = displayPath.match(/[^/]*\/|[^/]+$/g) ?? [];
address.replaceChildren();
for (const segment of segments) {
  address.append(segment);
  if (segment !== '/' && segment.endsWith('/')) address.append(document.createElement('wbr'));
}
address.closest('h1').className = addressSize(displayPath);

const bench = document.querySelector('#workbench');
const print = document.querySelector('#photograph');
const note = document.querySelector('#print-note');
const destination = document.querySelector('#destination');
const reset = document.querySelector('#reset-line');
const flip = document.querySelector('#flip-print');
const printBack = document.querySelector('#print-back');
const printFaces = printBack.parentElement;
const feedProgress = document.querySelector('#feed-progress');
const status = document.querySelector('#line-status');
const dispatch = document.querySelector('#dispatch-text');
const shortcut = document.querySelector('#quick-connect');
const plug = document.querySelector('#plug');
const plugTip = plug.querySelector('.plug-tip');
const grommet = document.querySelector('.grommet');
const cradle = document.querySelector('.cradle');
const board = document.querySelector('.board');
const sockets = [...document.querySelectorAll('.socket')];
const cord = document.querySelector('#cord');
const cordGrab = cord.querySelector('#cord-grab');
const paths = [...cord.querySelectorAll('path')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-width: 675px)');
const achievements = makeAchievements(document.querySelector('#achievement-toast'), document.querySelector('.desk-records'));
const wall = initBackground(document.querySelector('.shell'), { onChalk: () => achievements.award('chalk') });
document.addEventListener('exchange:lightning', () => sound.thunder());
document.body.classList.add('has-background');
addEventListener('pagehide', (event) => { if (!event.persisted) wall.destroy(); });
const cordSpace = addRoomDepth(document.body, bench, reduced, moveCord);
const toggle = document.querySelector('#sound-toggle');
const sound = createSound(toggle, { recordings: true, translate: t });
const desk = addDeskObjects(sound, reduced, achievements);
const beam = document.querySelector('.room-beam');
toggle.hidden = false;
const ticket = document.querySelector('[data-ticket]');
const typed = ticket.querySelector('.typed-ticket');
typed.dataset.prefix = t('No page at') + ' ';
const opening = new AbortController();
const skip = document.querySelector('#skip-opening');
let typeFrame = 0;
let openingFlash;
const startedTyping = performance.now();
const ticketText = Array.from(displayPath);
function skipOpening() {
  opening.abort();
  clearTimeout(openingFlash);
  cancelAnimationFrame(typeFrame);
  skip.hidden = true;
  delete document.body.dataset.opening;
  delete ticket.dataset.typing;
  typed.textContent = '';
}
function typeTicket(now) {
  const elapsed = now - startedTyping;
  const characters = Math.floor(Math.max(0, elapsed - 1450) / Math.min(42, 1400 / ticketText.length));
  if (characters < ticketText.length) typed.textContent = ticketText.slice(0, characters).join('');
  else delete ticket.dataset.typing;
  if (elapsed < 3000) typeFrame = requestAnimationFrame(typeTicket);
  else skipOpening();
}
if (!reduced.matches && !document.documentElement.dataset.intro) {
  document.body.dataset.opening = '';
  ticket.dataset.typing = '';
  skip.hidden = false;
  skip.addEventListener('click', skipOpening, { signal: opening.signal });
  const options = { capture: true, passive: true, signal: opening.signal };
  for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
    addEventListener(type, (event) => {
      if (event.target !== skip) skipOpening();
    }, options);
  }
  reduced.addEventListener('change', skipOpening, { signal: opening.signal });
  openingFlash = setTimeout(() => wall.triggerLightning(), 530);
  typeFrame = requestAnimationFrame(typeTicket);
}

const match = matchRoute(rawPath);
const suggested = sockets.find((socket) => socket.dataset.route === (match ?? 'home'));
const suggestion = match ? 'Closest match: {line}' : 'Suggested line: {line}';
const quickRoute = document.querySelector('#quick-route');
const suggest = () => t(suggestion, { line: routes[suggested.dataset.route].label });
quickRoute.textContent = suggest();
suggested.setAttribute('aria-describedby', quickRoute.id);
suggested.classList.add('is-suggested');
shortcut.hidden = false;

let haunted = false;
try {
  const key = 'forgotten-exchange.visits';
  const visits = Math.min(999999, (Math.max(0, Number(localStorage.getItem(key))) || 0) + 1);
  haunted = visits >= 3;
  localStorage.setItem(key, String(visits));
  const visitNote = document.querySelector('#visit-note');
  visitNote.textContent = visits === 1 ? 'First call on this line.' : `Call received again. This ledger has counted ${visits} visits.`;
  visitNote.hidden = false;
} catch {
  // Storage can be disabled without disabling the receiver.
}

let active = null;
let drag = null;
let hover = null;
let cue;
let timer;
let finishReception;
let feedFrame = 0;
let revision = 0;
let revealControls = false;
let cordFrame = 0;
let cordTarget;
let tip;
let origin;
let bounds;
let settleUntil = 0;
let seating = null;
let clunk = [];
const rope = makeRope();
const photos = new Map();
const seed = hash(rawPath);
const initial = { seed, scene: routes.home.scene, partial: true, haunted };
let announcement;
let printCaption = 'Transmission interrupted.';
let printAlt = 'A partially received photograph of the exchange.';
let printLine;
let destinationLabel;
function renderAnnouncement() {
  const [message, strip, fields] = announcement;
  dispatch.textContent = t(strip, fields);
  status.textContent = t(message, fields);
}
function announce(message, strip = message, fields) {
  announcement = [message, strip, fields];
  renderAnnouncement();
}
function renderPrintCopy() {
  note.textContent = t(printCaption);
  print.setAttribute('aria-label', t(printAlt, { line: printLine }));
  if (destinationLabel) destination.textContent = t('Go to {line}', { line: destinationLabel });
}
function setPrintCopy(caption, alt, line) {
  printCaption = caption;
  printAlt = alt ?? printAlt;
  printLine = line ?? printLine;
  renderPrintCopy();
}
function clearDestination() {
  destination.hidden = true;
  destination.removeAttribute('href');
  destination.textContent = '';
  destinationLabel = undefined;
  flip.hidden = true;
  stopFeed();
  showPrintBack(false);
}
function stopFeed() {
  cancelAnimationFrame(feedFrame);
  feedFrame = 0;
  feedProgress.hidden = true;
}
function startFeed() {
  const started = performance.now();
  feedProgress.value = 0;
  feedProgress.hidden = false;
  const step = (now) => {
    feedProgress.value = Math.max(0, Math.min(100, (now - started) / 15.9));
    if (feedProgress.value < 100) feedFrame = requestAnimationFrame(step);
  };
  feedFrame = requestAnimationFrame(step);
}
function showPrintBack(flipped) {
  flip.setAttribute('aria-pressed', String(flipped));
  printFaces.toggleAttribute('data-flipped', flipped);
  printBack.setAttribute('aria-hidden', String(!flipped));
  print.parentElement.setAttribute('aria-hidden', String(flipped));
  if (flipped) desk.stow();
}
flip.addEventListener('click', () => {
  const flipped = !printFaces.hasAttribute('data-flipped');
  showPrintBack(flipped);
  if (flipped) achievements.award('flip');
});
function fadeExposure(paint) {
  if (reduced.matches) { paint(); return; }
  print.parentElement.querySelector('.prior-exposure')?.remove();
  const before = print.cloneNode();
  before.removeAttribute('id');
  before.removeAttribute('role');
  before.removeAttribute('aria-label');
  before.className = 'prior-exposure';
  before.setAttribute('aria-hidden', 'true');
  before.getContext('2d').drawImage(print, 0, 0);
  print.parentElement.append(before);
  paint();
  before.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320 }).finished.then(() => before.remove(), () => before.remove());
}
const panel = makeConsole({
  bench, reduced, sound, announce, translate: t,
  onPrint: () => receive(),
  onPowerOff: () => disconnect(),
  onRing() {
    achievements.ring();
    wall.onEvent('ring');
  },
  onSelect: (key) => {
    const socket = sockets.find((choice) => choice.dataset.route === key);
    if (socket) connect(socket, false, false, true);
  },
});
const selector = bench.querySelector('#line-selector');
const dialRoutes = ['home', 'prints', 'logbook', 'credits'];
startScope(bench, reduced);
startRotary(bench, reduced, (digit, echo) => {
  if (echo) {
    achievements.award('echo');
    bench.dataset.echo = '';
    connect(sockets.find((socket) => socket.dataset.route === 'secret'), true, false, true);
    return;
  }
  const key = dialRoutes[Number(digit) - 1];
  if (!key || selector.disabled) {
    sound.mechanism('detent');
    if (key) announce('Ring the line to use the rotary selector.');
    else announce('Dial pulse {digit} received.', undefined, { digit });
    return;
  }
  selector.value = key;
  selector.dispatchEvent(new Event('change'));
});
announce('{suggestion}. Waiting for main power.', '{suggestion}. Power off.', { suggestion: suggest });
renderPrintCopy();
locale.onChange(() => {
  skipOpening();
  quickRoute.textContent = suggest();
  sound.refreshLabel();
  panel.refresh();
  renderAnnouncement();
  renderPrintCopy();
  renderHelp();
  renderLines();
  moveCord();
});
bench.hidden = false;
const pivot = { x: plugTip.offsetLeft + plugTip.offsetWidth / 2, y: plugTip.offsetTop + plugTip.offsetHeight / 2 };
plug.style.transformOrigin = `${pivot.x}px ${pivot.y}px`;
document.querySelector('.directory details').open = false;
const spool = document.querySelector('#line-notes');
spool.hidden = false;
async function openSpool() {
  if (!spool.open) return;
  spool.removeEventListener('toggle', openSpool);
  try {
    const { mountGuestbook } = await import('./guestbook.js');
    mountGuestbook(spool);
  } catch {
    spool.querySelector('.note-feedback').textContent = 'The message spool couldn’t be opened.';
    spool.addEventListener('toggle', openSpool);
  }
}
spool.addEventListener('toggle', openSpool);
document.documentElement.classList.remove('exchange-js');
drawExposure(print, initial);

const loadingHome = loadPhoto('home').then((image) => {
  if (image) photos.set('home', image);
  if (image && revision === 0) {
    const paint = () => drawExposure(print, { ...initial, image });
    if (performance.now() > 750) fadeExposure(paint);
    else paint();
  }
});
// Start the suggested image after the first exposure. Other lines load on demand.
loadingHome.then(() => loadPhoto(suggested.dataset.route)).then((image) => {
  if (image) photos.set(suggested.dataset.route, image);
});

function center(element, toLocal) {
  const bounds = element.getBoundingClientRect();
  return toLocal(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2);
}

function drawCord(now = performance.now()) {
  cordFrame = 0;
  // The loose plug follows the hand. Once seated, its metal tip is fixed to the jack.
  const ease = reduced.matches || !tip || (active && !drag) ? 1 : drag ? .68 : .24;
  const distance = tip ? Math.hypot(cordTarget.x - tip.x, cordTarget.y - tip.y) : 0;
  if (seating && active && !reduced.matches && now - seating.start < 320) {
    const elapsed = Math.max(0, now - seating.start) / 1000;
    const spring = Math.exp(-14 * elapsed) * Math.cos(31 * elapsed);
    tip = {
      x: cordTarget.x + seating.x * spring,
      y: cordTarget.y + seating.y * spring,
      angle: cordTarget.angle + seating.angle * spring,
      scale: cordTarget.scale + .16 * spring,
    };
  } else if (!tip || ease === 1 || (distance < .35 && Math.abs(cordTarget.angle - tip.angle) < .35)) {
    tip = { ...cordTarget };
    seating = null;
  } else {
    for (const key of ['x', 'y', 'angle', 'scale']) tip[key] += (cordTarget[key] - tip[key]) * ease;
    cordFrame = requestAnimationFrame(drawCord);
  }

  const radians = tip.angle * Math.PI / 180;
  const tail = (pivot.x - 4) * tip.scale;
  const end = { x: tip.x - tail * Math.cos(radians), y: tip.y - tail * Math.sin(radians) };
  const shape = rope(origin, end, bounds.width, bounds.floor, reduced.matches, compact.matches && !drag);
  for (const path of paths) path.setAttribute('d', shape);
  plug.style.transform = `translate(${tip.x - pivot.x}px, ${tip.y - pivot.y}px) rotate(${tip.angle}deg) scaleX(${tip.scale})`;
  if (!reduced.matches && !document.hidden && !cordFrame && (drag || now < settleUntil)) {
    cordFrame = requestAnimationFrame(drawCord);
  }
}

function moveCord() {
  const toLocal = cordSpace();
  const space = { width: cord.clientWidth, height: cord.clientHeight };
  const boardRect = board.getBoundingClientRect();
  space.floor = compact.matches
    ? toLocal(boardRect.left + boardRect.width / 2, boardRect.bottom).y - 11
    : space.height - 8;
  bounds = space;
  settleUntil = performance.now() + 1050;
  origin = center(grommet, toLocal);
  const target = drag ? hover : active;
  if (target) {
    const jack = center(target.querySelector('.jack'), toLocal);
    cordTarget = { ...jack, angle: jack.x - origin.x < 80 ? -105 : -61, scale: .80 };
    if (seating && seating.x === undefined) {
      const dx = seating.from.x - jack.x;
      const dy = seating.from.y - jack.y;
      const gain = Math.min(1, 4.3 / (Math.hypot(dx, dy) || 1));
      seating.x = dx * gain;
      seating.y = dy * gain;
      seating.angle = Math.max(-26, Math.min(26, seating.from.angle - cordTarget.angle));
    }
  } else if (drag) {
    const cursor = toLocal(drag.x, drag.y);
    cordTarget = {
      x: Math.max(0, Math.min(space.width, cursor.x)),
      y: Math.max(0, Math.min(space.height + 30, cursor.y)),
      angle: drag.angle,
      scale: 1,
    };
  } else {
    const dock = center(cradle, toLocal);
    cordTarget = { x: dock.x + 30, y: dock.y - 3, angle: -4, scale: 1 };
  }
  if ((reduced.matches || (active && !drag)) && cordFrame) {
    cancelAnimationFrame(cordFrame);
    cordFrame = 0;
  }
  if (!cordFrame) drawCord();
}

function changeState(state) {
  bench.dataset.state = state;
  document.body.dataset.state = state;
  if (state === 'ready' || state === 'interrupted') wall.onEvent(state === 'ready' ? 'delivered' : 'disconnected');
  panel.refresh();
}

function scatterSparks(socket) {
  const jack = socket.querySelector('.jack');
  const sparks = document.createElement('span');
  sparks.className = 'sparks';
  sparks.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 9; i++) {
    const spark = document.createElement('i');
    const angle = (i + Math.random() * .6) / 9 * Math.PI * 2;
    const distance = 17 + Math.random() * 23;
    spark.style.setProperty('--spark-x', `${Math.cos(angle) * distance}px`);
    spark.style.setProperty('--spark-y', `${Math.sin(angle) * distance}px`);
    spark.style.setProperty('--spark-angle', `${angle}rad`);
    spark.style.animationDuration = `${200 + Math.random() * 125}ms`;
    sparks.append(spark);
  }
  jack.append(sparks);
  setTimeout(() => sparks.remove(), 330);
}

function plugClunk() {
  for (const effect of clunk) effect.cancel();
  clunk = [
    bench.animate([
      { translate: '0 0' },
      { translate: '2px 1px', offset: .2 },
      { translate: '-1.5px 0', offset: .43 },
      { translate: '.5px -.5px', offset: .72 },
      { translate: '0 0' },
    ], { duration: 155 }),
    beam.animate([
      { opacity: .29 },
      { opacity: .67, offset: .19 },
      { opacity: .29 },
    ], { duration: 310, easing: 'ease-out' }),
    bench.animate([
      { '--dolly': 1 },
      { '--dolly': 1.045, offset: .38 },
      { '--dolly': 1 },
    ], { duration: 680, easing: 'ease-in-out' }),
  ];
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(15);
}

function connect(socket, auto = false, restore = false, showActions = false) {
  const key = socket.dataset.route;
  panel.stopShortcut();
  if (offline && key !== 'secret' && !savedLines.has(key)) {
    announce('Not saved on this device. Reconnect to open {page}.', undefined, { page: routes[key].label });
    sound.mechanism('detent');
    moveCord();
    return;
  }
  if (!panel.canPatch(key, auto)) { moveCord(); return; }
  if (key !== 'secret') delete bench.dataset.echo;
  skipOpening();
  clearTimeout(timer);
  clearTimeout(cue);
  finishReception = null;
  revealControls = showActions;
  ++revision;
  active = socket;
  for (const choice of sockets) {
    choice.setAttribute('aria-pressed', String(choice === active));
    choice.classList.remove('is-striking');
  }
  clearDestination();
  reset.hidden = false;
  bench.dataset.phase = '';
  changeState('patched');
  const automatic = panel.patched(key, auto);
  panel.refresh();
  loadPhoto(key).then((image) => { if (image) photos.set(key, image); });
  announce(offline && key !== 'secret' ? 'Saved copy of {line} connected. Pull Print to receive the photograph.'
    : 'Line connected to {line}. Pull Print to receive the photograph.', undefined,
  { line: key === 'secret' ? 'the unmarked jack' : routes[key].label });
  if (!restore) sound.mechanism('patch');
  if (!restore) {
    wall.onEvent('connect');
    if (key === 'secret') {
      achievements.award('secret');
      wall.onEvent('secret');
    }
  }
  if (!restore && !reduced.matches) {
    if (tip) seating = { start: performance.now(), from: tip };
    scatterSparks(socket);
    plugClunk();
  }
  if (automatic) receive(restore);
  else if (!reduced.matches) {
    socket.classList.add('is-striking');
    bench.dataset.phase = 'patch';
  }
  moveCord();
}

function receive(restore = false) {
  if (!active || bench.dataset.state !== 'patched') return;
  const socket = active;
  const current = ++revision;
  const key = socket.dataset.route;
  const last = key === 'secret';
  const line = last ? secret : routes[key];
  const exposure = { seed: hash(`${seed}/${key}`), haunted, last, scene: line.scene };
  let renderedImage;
  let phase;
  const paint = () => {
    renderedImage = photos.get(key);
    drawExposure(print, { ...exposure, image: renderedImage });
  };

  announce(last ? 'Receiving on the unmarked line.' : 'Receiving from {line}.', undefined, { line: line.label });

  const complete = () => {
    clearTimeout(cue);
    clearTimeout(timer);
    stopFeed();
    if (phase !== 'feed' || renderedImage !== photos.get(key)) paint();
    phase = 'complete';
    finishReception = null;
    if (!last) {
      destination.href = line.href;
      destinationLabel = line.label.replace(/^The /, 'the ');
      destination.hidden = false;
    }
    setPrintCopy(line.note, last ? 'The missing operator’s last photograph.' : 'A developed photograph from {line}.', line.label);
    reset.hidden = false;
    flip.hidden = false;
    bench.dataset.phase = '';
    changeState('ready');
    achievements.develop(key);
    if (!restore) sound.complete();
    announce(last ? 'Last print received. {note} Plug another line to continue.' : 'Print received. {note} The destination key is ready.',
      last ? 'Last print received. Plug another line.' : 'Print complete. Destination ready.', { note: line.note });
    moveCord();
    if (compact.matches && revealControls) {
      const action = last ? reset : destination;
      if (action.getBoundingClientRect().bottom > innerHeight) action.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' });
    }
  };

  if (!restore) sound.connect(reduced.matches);
  if (reduced.matches || restore) {
    complete();
  } else {
    // Commit the reset so switching sockets restarts the discharge and feed.
    bench.dataset.phase = '';
    socket.classList.remove('is-striking');
    void bench.offsetHeight;
    socket.classList.add('is-striking');
    changeState('receiving');
    bench.dataset.phase = 'eject';
    finishReception = complete;
    cue = setTimeout(() => {
      paint();
      phase = 'feed';
      setPrintCopy('Receiving photograph…', 'A partially received photograph of the exchange.');
      bench.dataset.phase = 'feed';
      startFeed();
    }, 120);
    timer = setTimeout(complete, 1710);
  }

  loadPhoto(key).then((found) => {
    if (found) photos.set(key, found);
    if (current !== revision || phase !== 'complete' || !found || renderedImage === found) return;
    fadeExposure(paint);
  });
}

function socketAt(event) {
  let nearest = null;
  let limit = event.pointerType === 'touch' ? 42 : 40;
  for (const socket of sockets) {
    const jack = socket.querySelector('.jack').getBoundingClientRect();
    const distance = Math.hypot(event.clientX - jack.left - jack.width / 2, event.clientY - jack.top - jack.height / 2);
    if (distance < limit) {
      nearest = socket;
      limit = distance;
    }
  }
  return nearest;
}

function markDropTarget(socket) {
  if (hover === socket) return;
  hover?.classList.remove('is-drop-target');
  hover = socket;
  hover?.classList.add('is-drop-target');
}

function grabCord(event) {
  if (drag || event.button !== 0) return;
  event.preventDefault();
  plug.setPointerCapture(event.pointerId);
  const stay = active;
  if (stay) disconnect();
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, angle: tip?.angle ?? -20, ignore: stay };
  bench.classList.add('is-dragging');
  sound.rustle();
  markDropTarget(stay ? null : socketAt(event));
  moveCord();
}
plug.addEventListener('pointerdown', grabCord);
cordGrab.addEventListener('pointerdown', grabCord);

plug.addEventListener('pointermove', (event) => {
  if (drag?.id !== event.pointerId) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  drag.angle = Math.max(-70, Math.min(30, .68 * drag.angle + .32 * (-20 + dy * .65 - dx * .2)));
  drag.x = event.clientX;
  drag.y = event.clientY;
  sound.rustle();
  const next = socketAt(event);
  if (next !== drag.ignore) drag.ignore = null;
  markDropTarget(next === drag.ignore ? null : next);
  moveCord();
});

function endDrag(event) {
  if (drag?.id !== event.pointerId) return;
  const ignored = drag.ignore;
  drag = null;
  bench.classList.remove('is-dragging');
  const socket = event.type === 'pointerup' ? socketAt(event) : null;
  markDropTarget(null);
  if (socket && socket !== ignored) {
    connect(socket);
  } else {
    moveCord();
  }
}

for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) plug.addEventListener(type, endDrag);
for (const socket of sockets) socket.addEventListener('click', (event) => connect(socket, event.detail === 0 && panel.keyboardBypass(), false, event.detail > 0));
shortcut.addEventListener('click', (event) => {
  skipOpening();
  // Offline, take the suggested line if it is saved, else the first saved line.
  const target = !offline || savedLines.has(suggested.dataset.route) ? suggested
    : sockets.find((socket) => savedLines.has(socket.dataset.route));
  if (!target) { announce('Nothing is saved on this device yet. Reconnect to open any page.'); return; }
  if (active) disconnect();
  panel.runShortcut(target.dataset.route, () => connect(target, true, false, event.detail > 0));
});

// Honest line state: navigator.onLine plus the service worker cache decide which jacks still work.
const offlineNote = document.querySelector('#offline-note');
const savedLines = new Set();
let offline = false;
let lineCheck = 0;
async function checkLine(announceChange) {
  const check = ++lineCheck;
  const nowOffline = !navigator.onLine;
  const saved = new Set();
  if (nowOffline && 'caches' in window) {
    await Promise.all(dialRoutes.map(async (key) => {
      if (await caches.match(routes[key].href).catch(() => null)) saved.add(key);
    }));
  }
  if (check !== lineCheck) return;
  const changed = nowOffline !== offline;
  offline = nowOffline;
  savedLines.clear();
  for (const key of saved) savedLines.add(key);
  offlineNote.hidden = !offline;
  document.body.toggleAttribute('data-offline', offline);
  renderLines();
  panel.setOffline(offline);
  if (offline && active && active.dataset.route !== 'secret' && !savedLines.has(active.dataset.route)) disconnect();
  if (changed || (offline && announceChange)) {
    announce(offline ? 'NO DIAL TONE: you are offline.' : 'DIAL TONE RESTORED.');
  }
}
function renderLines() {
  for (const socket of sockets) {
    const key = socket.dataset.route;
    if (key === 'secret') continue;
    const dead = offline && !savedLines.has(key);
    socket.classList.toggle('is-dead', dead);
    socket.classList.toggle('is-saved', offline && !dead);
    if (offline) socket.dataset.mark = t(dead ? 'not saved' : 'saved');
    else delete socket.dataset.mark;
    socket.setAttribute('aria-description', offline ? (dead ? t('Not saved on this device.') : t('Saved on this device.')) : '');
  }
}
addEventListener('online', () => checkLine());
addEventListener('offline', () => checkLine());
checkLine(true);
function disconnect() {
  ++revision;
  clearTimeout(timer);
  clearTimeout(cue);
  finishReception = null;
  active = null;
  seating = null;
  delete bench.dataset.echo;
  try { if (history.state?.exposure) history.replaceState(null, ''); } catch {}
  for (const socket of sockets) {
    socket.setAttribute('aria-pressed', 'false');
    socket.classList.remove('is-striking');
  }
  clearDestination();
  reset.hidden = true;
  setPrintCopy('Transmission interrupted.', 'A partially received photograph of the exchange.');
  drawExposure(print, { ...initial, image: photos.get('home') });
  print.parentElement.querySelector('.prior-exposure')?.remove();
  bench.dataset.phase = '';
  changeState('interrupted');
  panel.patched('');
  sound.mechanism('release');
  announce('Line disconnected. Choose another socket.');
  moveCord();
}
reset.addEventListener('click', () => {
  disconnect();
  suggested.focus();
});
destination.addEventListener('click', (event) => {
  try { history.replaceState({ exposure: active?.dataset.route }, ''); } catch {}
  if (reduced.matches || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  const next = destination.href;
  document.body.classList.add('leaving-room');
  setTimeout(() => location.assign(next), 390);
});
addEventListener('pageshow', () => document.body.classList.remove('leaving-room'));
const resize = new ResizeObserver(() => {
  if (!drag) tip = null;
  moveCord();
});
resize.observe(bench);
resize.observe(board);
// The teletype can reflow the sockets while the outside of the board stays the same size.
for (const part of board.querySelectorAll('.board-heading, .instrument-panel, .power-bay, .sockets, .archive-jacks')) {
  resize.observe(part);
}
board.addEventListener('animationend', moveCord);
document.addEventListener('visibilitychange', moveCord);
reduced.addEventListener('change', () => {
  if (reduced.matches) {
    skipOpening();
    for (const effect of clunk) effect.cancel();
    print.parentElement.querySelector('.prior-exposure')?.remove();
    finishReception?.();
  }
  moveCord();
});
moveCord();
const recovered = sockets.find((socket) => socket.dataset.route === history.state?.exposure);
if (recovered) connect(recovered, true, true);

bench.addEventListener('pointerover', (event) => {
  if (reduced.matches || event.pointerType === 'touch' || event.buttons) return;
  const part = event.target.closest('[title]');
  if (part && part !== event.relatedTarget?.closest?.('[title]')) sound.mechanism('hover');
});
