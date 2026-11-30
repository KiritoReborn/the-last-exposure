const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const depthLayers = [...document.querySelectorAll('[data-depth]')];
const tiltButton = document.querySelector('[data-tilt-toggle]');
const tiltStatus = document.querySelector('.tilt-status');
function moveDepthLayers(x, y) {
  for (const layer of depthLayers) {
    const depth = Number(layer.dataset.depth) || 0;
    layer.style.translate = `${x * depth * 14}px ${y * depth * 12}px ${depth * 5}px`;
  }
}

function resetDepthLayers() {
  moveDepthLayers(0, 0);
  const plaque = document.querySelector('.plaque');
  if (plaque) plaque.style.transform = '';
}

function handlePointerMove(event) {
  if (reducedMotion.matches || event.pointerType === 'touch') return;
  moveDepthLayers(
    (event.clientX / window.innerWidth - 0.5) * 2,
    (event.clientY / window.innerHeight - 0.5) * 2,
  );

  const plaque = document.querySelector('.plaque');
  if (!plaque) return;
  const bounds = plaque.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
  const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
  plaque.style.setProperty('--glint-x', `${x * 100}%`);
  plaque.style.setProperty('--glint-y', `${y * 100}%`);
  plaque.style.transform = `rotateX(${(0.5 - y) * 2}deg) rotateY(${(x - 0.5) * 2.5}deg)`;
}

document.addEventListener('pointermove', handlePointerMove, { passive: true });
document.addEventListener('pointerleave', resetDepthLayers);
window.addEventListener('blur', resetDepthLayers);
reducedMotion.addEventListener('change', resetDepthLayers);

if (tiltButton) {
  const canTilt = 'DeviceOrientationEvent' in window
    && window.matchMedia('(pointer: coarse)').matches
    && !reducedMotion.matches;
  if (canTilt) {
    tiltButton.hidden = false;
    tiltButton.addEventListener('click', async () => {
      try {
        if (tiltButton.getAttribute('aria-pressed') === 'true') {
          window.removeEventListener('deviceorientation', orientation);
          tiltButton.setAttribute('aria-pressed', 'false');
          tiltButton.textContent = 'Enable tilt';
          resetDepthLayers();
          return;
        }
        if (typeof DeviceOrientationEvent.requestPermission === 'function') {
          const permission = await DeviceOrientationEvent.requestPermission();
          if (permission !== 'granted') {
            if (tiltStatus) tiltStatus.textContent = 'Device tilt was not enabled. Pointer depth remains available.';
            return;
          }
        }
        restingPitch = undefined;
        window.addEventListener('deviceorientation', orientation, { passive: true });
        tiltButton.setAttribute('aria-pressed', 'true');
        tiltButton.textContent = 'Tilt on';
      } catch {
        if (tiltStatus) tiltStatus.textContent = 'Device tilt could not be enabled. Pointer depth remains available.';
      }
    });
  }
}
let restingPitch;
function orientation(event) {
  if (event.beta == null || event.gamma == null || reducedMotion.matches) return;
  restingPitch ??= event.beta;
  moveDepthLayers(
    Math.max(-1, Math.min(1, event.gamma / 28)),
    Math.max(-1, Math.min(1, (event.beta - restingPitch) / 30)),
  );
}

const counter = document.querySelector('#visit-digits');
if (counter) {
  const countFromLabel = Number(counter.getAttribute('aria-label')?.match(/\d+/)?.[0]);
  const countFromDigits = Number(counter.textContent.replace(/\D/g, '')) || 0;
  const count = Number.isFinite(countFromLabel) && countFromLabel > 0
    ? countFromLabel
    : countFromDigits;
  const digits = String(Math.min(9999, Math.max(0, count))).padStart(4, '0');
  const fragment = document.createDocumentFragment();

  for (const digit of digits) {
    const cell = document.createElement('span');
    const strip = document.createElement('span');
    cell.className = 'roll-cell';
    cell.setAttribute('aria-hidden', 'true');
    strip.className = 'roll-strip';
    for (let value = 0; value < 10; value += 1) {
      const step = document.createElement('span');
      step.textContent = String(value);
      strip.append(step);
    }
    cell.append(strip);
    fragment.append(cell);
    requestAnimationFrame(() => {
      strip.style.transform = `translateY(-${Number(digit) * 10}%)`;
    });
  }
  counter.replaceChildren(fragment);
}

const book = document.querySelector('[data-logbook]');
const turnButton = document.querySelector('[data-turn-page]');
if (book && turnButton) {
  const firstLeaf = book.querySelector('.ledger-leaf--one');
  const secondLeaf = book.querySelector('.ledger-leaf--two');
  if (firstLeaf && secondLeaf) {
    book.classList.add('v3-page-turns');
    firstLeaf.setAttribute('aria-hidden', 'false');
    secondLeaf.setAttribute('aria-hidden', 'true');
    turnButton.hidden = false;
    turnButton.addEventListener('click', () => {
      const showSecond = book.dataset.page !== 'two';
      book.dataset.page = showSecond ? 'two' : 'one';
      firstLeaf.setAttribute('aria-hidden', String(showSecond));
      secondLeaf.setAttribute('aria-hidden', String(!showSecond));
      turnButton.setAttribute('aria-pressed', String(showSecond));
      turnButton.textContent = showSecond ? 'Return to the first page' : 'Turn to the next page';
    });
  }
}

