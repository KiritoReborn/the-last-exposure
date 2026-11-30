import { photoIds } from './routes.js';

export function startScope(bench, reduced) {
  const scope = bench.querySelector('#line-scope');
  const ink = scope.getContext('2d');
  if (!ink) return;
  const { width, height } = scope;
  let visible = false;
  let frame = 0;

  function paint(time = 0) {
    frame = 0;
    const powered = bench.dataset.warm === 'true';
    const settled = ['patched', 'receiving', 'ready'].includes(bench.dataset.state);
    const ring = bench.dataset.ringing === 'true';
    const amplitude = !powered ? 0 : settled ? 1.8 : ring ? 12 : 5;
    const phase = reduced.matches ? 0 : time / (settled ? 420 : 140);
    ink.clearRect(0, 0, width, height);
    ink.beginPath();
    ink.lineWidth = 1;
    ink.strokeStyle = '#62775875';
    for (let x = 0; x < width; x += 19) {
      ink.moveTo(x + .5, 0);
      ink.lineTo(x + .5, height);
    }
    ink.moveTo(0, height / 2 + .5);
    ink.lineTo(width, height / 2 + .5);
    ink.stroke();
    ink.beginPath();
    ink.strokeStyle = powered ? '#c8dc91' : '#53704e';
    ink.lineWidth = 1.7;
    for (let x = 0; x <= width; x += 2) {
      const signal = Math.sin(x / 12 + phase) * .62 + Math.sin(x / 5 - phase * .8) * .32;
      const y = height / 2 + signal * amplitude;
      if (x === 0) ink.moveTo(x, y);
      else ink.lineTo(x, y);
    }
    ink.stroke();
    if (visible && powered && !settled && !reduced.matches) frame = requestAnimationFrame(paint);
  }

  function refresh() {
    if (frame) cancelAnimationFrame(frame);
    paint();
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }).observe(scope);
  new MutationObserver(refresh).observe(bench, {
    attributes: true, attributeFilter: ['data-warm', 'data-state', 'data-ringing'],
  });
  reduced.addEventListener('change', refresh);
  refresh();
}

export function startRotary(bench, reduced, onDigit) {
  const wheel = bench.querySelector('.finger-wheel');
  const dial = wheel.parentElement;
  const readout = dial.querySelector('.dial-readout');
  const buttons = [...wheel.querySelectorAll('[data-digit]')];
  let recent = '';
  let clearReadout;
  let turnAnimation;
  let drag;
  let acceptedPointer = false;

  function dialDigit(button, fromDrag = false) {
    const digit = button.dataset.digit;
    recent = (recent + digit).slice(-3);
    readout.textContent = recent;
    clearTimeout(clearReadout);
    clearReadout = setTimeout(() => {
      recent = '';
      readout.textContent = 'Dial';
    }, 3000);
    if (!fromDrag && !reduced.matches) {
      turnAnimation?.cancel();
      const throwAngle = (buttons.indexOf(button) + 2) * 17;
      turnAnimation = wheel.animate([
        { rotate: '0deg' },
        { rotate: `${throwAngle}deg`, offset: .34, easing: 'cubic-bezier(.22,.7,.32,1)' },
        { rotate: '0deg' },
      ], { duration: 520, easing: 'ease-out' });
    }
    onDigit(digit, recent === '404');
    if (recent === '404') recent = '';
  }

  function focusDigit(button) {
    for (const item of buttons) item.tabIndex = item === button ? 0 : -1;
    button.focus({ preventScroll: true });
  }
  wheel.addEventListener('focusin', (event) => {
    if (buttons.includes(event.target)) {
      for (const item of buttons) item.tabIndex = item === event.target ? 0 : -1;
    }
  });
  wheel.addEventListener('keydown', (event) => {
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      const button = buttons.find((item) => item.dataset.digit === event.key);
      focusDigit(button);
      dialDigit(button);
      return;
    }
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    focusDigit(buttons[(buttons.indexOf(event.target) + step + buttons.length) % buttons.length]);
  });

  wheel.addEventListener('pointerdown', (event) => {
    const button = event.target.closest('[data-digit]');
    if (!button || event.button !== 0 || drag) return;
    acceptedPointer = false;
    if (reduced.matches) return;
    turnAnimation?.cancel();
    const box = dial.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    drag = {
      id: event.pointerId, button, cx, cy, travelled: 0,
      previous: Math.atan2(event.clientY - cy, event.clientX - cx),
    };
    button.setPointerCapture(event.pointerId);
  });
  wheel.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag?.id || reduced.matches) return;
    const angle = Math.atan2(event.clientY - drag.cy, event.clientX - drag.cx);
    const delta = angle - drag.previous;
    drag.previous = angle;
    drag.travelled += Math.atan2(Math.sin(delta), Math.cos(delta)) * 180 / Math.PI;
    wheel.classList.add('is-turning');
    wheel.style.setProperty('--dial-turn', `${Math.max(-220, Math.min(280, drag.travelled))}deg`);
  });
  function release(event) {
    if (event.pointerId !== drag?.id) return;
    const { button, travelled } = drag;
    drag = null;
    wheel.classList.remove('is-turning');
    wheel.style.removeProperty('--dial-turn');
    if (event.type === 'pointerup' && Math.abs(travelled) >= 12) {
      acceptedPointer = true;
      dialDigit(button, true);
    }
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) wheel.addEventListener(type, release);
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    turnAnimation?.cancel();
    wheel.classList.remove('is-turning');
    wheel.style.removeProperty('--dial-turn');
  });
  wheel.addEventListener('click', (event) => {
    const button = event.target.closest('[data-digit]');
    if (button && (!acceptedPointer || event.detail === 0)) dialDigit(button);
    acceptedPointer = false;
  });
}

