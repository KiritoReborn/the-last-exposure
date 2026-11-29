export function makeConsole({ bench, reduced, sound, announce, onPrint, onPowerOff }) {
  const guard = bench.querySelector('#power-guard');
  const power = bench.querySelector('#main-power');
  const crank = bench.querySelector('#ring-crank');
  const selector = bench.querySelector('#line-selector');
  const lever = bench.querySelector('#print-lever');
  const meters = [...bench.querySelectorAll('.meter')];
  let manual = false;
  let powered = false;
  let carrier = false;
  let ringing = false;
  let pending;
  let shortcut;
  let patch = '';
  let selected = '';
  let turns = 0;

  const flag = (el, attr, value) => el.setAttribute(attr, String(value));
  const say = (message) => announce(message);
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
    bench.dataset.next = !powered ? 'power' : !carrier ? 'ring' : !selected ? 'select' : !patch ? 'patch' : busy ? '' : 'print';
    bench.querySelector('.selector').style.setProperty('--detent', `${-65 + selector.selectedIndex * 32}deg`);
    for (const socket of bench.querySelectorAll('.socket')) {
      socket.classList.toggle('is-selected', selected === socket.dataset.route);
    }
    sample(powered ? (busy ? 72 : patch ? 55 : 30) : 0,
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
    sound.mechanism('power');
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

  function ring() {
    stopShortcut();
    if (!powered) { sound.mechanism('denied'); say('Main power is off.'); return; }
    manual = true;
    if (ringing) return;
    turns += 2;
    crank.style.setProperty('--turn', `${turns * 360}deg`);
    sound.mechanism('ring');
    clearTimeout(pending);
    ringing = true;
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
  crank.addEventListener('click', ring);

  selector.addEventListener('change', () => {
    stopShortcut();
    if (!carrier) return;
    manual = true;
    if (patch && patch !== selector.value) onPowerOff();
    selected = selector.value;
    sound.mechanism('detent');
    say(selected ? `Selected ${selector.selectedOptions[0].text}. Seat the plug.` : 'Choose a line.');
    refresh();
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

  function pull() {
    if (lever.getAttribute('aria-disabled') === 'true') {
      if (!patch) { sound.mechanism('denied'); say('Seat the plug before pulling Print.'); }
      return;
    }
    sound.mechanism('lever');
    onPrint();
  }
  lever.addEventListener('click', pull);
  // A short pull or turn triggers the same control as a click, tap or key.
  for (const [control, action] of [[crank, ring], [lever, pull]]) {
    let point;
    let consumed = false;
    control.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      point = { id: event.pointerId, x: event.clientX, y: event.clientY };
      consumed = false;
      control.setPointerCapture(event.pointerId);
    });
    control.addEventListener('pointerup', (event) => {
      if (point?.id !== event.pointerId) return;
      const dx = event.clientX - point.x;
      const dy = event.clientY - point.y;
      if (control === crank ? Math.hypot(dx, dy) >= 22 : dy >= 22) {
        consumed = true;
        action();
      }
      point = null;
    });
    control.addEventListener('click', (event) => {
      if (!consumed || event.detail === 0) return;
      consumed = false;
      event.stopImmediatePropagation();
    }, true);
    control.addEventListener('pointercancel', () => { point = null; consumed = false; });
  }

  refresh();
  return {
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
        turns += 2;
        crank.style.setProperty('--turn', `${turns * 360}deg`);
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
        say(`Carrier detected. Selected ${selector.selectedOptions[0].text}.`);
        refresh();
      }, 460);
      setTimeout(() => {
        if (!signal.aborted) done();
      }, 620);
    },
    keyboardBypass() { return manual && !(powered && carrier && selected); },
    canPatch(key, shortcut) {
      if (shortcut || !manual || (powered && carrier && selected && (selected === key || key === 'secret'))) return true;
      sound.mechanism('denied');
      say(!powered ? 'Switch on main power to connect.' : !carrier ? 'Ring to wake the lost line.' :
        !selected ? 'Choose a line with the selector.' : 'Seat the plug in the selected jack.');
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
        if (!turns) {
          turns += 2;
          crank.style.setProperty('--turn', `${turns * 360}deg`);
        }
      }
      refresh();
      return force || !manual;
    },
    refresh,
  };
}
