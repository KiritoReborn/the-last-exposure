export function makeConsole({ bench, reduced, sound, announce, translate, onPrint, onPowerOff, onRing, onSelect }) {
  const guard = bench.querySelector('#power-guard');
  const power = bench.querySelector('#main-power');
  const crank = bench.querySelector('#ring-crank');
  const selector = bench.querySelector('#line-selector');
  const lever = bench.querySelector('#print-lever');
  const objective = bench.querySelector('#objective');
  const meters = [...bench.querySelectorAll('.meter')];
  let manual = false;
  let powered = false;
  let carrier = false;
  let ringing = false;
  let pending;
  let shortcut;
  let patch = '';
  let selected = '';
  let crankAngle = 0;
  let offline = false;

  const flag = (el, attr, value) => el.setAttribute(attr, String(value));
  const say = (message, fields) => announce(message, undefined, fields);
  const selectedLabel = () => selector.selectedOptions[0].text;
  function spinCrank(distance, duration = 670) {
    crankAngle += distance;
    crank.style.setProperty('--spin-time', `${duration}ms`);
    crank.style.setProperty('--turn', `${crankAngle}deg`);
  }
  function stopShortcut() {
    if (!shortcut) return;
    shortcut.abort();
    shortcut = null;
    ringing = false;
  }
  function sample(bus, line, signal) {
    meters.forEach((meter, i) => {
      const value = [bus, line, signal][i];
      meter.style.setProperty('--bearing', `${-66 + value * 1.32}deg`);
      meter.querySelector('.meter-value').textContent = `${value} percent`;
    });
  }

  function refresh() {
    const reading = bench.dataset.state;
    const busy = reading === 'receiving' || reading === 'ready';
    flag(power, 'aria-pressed', powered);
    flag(power, 'aria-disabled', guard.getAttribute('aria-pressed') !== 'true');
    flag(crank, 'aria-disabled', !powered);
    flag(crank, 'aria-pressed', carrier || ringing);
    flag(selector, 'aria-disabled', !carrier);
    flag(lever, 'aria-disabled', !patch || busy);
    selector.disabled = !carrier;
    bench.dataset.warm = String(powered);
    bench.dataset.ringing = String(ringing);
    bench.dataset.carrier = String(carrier);
    bench.dataset.line = selected;
    bench.dataset.next = !powered ? 'power' : !carrier ? 'ring' : !selected ? 'select' : !patch ? 'patch' : busy ? '' : 'print';
    const instruction = translate(offline ? 'NO DIAL TONE: you are offline.' : !powered ? 'Power the board' : !carrier ? 'Ring the line'
      : !patch ? 'Patch a jack' : !busy ? 'Pull Print' : '');
    if (objective.textContent !== instruction) objective.textContent = instruction;
    objective.hidden = !instruction;
    bench.querySelector('.selector').style.setProperty('--detent', `${-65 + selector.selectedIndex * 32}deg`);
    for (const socket of bench.querySelectorAll('.socket')) {
      socket.classList.toggle('is-selected', selected === socket.dataset.route);
    }
    bench.dataset.offline = String(offline);
    if (offline) sample(0, 0, 0);
    else sample(powered ? (busy ? 72 : patch ? 55 : 30) : 0,
      carrier ? 64 : ringing ? 38 : 0,
      reading === 'ready' ? 78 : reading === 'receiving' ? 97 : patch ? 57 : powered ? 9 : 0);
  }

  guard.addEventListener('click', () => {
    stopShortcut();
    manual = true;
    const lifted = guard.getAttribute('aria-pressed') !== 'true';
    if (!lifted && powered) { say('Turn off main power before closing the guard.'); return; }
    flag(guard, 'aria-pressed', lifted);
    sound.mechanism('guard');
    say(lifted ? 'Guard lifted. Switch on main power.' : 'Guard closed.');
    refresh();
  });

  power.addEventListener('click', () => {
    stopShortcut();
    if (guard.getAttribute('aria-pressed') !== 'true') {
      sound.mechanism('denied');
      say('Lift the guard to reach main power.');
      return;
    }
    manual = true;
    powered = !powered;
    sound.mechanism(powered ? 'power' : 'powerOff');
    if (!powered) {
      clearTimeout(pending);
      carrier = false;
      ringing = false;
      selected = '';
      selector.value = '';
      onPowerOff();
    }
    say(powered ? 'Main power on. Lamps warming. Turn the ring crank.' : 'Main power off.');
    refresh();
  });

  function ring(fromDrag = false) {
    stopShortcut();
    if (!powered) { sound.mechanism('denied'); say('Main power is off.'); return; }
    manual = true;
    if (ringing) return;
    if (!fromDrag) spinCrank(720);
    sound.mechanism('ring');
    clearTimeout(pending);
    ringing = true;
    onRing();
    say('Ringing the lost line…');
    refresh();
    const wake = () => {
      ringing = false;
      carrier = true;
      say('Carrier detected. Choose a line.');
      refresh();
    };
    if (reduced.matches) wake();
    else pending = setTimeout(wake, 670);
  }
  crank.addEventListener('click', () => ring());

  selector.addEventListener('change', () => {
    stopShortcut();
    if (!carrier) return;
    manual = true;
    if (patch && patch !== selector.value) onPowerOff();
    selected = selector.value;
    sound.mechanism('detent');
    say(selected ? 'Selected {line}. Seat the plug.' : 'Choose a line.', { line: selectedLabel });
    refresh();
    // One choice, two ways: the selector routes the cord itself, so the
    // visitor never has to pick the same line twice.
    if (selected && selected !== patch) onSelect?.(selected);
  });
  const knob = selector.closest('.selector').querySelector('i');
  let turnStart;
  knob.addEventListener('pointerdown', (event) => {
    if (selector.disabled || event.button !== 0) return;
    turnStart = { x: event.clientX, id: event.pointerId };
    knob.setPointerCapture(event.pointerId);
  });
  knob.addEventListener('pointerup', (event) => {
    if (turnStart?.id !== event.pointerId) return;
    const turn = event.clientX - turnStart.x;
    turnStart = null;
    if (Math.abs(turn) < 18) return;
    selector.selectedIndex = Math.max(1, Math.min(selector.options.length - 1, selector.selectedIndex + Math.sign(turn)));
    selector.dispatchEvent(new Event('change'));
  });
  knob.addEventListener('pointercancel', () => { turnStart = null; });

  function pull(fromDrag = false) {
    if (lever.getAttribute('aria-disabled') === 'true') {
      if (!patch) { sound.mechanism('denied'); say('Seat the plug before pulling Print.'); }
      return;
    }
    if (!fromDrag && !reduced.matches) lever.classList.add('is-fired');
    sound.mechanism('lever');
    onPrint();
  }
  lever.addEventListener('click', () => pull());
  lever.addEventListener('animationend', () => lever.classList.remove('is-fired'));
  lever.addEventListener('animationcancel', () => lever.classList.remove('is-fired'));
  // Drag the mechanisms directly. Release and keyboard actions share the
  // same ring/print logic and keep the controls in the native tab sequence.
  for (const [control, action] of [[crank, ring], [lever, pull]]) {
    const isCrank = control === crank;
    let point;
    let consumed = false;
    control.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || point) return;
      const hub = control.querySelector('i').getBoundingClientRect();
      point = {
        id: event.pointerId, x: event.clientX, y: event.clientY,
        hubX: hub.left + hub.width / 2, hubY: hub.top + hub.height / 2,
        previousX: event.clientX, previousY: event.clientY, time: event.timeStamp, speed: 0, travel: 0,
      };
      consumed = false;
      control.setPointerCapture(event.pointerId);
    });
    control.addEventListener('pointermove', (event) => {
      if (point?.id !== event.pointerId) return;
      const { clientX: x, clientY: y, timeStamp } = event;
      const dx = x - point.previousX;
      const dy = y - point.previousY;
      point.travel += Math.hypot(dx, dy);
      const previous = { x: point.previousX, y: point.previousY, time: point.time };
      Object.assign(point, { previousX: x, previousY: y, time: timeStamp });
      if (reduced.matches || control.getAttribute('aria-disabled') === 'true') return;
      if (!isCrank) {
        const angle = 70 * (1 - Math.exp(-Math.max(0, y - point.y) / 21));
        lever.classList.add('is-pulling');
        lever.style.setProperty('--pull-angle', `${angle}deg`);
        return;
      }
      const beforeX = previous.x - point.hubX;
      const beforeY = previous.y - point.hubY;
      const afterX = x - point.hubX;
      const afterY = y - point.hubY;
      const delta = Math.hypot(beforeX, beforeY) > 8 && Math.hypot(afterX, afterY) > 8
        ? Math.atan2(beforeX * afterY - beforeY * afterX, beforeX * afterX + beforeY * afterY) * 180 / Math.PI
        : (Math.abs(dx) > Math.abs(dy) ? dx : dy) * 2;
      point.speed = .35 * point.speed + .65 * delta / Math.max(8, timeStamp - previous.time);
      crank.classList.add('is-turning');
      spinCrank(delta);
    });
    function release(event) {
      if (point?.id !== event.pointerId) return;
      const dx = event.clientX - point.x;
      const dy = event.clientY - point.y;
      const moved = isCrank ? Math.max(Math.hypot(dx, dy), point.travel) >= 22 : dy >= 22;
      const coast = point.speed * Math.exp(-Math.max(0, event.timeStamp - point.time) / 90) * 200;
      point = null;
      if (isCrank) {
        crank.classList.remove('is-turning');
        if (!reduced.matches) spinCrank(Math.max(-500, Math.min(500, coast)), 770);
      } else {
        lever.classList.remove('is-pulling');
        lever.style.removeProperty('--pull-angle');
      }
      if (event.type === 'pointerup' && moved) {
        consumed = true;
        action(true);
      }
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) control.addEventListener(type, release);
    control.addEventListener('click', (event) => {
      if (!consumed || event.detail === 0) return;
      consumed = false;
      event.stopImmediatePropagation();
    }, true);
  }

  refresh();
  return {
    setOffline(value) { offline = value; refresh(); },
    stopShortcut,
    runShortcut(key, done) {
      stopShortcut();
      clearTimeout(pending);
      if (reduced.matches) { done(); return; }
      shortcut = new AbortController();
      const { signal } = shortcut;
      reduced.addEventListener('change', () => { if (reduced.matches) done(); }, { signal });
      flag(guard, 'aria-pressed', true);
      powered = true;
      carrier = false;
      ringing = false;
      selected = '';
      selector.value = '';
      sound.mechanism('power');
      say('Main power on. Lamps warming.');
      refresh();
      setTimeout(() => {
        if (signal.aborted) return;
        ringing = true;
        spinCrank(720);
        sound.mechanism('ring');
        say('Ringing the lost line…');
        refresh();
      }, 160);
      setTimeout(() => {
        if (signal.aborted) return;
        carrier = true;
        ringing = false;
        selected = key;
        selector.value = key;
        sound.mechanism('detent');
        say('Carrier detected. Selected {line}.', { line: selectedLabel });
        refresh();
      }, 460);
      setTimeout(() => {
        if (!signal.aborted) done();
      }, 620);
    },
    keyboardBypass() { return manual && !(powered && carrier && selected); },
    canPatch(key, shortcut) {
      // Plugging any jack is a valid choice once the line is awake; the
      // selector follows the cord instead of having to match it.
      if (shortcut || !manual || (powered && carrier)) return true;
      sound.mechanism('denied');
      say(!powered ? 'Switch on main power to connect.' : 'Ring to wake the lost line.');
      return false;
    },
    patched(key, force = false) {
      patch = key;
      if (key && (force || !manual)) {
        clearTimeout(pending);
        flag(guard, 'aria-pressed', true);
        powered = true;
        carrier = true;
        ringing = false;
        selected = key === 'secret' ? '' : key;
        selector.value = selected;
        if (!crankAngle) spinCrank(720);
      } else if (key) {
        selected = key === 'secret' ? '' : key;
        selector.value = selected;
      }
      refresh();
      return force || !manual;
    },
    refresh,
  };
}
