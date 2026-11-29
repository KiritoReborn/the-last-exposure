import { addressSize, matchRoute, routes, sanitizePath, secret } from './routes.js';
import { drawExposure, hash, loadPhoto } from './photograph.js';
import { createSound } from './sound.js';

const rawPath = window.location.pathname;
const address = document.querySelector('#missing-path');
const displayPath = sanitizePath(rawPath);
const segments = displayPath.match(/[^/]*\/|[^/]+$/g) ?? [];
address.replaceChildren();
for (const segment of segments) {
  address.append(segment);
  if (segment.endsWith('/')) address.append(document.createElement('wbr'));
}
address.closest('h1').className = addressSize(displayPath);

const bench = document.querySelector('#workbench');
const print = document.querySelector('#photograph');
const note = document.querySelector('#print-note');
const destination = document.querySelector('#destination');
const status = document.querySelector('#line-status');
const plug = document.querySelector('#plug');
const grommet = document.querySelector('.grommet');
const cradle = document.querySelector('.cradle');
const sockets = [...document.querySelectorAll('.socket')];
const paths = [...document.querySelectorAll('#cord path')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const toggle = document.querySelector('#sound-toggle');
const sound = createSound(toggle);
toggle.hidden = false;

const match = matchRoute(rawPath);
const suggested = sockets.find((socket) => socket.dataset.route === (match ?? 'home'));
const suggestion = suggested.querySelector('.suggestion');
suggestion.textContent = match ? 'closest match' : 'suggested';
suggestion.hidden = false;
suggested.classList.add('is-suggested');

let haunted = false;
try {
  const key = 'forgotten-exchange.visits';
  const visits = Math.min(3, (Number(localStorage.getItem(key)) || 0) + 1);
  haunted = visits >= 3;
  localStorage.setItem(key, String(visits));
} catch {
  // Storage can be disabled without disabling the receiver.
}

let active = null;
let drag = null;
let hover = null;
let cue;
let timer;
let finishReception;
let revision = 0;
let cordFrame = 0;
let cordTarget;
let tip;
let origin;
const photos = new Map();
const seed = hash(rawPath);
const initial = { seed, scene: routes.home.scene, partial: true, haunted };
drawExposure(print, initial);
bench.hidden = false;

const loadingHome = loadPhoto('home').then((image) => {
  if (image) photos.set('home', image);
  if (image && revision === 0) drawExposure(print, { ...initial, image });
});
loadingHome.then(() => {
  for (const key of [...Object.keys(routes), 'secret']) {
    if (key === 'home') continue;
    loadPhoto(key).then((image) => {
      if (image) photos.set(key, image);
    });
  }
});

function center(element, space) {
  const bounds = element.getBoundingClientRect();
  return { x: bounds.left + bounds.width / 2 - space.left, y: bounds.top + bounds.height / 2 - space.top };
}

function drawCord(now = performance.now()) {
  cordFrame = 0;
  const ease = reduced.matches || !tip ? 1 : drag ? .68 : .24;
  const distance = tip ? Math.hypot(cordTarget.x - tip.x, cordTarget.y - tip.y) : 0;
  if (!tip || ease === 1 || (distance < .35 && Math.abs(cordTarget.angle - tip.angle) < .35)) {
    tip = { ...cordTarget };
  } else {
    for (const key of ['x', 'y', 'angle', 'scale']) tip[key] += (cordTarget[key] - tip[key]) * ease;
    cordFrame = requestAnimationFrame(drawCord);
  }

  const radians = tip.angle * Math.PI / 180;
  const tail = 62 * tip.scale;
  const end = { x: tip.x - tail * Math.cos(radians), y: tip.y - tail * Math.sin(radians) };
  const dx = end.x - origin.x;
  const dy = end.y - origin.y;
  const swaying = !active && !drag && !reduced.matches && !document.hidden;
  const sag = Math.max(38, Math.min(107, Math.hypot(dx, dy) * .36)) +
    (swaying ? Math.sin(now / 1150) * 2.8 : 0);
  const low = Math.max(origin.y, end.y) + sag;
  const lead = Math.max(24, Math.min(82, sag));
  const shape = `M ${origin.x} ${origin.y} C ${origin.x + dx * .27} ${low}, ${end.x - Math.cos(radians) * lead} ${end.y - Math.sin(radians) * lead + sag * .55}, ${end.x} ${end.y}`;
  for (const path of paths) path.setAttribute('d', shape);
  plug.style.transform = `translate(${tip.x - 66}px, ${tip.y - 23}px) rotate(${tip.angle}deg) scaleX(${tip.scale})`;
  if (swaying && !cordFrame) cordFrame = requestAnimationFrame(drawCord);
}

function moveCord() {
  const bounds = bench.getBoundingClientRect();
  const space = {
    left: bounds.left + bench.clientLeft,
    top: bounds.top + bench.clientTop,
    width: bench.clientWidth,
    height: bench.clientHeight,
  };
  origin = center(grommet, space);
  const target = drag ? hover : active;
  if (target) {
    cordTarget = { ...center(target.querySelector('.jack'), space), angle: -52, scale: .84 };
  } else if (drag) {
    cordTarget = {
      x: Math.max(0, Math.min(space.width, drag.x - space.left)),
      y: Math.max(0, Math.min(space.height + 30, drag.y - space.top)),
      angle: -19,
      scale: 1,
    };
  } else {
    const dock = center(cradle, space);
    cordTarget = { x: dock.x + 33, y: dock.y - 3, angle: -4, scale: 1 };
  }
  if (reduced.matches && cordFrame) {
    cancelAnimationFrame(cordFrame);
    cordFrame = 0;
  }
  if (!cordFrame) drawCord();
}

function changeState(state) {
  bench.dataset.state = state;
  document.body.dataset.state = state;
}

function connect(socket, fromKeyboard = false) {
  clearTimeout(timer);
  clearTimeout(cue);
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

  active = socket;
  for (const choice of sockets) {
    choice.setAttribute('aria-pressed', String(choice === active));
    choice.classList.remove('is-striking');
  }
  destination.hidden = true;
  status.textContent = last ? 'Receiving on the unmarked line.' : `Receiving from ${line.label}.`;
  bench.dataset.phase = '';
  changeState('interrupted');
  moveCord();

  const complete = () => {
    clearTimeout(cue);
    clearTimeout(timer);
    if (phase !== 'feed' || renderedImage !== photos.get(key)) paint();
    phase = 'complete';
    finishReception = null;
    note.textContent = line.note;
    print.setAttribute('aria-label', last ? 'The missing operator’s last photograph.' : `A developed photograph from ${line.label}.`);
    if (!last) {
      destination.href = line.href;
      destination.textContent = `Go to ${line.label}`;
      destination.hidden = false;
    }
    bench.dataset.phase = '';
    changeState('ready');
    sound.complete();
    status.textContent = last ? `Last print received. ${line.note}` : `Print received. ${line.note} Go to ${line.label} is beside the print.`;
    if (fromKeyboard && !last && document.activeElement === socket) destination.focus();
  };

  sound.connect(reduced.matches, () => current === revision);
  if (reduced.matches) {
    complete();
  } else {
    // Commit the reset so switching sockets restarts the discharge and feed.
    void bench.offsetHeight;
    socket.classList.add('is-striking');
    changeState('receiving');
    bench.dataset.phase = 'eject';
    finishReception = complete;
    cue = setTimeout(() => {
      paint();
      phase = 'feed';
      note.textContent = 'Receiving photograph…';
      bench.dataset.phase = 'feed';
    }, 120);
    timer = setTimeout(complete, 1710);
  }

  loadPhoto(key).then((found) => {
    if (found) photos.set(key, found);
    if (current === revision && phase === 'complete' && found && renderedImage !== found) paint();
  });
}

function socketAt(event) {
  return sockets.find((socket) => {
    const bounds = socket.getBoundingClientRect();
    return event.clientX >= bounds.left && event.clientX <= bounds.right &&
      event.clientY >= bounds.top && event.clientY <= bounds.bottom;
  }) ?? null;
}

function markDropTarget(socket) {
  if (hover === socket) return;
  hover?.classList.remove('is-drop-target');
  hover = socket;
  hover?.classList.add('is-drop-target');
}

plug.addEventListener('pointerdown', (event) => {
  if (drag || event.button !== 0) return;
  event.preventDefault();
  plug.setPointerCapture(event.pointerId);
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  bench.classList.add('is-dragging');
  markDropTarget(socketAt(event));
  moveCord();
});

plug.addEventListener('pointermove', (event) => {
  if (drag?.id !== event.pointerId) return;
  drag.x = event.clientX;
  drag.y = event.clientY;
  markDropTarget(socketAt(event));
  moveCord();
});

function endDrag(event) {
  if (drag?.id !== event.pointerId) return;
  drag = null;
  bench.classList.remove('is-dragging');
  const socket = event.type === 'pointerup' ? socketAt(event) : null;
  markDropTarget(null);
  if (socket) {
    socket.focus({ preventScroll: true });
    connect(socket);
  } else {
    moveCord();
  }
}

for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) plug.addEventListener(type, endDrag);
for (const socket of sockets) socket.addEventListener('click', (event) => connect(socket, event.detail === 0));
new ResizeObserver(moveCord).observe(bench);
document.querySelector('.board').addEventListener('animationend', moveCord);
document.addEventListener('visibilitychange', moveCord);
reduced.addEventListener('change', () => {
  if (reduced.matches) finishReception?.();
  moveCord();
});
moveCord();
