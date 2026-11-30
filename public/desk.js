export function addDeskObjects(sound, reduced, achievements) {
  const props = document.querySelector('.desk-props');
  const handset = props.querySelector('#handset');
  const subtitle = props.querySelector('#handset-caption');
  const bell = props.querySelector('#desk-bell');
  const bellCaption = props.querySelector('#bell-caption');
  const equip = props.querySelector('#equip-loupe');
  const loupe = document.querySelector('#loupe');
  const caption = document.querySelector('#loupe-caption');
  const print = document.querySelector('#photograph');
  const zoom = document.createElement('canvas');
  zoom.width = zoom.height = 96;
  zoom.setAttribute('aria-hidden', 'true');
  loupe.append(zoom);
  const glass = zoom.getContext('2d');
  const rack = { x: .66, y: .42 };
  let point = { x: .36, y: .56 };
  let pointer;
  let strike;
  let bellHold;
  let heldBell = false;

  handset.addEventListener('click', () => {
    const lifted = handset.getAttribute('aria-pressed') === 'false';
    handset.setAttribute('aria-pressed', String(lifted));
    subtitle.textContent = lifted ? 'Night operator: “Meet me at the third switchboard. Leave the line open.”' : '';
    sound.mechanism('detent');
    if (lifted) achievements.award('handset');
  });
  function ringBell() {
    sound.mechanism('bell');
    bellCaption.textContent = 'A bell rings. No one comes.';
    if (!reduced.matches) {
      strike?.cancel();
      strike = bell.querySelector('.prop-model').animate(
        [{ translate: '0' }, { translate: '0 3px' }, { translate: '0' }], { duration: 230 },
      );
    }
    achievements.award('bell');
  }
  function releaseBell() {
    clearTimeout(bellHold);
    bell.removeAttribute('data-winding');
  }
  bell.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    heldBell = false;
    if (reduced.matches) return;
    bell.dataset.winding = '';
    bellHold = setTimeout(() => {
      heldBell = true;
      ringBell();
    }, 680);
  });
  for (const event of ['pointerup', 'pointerleave', 'pointercancel']) bell.addEventListener(event, releaseBell);
  reduced.addEventListener('change', releaseBell);
  bell.addEventListener('click', (event) => {
    if (event.detail === 0 || !heldBell) ringBell();
  });
  props.querySelector('#desk-envelopes').addEventListener('toggle', (event) => {
    if (event.newState === 'open') sound.rustle();
  });

  function paint() {
    loupe.style.left = `${point.x * 100}%`;
    loupe.style.top = `${point.y * 100}%`;
    const sample = 70;
    glass?.drawImage(print, point.x * print.width - sample / 2, point.y * print.height - sample / 2,
      sample, sample, 0, 0, 96, 96);
    const found = Math.hypot(point.x - rack.x, point.y - rack.y) < .09;
    loupe.classList.toggle('has-proof', found);
    if (found && !caption.textContent) {
      caption.textContent = 'A tiny Roman numeral III is stamped into the photograph.';
      achievements.award('loupe');
    }
  }

  function stow() {
    loupe.hidden = true;
    equip.setAttribute('aria-pressed', 'false');
  }

  equip.addEventListener('click', () => {
    if (!loupe.hidden) { stow(); return; }
    const flip = document.querySelector('#flip-print');
    if (flip.getAttribute('aria-pressed') === 'true') flip.click();
    equip.setAttribute('aria-pressed', 'true');
    loupe.hidden = false;
    paint();
    loupe.focus({ preventScroll: true });
    loupe.scrollIntoView({ block: 'nearest' });
  });
  const clamp = (value) => Math.max(.13, Math.min(.87, value));
  loupe.addEventListener('pointerdown', (event) => {
    if (pointer !== undefined || event.button !== 0) return;
    pointer = event.pointerId;
    loupe.setPointerCapture(pointer);
  });
  loupe.addEventListener('pointermove', (event) => {
    if (pointer !== event.pointerId) return;
    const { left, top, width, height } = print.getBoundingClientRect();
    point = { x: clamp((event.clientX - left) / width), y: clamp((event.clientY - top) / height) };
    paint();
  });
  loupe.addEventListener('lostpointercapture', () => { pointer = undefined; });
  loupe.addEventListener('click', (event) => {
    if (event.detail !== 0) return;
    point = { ...rack };
    paint();
  });
  loupe.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { stow(); equip.focus(); return; }
    const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!direction) return;
    event.preventDefault();
    point = { x: clamp(point.x + direction[0] * .06), y: clamp(point.y + direction[1] * .06) };
    paint();
  });

  props.hidden = false;
  return { stow };
}