export function makeAchievements(toast, records) {
  const messages = {
    secret: 'Found the unmarked jack',
    rings: 'Rang 5 times',
    echo: 'Dialled 404',
    handset: 'Heard the night operator',
    bell: 'Rang the service bell',
    loupe: 'Read the rack mark through the loupe',
    flip: 'Read the back of a print',
    chalk: 'Found every chalk mark',
    lights: 'Lights out',
  };
  const keys = Object.keys(messages);
  const earned = new Set(keys.filter((key) => recalled(`exchange.achievement.${key}`) === 'yes'));
  const developed = new Set([...photoIds].filter((key) => recalled(`exchange.developed.${key}`) === 'yes'));
  const list = records.querySelector('#discovery-list');
  const count = records.querySelector('#discovery-count');
  const progress = records.querySelector('#developed-progress');
  const progressLabel = records.querySelector('#developed-count');
  const pending = [];
  let ringing = Math.max(0, Math.min(5, Number(recalled('exchange.rings')) || 0));
  let active = false;

  function recalled(key) {
    // The first exchange saved progress for the current tab only.
    try { return localStorage.getItem(key) ?? sessionStorage.getItem(key); } catch { return null; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, value); } catch {
      try { sessionStorage.setItem(key, value); } catch {}
    }
  }
  function render() {
    count.textContent = `${earned.size}/${keys.length}`;
    progressLabel.textContent = `Developed ${developed.size} of ${photoIds.size} prints`;
    progress.value = developed.size;
    list.replaceChildren(...keys.map((key) => {
      const item = document.createElement('li');
      item.toggleAttribute('data-earned', earned.has(key));
      item.textContent = earned.has(key) ? messages[key] : 'Undiscovered';
      return item;
    }));
  }
  render();
  records.hidden = false;

  function showNext() {
    const message = pending.shift();
    active = Boolean(message);
    if (!message) return;
    toast.textContent = message;
    toast.dataset.visible = '';
    setTimeout(() => {
      delete toast.dataset.visible;
      toast.textContent = '';
      setTimeout(showNext, 220);
    }, 2650);
  }
  function award(key) {
    if (earned.has(key)) return;
    earned.add(key);
    save(`exchange.achievement.${key}`, 'yes');
    pending.push(messages[key]);
    if (!active) showNext();
    render();
  }
  return {
    award,
    develop(key) {
      if (developed.has(key)) return;
      developed.add(key);
      save(`exchange.developed.${key}`, 'yes');
      render();
    },
    ring() {
      if (ringing >= 5) return;
      ringing++;
      save('exchange.rings', String(ringing));
      if (ringing === 5) award('rings');
    },
  };
}