const prints = [...document.querySelectorAll('[data-print]')];
if (prints.length && !reducedMotion.matches) {
  document.body.classList.add('v3-enhanced');
  const states = prints.map((element) => {
    const baseAngle = Number.parseFloat(getComputedStyle(element).getPropertyValue('--hang')) || 0;
    const state = {
      element,
      baseAngle,
      angle: baseAngle,
      angleVelocity: 0,
      targetAngle: baseAngle,
      x: 0,
      xVelocity: 0,
      targetX: 0,
      y: 0,
      yVelocity: 0,
      targetY: 0,
      z: 0,
      zVelocity: 0,
      targetZ: 0,
      dragStartX: 0,
      dragStartY: 0,
      dragging: false,
      dragged: false,
      wasDragged: false,
    };

    element.style.setProperty('--swing-angle', `${baseAngle}deg`);
    element.addEventListener('pointerenter', (event) => {
      if (state.dragging || reducedMotion.matches) return;
      const rect = element.getBoundingClientRect();
      const side = (event.clientX - rect.left) / rect.width - 0.5;
      state.targetAngle = Math.max(-2.7, Math.min(2.7, state.baseAngle + side * 2.5));
      wakeSpring();
    });
    element.addEventListener('pointerleave', () => {
      if (state.dragging) return;
      state.targetAngle = state.baseAngle;
      wakeSpring();
    });
    element.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || !event.isPrimary || reducedMotion.matches) return;
      state.dragging = true;
      state.dragged = false;
      state.wasDragged = false;
      state.dragStartX = event.clientX;
      state.dragStartY = event.clientY;
      element.classList.add('is-dragging');
      element.setPointerCapture(event.pointerId);
    });
    element.addEventListener('dragstart', (event) => event.preventDefault());
    element.addEventListener('pointermove', (event) => {
      if (!state.dragging) return;
      const dx = event.clientX - state.dragStartX;
      const dy = event.clientY - state.dragStartY;
      if (Math.abs(dx) + Math.abs(dy) > 5) state.dragged = true;
      state.targetX = dx;
      state.targetY = dy;
      state.targetZ = Math.min(160, Math.max(0, -dy * 0.65));
      state.targetAngle = Math.max(-2.7, Math.min(2.7, state.baseAngle + dx * 0.03 + dy * 0.012));
      wakeSpring();
    });
    const finishDrag = () => {
      if (!state.dragging) return;
      state.dragging = false;
      element.classList.remove('is-dragging');
      state.wasDragged = state.dragged;
      state.targetAngle = state.baseAngle;
      state.targetX = 0;
      state.targetY = 0;
      state.targetZ = 0;
      wakeSpring();
    };
    element.addEventListener('pointerup', finishDrag);
    element.addEventListener('pointercancel', finishDrag);
    element.addEventListener('lostpointercapture', finishDrag);
    element.addEventListener('click', (event) => {
      if (!state.wasDragged) return;
      state.wasDragged = false;
      if (event.detail === 0) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
    return state;
  });

  let springFrame = 0;
  let previousTime = 0;
  function wakeSpring() {
    if (!springFrame) springFrame = requestAnimationFrame(stepSprings);
  }
  function stepSprings(time) {
    const dt = Math.min(0.032, previousTime ? (time - previousTime) / 1000 : 0.016);
    previousTime = time;
    let active = false;
    for (const state of states) {
      const ease = (value, velocity, target) => {
        velocity += (target - value) * 220 * dt;
        velocity *= Math.exp(-22 * dt);
        value += velocity * dt;
        if (Math.abs(target - value) < 0.025 && Math.abs(velocity) < 0.08) {
          value = target;
          velocity = 0;
        } else {
          active = true;
        }
        return [value, velocity];
      };
      [state.angle, state.angleVelocity] = ease(state.angle, state.angleVelocity, state.targetAngle);
      [state.x, state.xVelocity] = ease(state.x, state.xVelocity, state.targetX);
      [state.y, state.yVelocity] = ease(state.y, state.yVelocity, state.targetY);
      [state.z, state.zVelocity] = ease(state.z, state.zVelocity, state.targetZ);
      state.element.style.setProperty('--swing-angle', `${state.angle}deg`);
      state.element.style.setProperty('--drag-x', `${state.x}px`);
      state.element.style.setProperty('--drag-y', `${state.y}px`);
      state.element.style.setProperty('--lift-z', `${state.z}px`);
    }
    previousTime = time;
    springFrame = active ? requestAnimationFrame(stepSprings) : 0;
  }
}
