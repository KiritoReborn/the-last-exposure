const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const random = (min, max) => min + Math.random() * (max - min);

function makeRoomMarkup() {
  return `
    <div class="exchange-bg__wall" data-depth="0.12"></div>
    <div class="exchange-bg__pipes" data-depth="0.25" aria-hidden="true">
      <i></i><i></i><i></i><b></b><b></b>
    </div>
    <div class="exchange-bg__cables" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="exchange-bg__fan" aria-hidden="true"><i></i></div>
    <div class="exchange-bg__window" data-depth="0.2" role="group" aria-label="Rain window">
      <div class="exchange-bg__sky">
        <div class="exchange-bg__city"></div>
        <div class="exchange-bg__headlights"></div>
      </div>
      <div class="exchange-bg__mullions"></div>
      <canvas class="exchange-bg__rain" aria-hidden="true"></canvas>
      <div class="exchange-bg__condensation"></div>
      <button class="exchange-bg__wipe" type="button" aria-label="Wipe condensation from the window" title="Wipe the glass"></button>
      <button class="exchange-bg__sign" type="button" aria-label="Tap the exchange sign" title="Tap the glass sign">EXCHANGE <span aria-hidden="true">404</span></button>
      <div class="exchange-bg__sill"></div>
    </div>
    <div class="exchange-bg__spare-boards" data-depth="0.3" aria-hidden="true">
      <div class="exchange-bg__corridor">
        <div class="exchange-bg__board exchange-bg__board--one"></div>
        <div class="exchange-bg__board exchange-bg__board--two"></div>
        <div class="exchange-bg__board exchange-bg__board--three"></div>
      </div>
    </div>
    <button class="exchange-bg__torch-key" type="button" aria-pressed="false" aria-controls="wall-chalk">Torch the wall</button>
    <div class="exchange-bg__chalk" id="wall-chalk" aria-hidden="true">
      <p class="exchange-bg__chalk-line exchange-bg__chalk-line--one">IT IS STILL RINGING</p>
      <p class="exchange-bg__chalk-line exchange-bg__chalk-line--two">404</p>
      <p class="exchange-bg__chalk-line exchange-bg__chalk-line--three">DON'T ANSWER LINE 7</p>
      <p class="exchange-bg__tallies">|||| &nbsp; |||| &nbsp; |||</p>
    </div>
    <div class="exchange-bg__papers" data-depth="0.42">
      <button class="exchange-bg__paper exchange-bg__paper--notice" type="button" title="Tap the pinned shift notice">
        <span>SHIFT NOTICE</span><i>Lines 3 &amp; 7<br>remain open</i>
      </button>
      <button class="exchange-bg__paper exchange-bg__paper--photo" type="button" title="Tap the operator’s portrait">
        <span class="exchange-bg__portrait"></span><i>Operator, winter '68</i>
      </button>
    </div>
    <div class="exchange-bg__sweep" aria-hidden="true"></div>
    <canvas class="exchange-bg__air" aria-hidden="true"></canvas>
    <div class="exchange-bg__lamp-glow" aria-hidden="true"></div>
    <div class="exchange-bg__lightning" aria-hidden="true"></div>
    <div class="exchange-bg__flash-shadows" aria-hidden="true">
      <img class="exchange-bg__figure" alt="" aria-hidden="true">
    </div>
    <div class="exchange-bg__grain" aria-hidden="true"></div>
    <div class="exchange-bg__vignette" aria-hidden="true"></div>
  `;
}

/**
 * Mount the self-contained exchange-room background into a positioned scene root.
 * The returned controller can be notified of scene events and destroyed on unmount.
 */
