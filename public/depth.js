export function addRoomDepth(room, bench, reduced, onShift) {
  const clamp = (value) => Math.max(-1, Math.min(1, value));
  let roomX = 0;
  let roomY = 0;
  let frame = 0;
  let shiftedAt = 0;
  const trackShift = (now) => {
    onShift();
    frame = now - shiftedAt < 300 && !reduced.matches ? requestAnimationFrame(trackShift) : 0;
  };
  const tilt = (x, y) => {
    x = clamp(x);
    y = clamp(y);
    if (x === roomX && y === roomY) return;
    roomX = x;
    roomY = y;
    room.style.setProperty('--room-x', x);
    room.style.setProperty('--room-y', y);
    shiftedAt = performance.now();
    if (!frame && !reduced.matches) frame = requestAnimationFrame(trackShift);
  };
  addEventListener('pointermove', (event) => {
    if (reduced.matches || event.pointerType === 'touch' || event.buttons) return;
    tilt(event.clientX / innerWidth * 2 - 1, event.clientY / innerHeight * 2 - 1);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => tilt(0, 0));
  reduced.addEventListener('change', () => tilt(0, 0));

  let restingPitch;
  function orientation(event) {
    if (reduced.matches || event.gamma == null || event.beta == null) return;
    restingPitch ??= event.beta;
    tilt(event.gamma / 24, (event.beta - restingPitch) / 28);
  }
  if (matchMedia('(pointer: coarse)').matches && window.DeviceOrientationEvent) {
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      const control = room.querySelector('#tilt-toggle');
      let granted = false;
      let enabled = false;
      const updateVisibility = () => { control.hidden = reduced.matches; };
      updateVisibility();
      reduced.addEventListener('change', updateVisibility);
      control.addEventListener('click', async () => {
        if (reduced.matches || control.disabled) return;
        control.disabled = true;
        try {
          granted ||= await DeviceOrientationEvent.requestPermission() === 'granted';
          if (!granted) return;
          enabled = !enabled;
          control.setAttribute('aria-pressed', String(enabled));
          if (enabled) addEventListener('deviceorientation', orientation, { passive: true });
          else {
            removeEventListener('deviceorientation', orientation);
            restingPitch = undefined;
            tilt(0, 0);
          }
        } catch {
          // The board remains usable when the browser blocks motion access.
        } finally {
          control.disabled = false;
        }
      });
    } else {
      addEventListener('deviceorientation', orientation, { passive: true });
    }
  }

  const anchor = bench.querySelector('#cord-origin');
  return function cordSpace() {
    const { left, top } = anchor.getBoundingClientRect();
    const style = getComputedStyle(bench);
    if (style.transform === 'none') return (x, y) => ({ x: x - left, y: y - top });
    const matrix = new DOMMatrixReadOnly(style.transform);
    const [cx, cy] = style.transformOrigin.split(' ').map(parseFloat);
    const ox = bench.clientLeft - cx;
    const oy = bench.clientTop - cy;
    const w = matrix.m14 * ox + matrix.m24 * oy + matrix.m44;
    const ax = (matrix.m11 * ox + matrix.m21 * oy + matrix.m41) / w;
    const ay = (matrix.m12 * ox + matrix.m22 * oy + matrix.m42) / w;
    // Invert the desk's projected z=0 plane so the cord and the jacks share
    // the same local coordinates even while the room is tilted.
    return (x, y) => {
      const px = x - left + ax;
      const py = y - top + ay;
      const a = matrix.m11 - px * matrix.m14;
      const b = matrix.m21 - px * matrix.m24;
      const c = matrix.m12 - py * matrix.m14;
      const d = matrix.m22 - py * matrix.m24;
      const u = px * matrix.m44 - matrix.m41;
      const v = py * matrix.m44 - matrix.m42;
      const determinant = a * d - b * c;
      return { x: (d * u - b * v) / determinant - ox, y: (a * v - c * u) / determinant - oy };
    };
  };
}