export function initBackground(rootEl, { reducedMotion = false, onChalk } = {}) {
  if (!(rootEl instanceof Element)) {
    throw new TypeError('initBackground expects a root DOM element');
  }

  const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let staticMode = Boolean(reducedMotion || mediaQuery.matches);
  const host = document.createElement('div');
  host.className = 'exchange-bg';
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', 'Exchange wall');
  host.innerHTML = makeRoomMarkup();
  if (staticMode) host.classList.add('is-static');
  rootEl.append(host);

  const windowEl = host.querySelector('.exchange-bg__window');
  const sign = host.querySelector('.exchange-bg__sign');
  const torchKey = host.querySelector('.exchange-bg__torch-key');
  const chalk = host.querySelector('#wall-chalk');
  host.querySelector('.exchange-bg__figure').src = new URL('./assets/figure.svg', import.meta.url).href;
  const canvases = [
    { element: host.querySelector('.exchange-bg__rain'), kind: 'rain' },
    { element: host.querySelector('.exchange-bg__air'), kind: 'air' },
  ];
  const papers = [...host.querySelectorAll('.exchange-bg__paper')];
  const springs = papers.map((element) => ({
    element,
    angle: 0,
    velocity: 0,
    target: 0,
    idle: true,
  }));
  let frame = 0;
  let lastFrame = 0;
  let lastRainFrame = 0;
  let lastAirFrame = 0;
  let headlightTimer = 0;
  let headlightEnd = 0;
  let lightningTimer = 0;
  let lightningEnd = 0;
  let lastLightning = -Infinity;
  let wipeTimer = 0;
  let torchTimer = 0;
  let connectTimer = 0;
  let destroyed = false;
  let rainPausedUntil = 0;
  let rainDrops = [];
  let dust = [];
  let fog = [];
  let fogPointer = null;
  let width = 0;
  let height = 0;
  let rainWidth = 0;
  let rainHeight = 0;
  let delivered = false;

  const resize = () => {
    const bounds = host.getBoundingClientRect();
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    rainWidth = Math.max(1, windowEl.offsetWidth);
    rainHeight = Math.max(1, windowEl.offsetHeight);
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    for (const canvas of canvases) {
      const resolution = Math.min(canvas.kind === 'rain' ? 1 : width > 650 ? .55 : .85, dpr);
      const canvasWidth = canvas.kind === 'rain' ? rainWidth : width;
      const canvasHeight = canvas.kind === 'rain' ? rainHeight : height;
      canvas.element.width = Math.round(canvasWidth * resolution);
      canvas.element.height = Math.round(canvasHeight * resolution);
      canvas.element.style.width = `${canvasWidth}px`;
      canvas.element.style.height = `${canvasHeight}px`;
      const context = canvas.element.getContext('2d', { alpha: true });
      context?.setTransform(resolution, 0, 0, resolution, 0, 0);
    }

    const rainCount = Math.round(clamp((rainWidth * rainHeight) / 2700, 24, 96));
    rainDrops = Array.from({ length: rainCount }, () => ({
      x: random(0, rainWidth),
      y: random(-rainHeight, rainHeight),
      length: random(12, 42),
      speed: random(90, 260),
      drift: random(-10, 7),
      alpha: random(0.13, 0.48),
      width: random(0.55, 1.45),
    }));
    dust = Array.from({ length: Math.round(clamp((width * height) / 28000, 12, 42)) }, () => ({
      x: random(0, width),
      y: random(0, height),
      radius: random(0.5, 1.7),
      speed: random(3, 10),
      drift: random(-4, 5),
      phase: random(0, Math.PI * 2),
    }));
    fog = Array.from({ length: 5 }, (_, index) => ({
      x: width * random(0.18, 0.88),
      y: height * random(0.35, 0.9),
      radius: random(width * 0.09, width * 0.23),
      drift: random(1.2, 4) * (index % 2 ? -1 : 1),
      phase: random(0, Math.PI * 2),
    }));
    drawStaticFrame();
  };

  const drawRain = (time, delta) => {
    const canvas = canvases[0].element;
    const context = canvas.getContext('2d');
    if (!context) return;
    const paused = time < rainPausedUntil;
    context.clearRect(0, 0, rainWidth, rainHeight);
    // Storm while the line is dead, a light drizzle once the print is delivered.
    const pace = delivered ? .32 : 1.25;
    context.globalAlpha = delivered ? .45 : 1;
    for (const drop of rainDrops) {
      if (!paused && !staticMode) {
        drop.y += drop.speed * delta * pace;
        drop.x += drop.drift * delta;
        if (drop.y - drop.length > rainHeight) {
          drop.y = random(-rainHeight * 0.25, -10);
          drop.x = random(0, rainWidth);
        }
        if (drop.x < -5 || drop.x > rainWidth + 5) drop.x = random(0, rainWidth);
      }
      context.strokeStyle = `rgba(241, 230, 214, ${drop.alpha})`;
      context.lineWidth = delivered ? drop.width : drop.width * 1.2;
      context.beginPath();
      context.moveTo(drop.x, drop.y - drop.length);
      context.lineTo(drop.x + drop.drift * 0.05, drop.y);
      context.stroke();
      if (drop.length > 30) {
        context.fillStyle = `rgba(241, 230, 214, ${drop.alpha * 0.28})`;
        context.beginPath();
        context.ellipse(drop.x, drop.y + 2, drop.width * 1.4, drop.width * 2.7, 0, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.globalAlpha = 1;
  };

  const drawAir = (time, delta) => {
    const context = canvases[1].element.getContext('2d');
    if (!context) return;
    context.clearRect(0, 0, width, height);
    fog.forEach((cloud, index) => {
      if (!staticMode) {
        cloud.x += cloud.drift * delta;
        cloud.phase += delta * 0.12;
        if (cloud.x < -cloud.radius) cloud.x = width + cloud.radius;
        if (cloud.x > width + cloud.radius) cloud.x = -cloud.radius;
      }
      const y = cloud.y + Math.sin(cloud.phase) * 13;
      const haze = context.createRadialGradient(cloud.x, y, 0, cloud.x, y, cloud.radius);
      haze.addColorStop(0, index % 2 ? 'rgba(241, 230, 214, 0.05)' : 'rgba(255, 92, 97, 0.035)');
      haze.addColorStop(1, 'rgba(18, 9, 12, 0)');
      context.fillStyle = haze;
      context.fillRect(cloud.x - cloud.radius, y - cloud.radius, cloud.radius * 2, cloud.radius * 2);
    });
    if (fogPointer && !staticMode) {
      const { x, y } = fogPointer;
      const radius = Math.min(width * .16, 150);
      const clearing = context.createRadialGradient(x, y, 0, x, y, radius);
      clearing.addColorStop(0, '#000');
      clearing.addColorStop(1, '#0000');
      context.globalCompositeOperation = 'destination-out';
      context.fillStyle = clearing;
      context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      context.globalCompositeOperation = 'source-over';
    }

    for (const mote of dust) {
      if (!staticMode) {
        mote.y -= mote.speed * delta;
        mote.x += mote.drift * delta;
        mote.phase += delta;
        if (mote.y < -3) {
          mote.y = height + 3;
          mote.x = random(0, width);
        }
      }
      const shimmer = 0.16 + (Math.sin(mote.phase + time * 0.0007) + 1) * 0.13;
      context.fillStyle = `rgba(217, 171, 104, ${shimmer})`;
      context.beginPath();
      context.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
      context.fill();
    }
  };

  function drawStaticFrame() {
    drawRain(0, 0);
    drawAir(0, 0);
  }

  const animate = (time) => {
    if (destroyed || staticMode || document.hidden) return;
    frame = window.requestAnimationFrame(animate);
    const delta = Math.min(0.04, lastFrame ? (time - lastFrame) / 1000 : 0.016);
    lastFrame = time;
    if (!lastRainFrame || time - lastRainFrame >= 32) {
      drawRain(time, lastRainFrame ? Math.min(.06, (time - lastRainFrame) / 1000) : delta);
      lastRainFrame = time;
    }
    if (!lastAirFrame || time - lastAirFrame >= (width > 650 ? 49 : 32)) {
      drawAir(time, lastAirFrame ? Math.min(.06, (time - lastAirFrame) / 1000) : delta);
      lastAirFrame = time;
    }
    for (const spring of springs) {
      if (spring.idle) continue;
      const acceleration = (spring.target - spring.angle) * 34 - spring.velocity * 7.5;
      spring.velocity += acceleration * delta;
      spring.angle += spring.velocity * delta;
      spring.element.style.setProperty('--swing', `${spring.angle.toFixed(2)}deg`);
      if (Math.abs(spring.target - spring.angle) < 0.08 && Math.abs(spring.velocity) < 0.18) {
        spring.angle = spring.target;
        spring.velocity = 0;
        spring.idle = true;
      }
    }
  };

  const startAnimation = () => {
    if (staticMode || destroyed || frame || document.hidden) return;
    lastFrame = 0;
    frame = window.requestAnimationFrame(animate);
  };

  const stopAnimation = () => {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = 0;
    lastRainFrame = 0;
    lastAirFrame = 0;
  };

  const sweepHeadlights = () => {
    clearTimeout(headlightEnd);
    host.classList.remove('is-headlights');
    void host.offsetWidth;
    host.classList.add('is-headlights');
    headlightEnd = window.setTimeout(() => host.classList.remove('is-headlights'), 2100);
  };
  const scheduleHeadlights = () => {
    if (staticMode || destroyed || document.hidden) return;
    clearTimeout(headlightTimer);
    headlightTimer = window.setTimeout(() => {
      sweepHeadlights();
      scheduleHeadlights();
    }, random(8000, 15000));
  };

  const triggerLightning = (secret = false) => {
    if (staticMode || destroyed || document.hidden) return;
    const now = performance.now();
    if (now - lastLightning < 1250) return;
    lastLightning = now;
    clearTimeout(lightningEnd);
    host.classList.remove('is-lightning');
    host.classList.toggle('is-secret', secret);
    void host.offsetWidth;
    host.classList.add('is-lightning');
    host.dispatchEvent(new CustomEvent('exchange:lightning', { bubbles: true }));
    lightningEnd = window.setTimeout(() => host.classList.remove('is-lightning', 'is-secret'), 125);
    clearTimeout(lightningTimer);
    if (!document.hidden) {
      lightningTimer = window.setTimeout(triggerLightning, random(9000, 18000));
    }
  };

  const scheduleLightning = () => {
    if (staticMode || destroyed || document.hidden) return;
    clearTimeout(lightningTimer);
    lightningTimer = window.setTimeout(triggerLightning, random(9000, 18000));
  };

  const updateParallax = (x, y) => {
    host.style.setProperty('--parallax-x', `${x.toFixed(3)}`);
    host.style.setProperty('--parallax-y', `${y.toFixed(3)}`);
  };

  const handlePointerMove = (event) => {
    if (staticMode) return;
    const bounds = host.getBoundingClientRect();
    const x = clamp((event.clientX - bounds.left) / bounds.width, 0, 1);
    const y = clamp((event.clientY - bounds.top) / bounds.height, 0, 1);
    if (event.pointerType !== 'touch') {
      updateParallax((x - 0.5) * 2, (y - 0.5) * 2);
      fogPointer = { x: x * width, y: y * height };
    }
    host.style.setProperty('--torch-x', `${x * 100}%`);
    host.style.setProperty('--torch-y', `${y * 100}%`);
    host.classList.add('has-torch');
    clearTimeout(torchTimer);

    const glass = windowEl.getBoundingClientRect();
    if (event.clientX >= glass.left && event.clientX <= glass.right &&
        event.clientY >= glass.top && event.clientY <= glass.bottom) {
      host.style.setProperty('--wipe-x', `${((event.clientX - glass.left) / glass.width) * 100}%`);
      host.style.setProperty('--wipe-y', `${((event.clientY - glass.top) / glass.height) * 100}%`);
      host.classList.add('is-wiping');
      clearTimeout(wipeTimer);
      wipeTimer = window.setTimeout(() => host.classList.remove('is-wiping'), 120);
    } else {
      host.classList.remove('is-wiping');
    }
  };

  const handlePointerLeave = (event) => {
    fogPointer = null;
    if (!staticMode) updateParallax(0, 0);
    host.classList.remove('is-wiping');
    clearTimeout(torchTimer);
    torchTimer = window.setTimeout(
      () => host.classList.remove('has-torch'),
      event.pointerType === 'touch' ? 1000 : 0,
    );
  };

  const wakePaper = (spring, impulse = 10) => {
    if (staticMode) return;
    spring.idle = false;
    spring.velocity += impulse;
    spring.target = 0;
    if (!frame) startAnimation();
  };

  const handleVisibility = () => {
    if (document.hidden) {
      stopAnimation();
      host.classList.add('is-paused');
      clearTimeout(headlightTimer);
      clearTimeout(lightningTimer);
    } else {
      host.classList.remove('is-paused');
      startAnimation();
      scheduleHeadlights();
      scheduleLightning();
    }
  };
  const handleMotion = () => {
    staticMode = Boolean(reducedMotion || mediaQuery.matches);
    host.classList.toggle('is-static', staticMode);
    if (staticMode) {
      stopAnimation();
      clearTimeout(headlightTimer);
      clearTimeout(lightningTimer);
      host.classList.remove('is-lightning', 'is-headlights', 'has-torch', 'is-wiping', 'is-surge', 'is-buzzing');
      updateParallax(0, 0);
      drawStaticFrame();
    } else handleVisibility();
  };

  const handleSign = () => {
    if (staticMode) return;
    host.classList.remove('is-buzzing');
    void host.offsetWidth;
    host.classList.add('is-buzzing');
    window.setTimeout(() => host.classList.remove('is-buzzing'), 1400);
  };

  const handleWindowClick = (event) => {
    if (event.target === sign) return;
    if (event.detail === 0) {
      host.style.setProperty('--wipe-x', '50%');
      host.style.setProperty('--wipe-y', '50%');
    }
    host.classList.add('is-wiping');
    clearTimeout(wipeTimer);
    wipeTimer = window.setTimeout(() => host.classList.remove('is-wiping'), event.detail === 0 ? 950 : 200);
  };
  const handleTorchKey = () => {
    const enabled = torchKey.getAttribute('aria-pressed') !== 'true';
    torchKey.setAttribute('aria-pressed', String(enabled));
    chalk.setAttribute('aria-hidden', String(!enabled));
    host.classList.toggle('has-fixed-torch', enabled);
    if (enabled) onChalk?.();
  };

  const handlePaperEnter = (index) => {
    const spring = springs[index];
    if (!spring || staticMode) return;
    spring.target = index % 2 ? -5 : 5;
    spring.idle = false;
    startAnimation();
  };

  const handlePaperLeave = (index) => {
    const spring = springs[index];
    if (!spring || staticMode) return;
    spring.target = 0;
    spring.idle = false;
    startAnimation();
  };

  const handlePaperClick = (index) => wakePaper(springs[index], index % 2 ? -13 : 13);

  rootEl.addEventListener('pointermove', handlePointerMove, { passive: true, capture: true });
  rootEl.addEventListener('pointerleave', handlePointerLeave, { passive: true });
  windowEl.addEventListener('click', handleWindowClick);
  sign.addEventListener('click', handleSign);
  torchKey.addEventListener('click', handleTorchKey);
  papers.forEach((paper, index) => {
    paper.style.setProperty('--swing', '0deg');
    paper.addEventListener('pointerenter', () => handlePaperEnter(index));
    paper.addEventListener('pointerleave', () => handlePaperLeave(index));
    paper.addEventListener('click', () => handlePaperClick(index));
  });
  document.addEventListener('visibilitychange', handleVisibility);
  mediaQuery.addEventListener('change', handleMotion);

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  resize();
  if (!staticMode) {
    startAnimation();
    scheduleHeadlights();
    scheduleLightning();
  }

  const onEvent = (name) => {
    if (name === 'delivered' || name === 'disconnected') {
      delivered = name === 'delivered';
      host.classList.toggle('has-delivery', delivered);
      if (staticMode) drawStaticFrame();
      return;
    }
    if (destroyed || staticMode || document.hidden) return;
    if (name === 'ring') {
      sweepHeadlights();
      scheduleHeadlights();
      return;
    }
    if (name === 'secret') { triggerLightning(true); return; }
    if (name !== 'connect') return;
    host.classList.remove('is-surge', 'is-connected');
    void host.offsetWidth;
    host.classList.add('is-surge', 'is-connected');
    rainPausedUntil = performance.now() + 1050;
    clearTimeout(connectTimer);
    connectTimer = window.setTimeout(() => {
      host.classList.remove('is-surge', 'is-connected');
      startAnimation();
    }, 1400);
  };

  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    stopAnimation();
    clearTimeout(headlightTimer);
    clearTimeout(headlightEnd);
    clearTimeout(lightningTimer);
    clearTimeout(lightningEnd);
    clearTimeout(wipeTimer);
    clearTimeout(torchTimer);
    clearTimeout(connectTimer);
    resizeObserver.disconnect();
    rootEl.removeEventListener('pointermove', handlePointerMove, true);
    rootEl.removeEventListener('pointerleave', handlePointerLeave);
    windowEl.removeEventListener('click', handleWindowClick);
    sign.removeEventListener('click', handleSign);
    torchKey.removeEventListener('click', handleTorchKey);
    document.removeEventListener('visibilitychange', handleVisibility);
    mediaQuery.removeEventListener('change', handleMotion);
    host.remove();
  };

  return { onEvent, destroy, triggerLightning };
}
