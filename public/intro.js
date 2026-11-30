const root = document.documentElement;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const storageKey = 'forgotten-exchange.intro-seen';
const line = "You're late. The line's been ringing.";
const chain = document.getElementById('lamp-chain');

let alreadySeen = false;
try {
  alreadySeen = sessionStorage.getItem(storageKey) === 'true';
} catch {
  // Storage may be disabled; the intro can still play for this page view.
}

if (chain && !reducedMotion.matches && !alreadySeen) {
  root.dataset.lights = 'out';
  root.dataset.intro = 'active';
  chain.setAttribute('aria-pressed', 'false');

  const shell = document.querySelector('.shell') ?? document.body;
  const stage = document.createElement('div');
  stage.className = 'intro-visuals';
  stage.setAttribute('aria-hidden', 'true');
  stage.innerHTML = `
    <div class="intro-lamp-cone"></div>
    <div class="intro-ghost">
      <svg viewBox="0 0 220 500" role="presentation" focusable="false">
        <defs>
          <radialGradient id="intro-veil" cx="48%" cy="35%" r="67%">
            <stop offset="0" stop-color="#f0f3e8" stop-opacity=".78"/>
            <stop offset=".58" stop-color="#c5d3d5" stop-opacity=".4"/>
            <stop offset="1" stop-color="#b6c4ca" stop-opacity=".05"/>
          </radialGradient>
        </defs>
        <path d="M92 76c-8-20 1-41 19-44 20-3 32 12 30 33l-4 32c-2 16 8 24 24 35 13 10 18 27 18 47v48c0 31 16 59 28 91l8 76c-23 20-52 27-85 25l-30-10-28 9c-31-1-52-10-67-28l21-83c12-34 19-58 18-88l-2-42c-1-22 8-38 24-49 14-10 21-19 20-32z" fill="url(#intro-veil)"/>
        <path d="M92 75c-7-17 1-36 17-39 17-3 28 9 27 27-1 16-9 24-19 25-12 1-20-4-25-13z" fill="#dbe4e5" fill-opacity=".29"/>
        <path d="M94 61q7-7 14 0m8 0q7-7 14 0" fill="none" stroke="#111416" stroke-opacity=".87" stroke-width="7" stroke-linecap="round"/>
        <path d="m111 69-5 12 11 1" fill="none" stroke="#263034" stroke-opacity=".56" stroke-width="3"/>
        <path d="M105 81c0-5 4-8 7-8s7 3 7 8v5h-14z" fill="#15191b" fill-opacity=".85"/>
        <path d="M68 158c-25-7-39-5-49-25l-5-42c-1-7 5-10 9-4l11 18 2-31c0-7 8-7 9 0l3 28 5-33c1-7 9-5 9 1l1 34 8-25c2-7 10-3 8 3l-5 41c-1 15-1 26-6 35zm90-2c18-15 24-30 31-48l10-25c3-7 11-4 8 4l-6 23 14-18c5-6 11-1 7 5l-15 26c-9 18-18 37-38 50z" fill="#dce4e2" fill-opacity=".34"/>
        <path d="M76 197c23 13 47 17 74 5m-88 84c26 12 51 15 79 4m-93 76c34 13 65 15 98 3" fill="none" stroke="#e9eeee" stroke-opacity=".19" stroke-width="5"/>
        <path d="M43 426q36 21 73 4m22 3q25 12 48-2" fill="none" stroke="#d8e0e0" stroke-opacity=".24" stroke-width="5"/>
      </svg>
    </div>
    <div class="intro-title">The Forgotten<br>Exchange</div>
    <div class="intro-dust"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
  `;
  shell.append(stage);

  const gate = document.createElement('section');
  gate.className = 'intro-gate';
  gate.setAttribute('role', 'group');
  gate.setAttribute('aria-label', 'Choose whether to hear the intro');
  gate.innerHTML = `
    <div class="intro-gate__panel">
      <h2>The line is still open.</h2>
      <p>Enter the room before the next call.</p>
      <div class="intro-gate__actions">
        <button class="intro-enter-sound" type="button">Enter with sound</button>
        <button class="intro-enter-silent" type="button">Enter silently</button>
      </div>
    </div>
  `;
  shell.prepend(gate);

  const controls = document.querySelector('.mast-controls') ?? document.body;
  const skip = document.createElement('button');
  skip.className = 'intro-skip';
  skip.type = 'button';
  skip.textContent = 'Skip ▸';
  controls.append(skip);

  const live = document.createElement('p');
  live.className = 'intro-live sr-only';
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  document.body.append(live);

  const dispatch = document.getElementById('dispatch-text');
  const afterimage = document.createElement('div');
  afterimage.className = 'intro-afterimage';
  afterimage.setAttribute('aria-hidden', 'true');
  afterimage.innerHTML = `
    <svg viewBox="0 0 120 100" focusable="false">
      <path d="M60 7C34 7 21 27 25 52l5 36 30 8 31-8 4-36C98 27 85 7 60 7z" fill="#d6d0c4" fill-opacity=".72"/>
      <ellipse cx="46" cy="43" rx="8" ry="5" fill="#20191a" fill-opacity=".82"/>
      <ellipse cx="74" cy="43" rx="8" ry="5" fill="#20191a" fill-opacity=".82"/>
      <path d="M46 69q14-13 28 0" fill="none" stroke="#20191a" stroke-opacity=".82" stroke-width="5"/>
    </svg>
  `;
  document.querySelector('.exposure')?.append(afterimage);

  const wall = document.querySelector('.exchange-bg');
  const soundToggle = document.getElementById('sound-toggle');
  const abort = new AbortController();
  const timers = [];
  let state = 'gate';
  let done = false;
  let score = null;
  let typeTimer = 0;

  function schedule(delay, callback) {
    timers.push(window.setTimeout(() => {
      if (!done) callback();
    }, delay));
  }

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers.length = 0;
    clearInterval(typeTimer);
  }

  function createIntroScore() {
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) return null;

    try {
      const context = new Audio();
      const master = context.createGain();
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -24;
      limiter.knee.value = 18;
      limiter.ratio.value = 4;
      limiter.attack.value = .006;
      limiter.release.value = .2;
      master.gain.value = 0;
      master.connect(limiter).connect(context.destination);

      const droneFilter = context.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 145;
      const droneGain = context.createGain();
      droneGain.gain.value = .1;
      droneFilter.connect(droneGain).connect(master);
      for (const frequency of [55, 55.4]) {
        const oscillator = context.createOscillator();
        oscillator.type = 'sawtooth';
        oscillator.frequency.value = frequency;
        oscillator.connect(droneFilter);
        oscillator.start();
      }
      const lfo = context.createOscillator();
      const lfoDepth = context.createGain();
      lfo.frequency.value = .09;
      lfoDepth.gain.value = 48;
      lfo.connect(lfoDepth).connect(droneFilter.frequency);
      lfo.start();

      const stringFilter = context.createBiquadFilter();
      stringFilter.type = 'lowpass';
      stringFilter.frequency.value = 1450;
      const stringGain = context.createGain();
      stringGain.gain.value = .0001;
      stringFilter.connect(stringGain).connect(master);
      for (const frequency of [311, 370, 466]) {
        const oscillator = context.createOscillator();
        const level = context.createGain();
        oscillator.type = 'sawtooth';
        oscillator.frequency.value = frequency;
        level.gain.value = .022;
        oscillator.connect(level).connect(stringFilter);
        oscillator.start();
      }

      const lampGain = context.createGain();
      lampGain.gain.value = .0001;
      lampGain.connect(master);
      for (const frequency of [58, 117]) {
        const oscillator = context.createOscillator();
        oscillator.type = frequency === 58 ? 'sine' : 'triangle';
        oscillator.frequency.value = frequency;
        oscillator.connect(lampGain);
        oscillator.start();
      }

      const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const noiseData = noise.getChannelData(0);
      for (let i = 0; i < noiseData.length; i++) noiseData[i] = Math.random() * 2 - 1;
      const reversedNoise = context.createBuffer(1, noise.length, context.sampleRate);
      reversedNoise.getChannelData(0).set(noiseData.slice().reverse());

      let lightIsOn = false;
      let closeTimer = 0;
      const now = () => context.currentTime;
      const closeAfter = (delay) => {
        clearTimeout(closeTimer);
        closeTimer = window.setTimeout(() => context.close().catch(() => {}), delay);
      };

      function heartbeat(strength) {
        const start = now();
        for (const [offset, volume] of [[0, strength], [.16, strength * .62]]) {
          const oscillator = context.createOscillator();
          const level = context.createGain();
          oscillator.type = 'sine';
          oscillator.frequency.value = 50;
          level.gain.setValueAtTime(.0001, start + offset);
          level.gain.linearRampToValueAtTime(volume, start + offset + .018);
          level.gain.exponentialRampToValueAtTime(.0001, start + offset + .19);
          oscillator.connect(level).connect(master);
          oscillator.start(start + offset);
          oscillator.stop(start + offset + .21);
        }
      }

      function lightning() {
        const start = now();
        const source = context.createBufferSource();
        const filter = context.createBiquadFilter();
        const envelope = context.createGain();
        const delay = context.createDelay(.4);
        const feedback = context.createGain();
        source.buffer = reversedNoise;
        filter.type = 'bandpass';
        filter.frequency.value = 420;
        filter.Q.value = .6;
        envelope.gain.setValueAtTime(.0001, start);
        envelope.gain.linearRampToValueAtTime(.12, start + .38);
        envelope.gain.linearRampToValueAtTime(.0001, start + .55);
        delay.delayTime.value = .17;
        feedback.gain.value = .14;
        source.connect(filter).connect(envelope);
        envelope.connect(master);
        envelope.connect(delay);
        delay.connect(master);
        delay.connect(feedback).connect(delay);
        feedback.gain.setTargetAtTime(.0001, start + .7, .14);
        source.start(start, 0, .58);
        source.stop(start + .58);
      }

      function chainClick() {
        const start = now();
        const source = context.createBufferSource();
        const filter = context.createBiquadFilter();
        const level = context.createGain();
        source.buffer = noise;
        filter.type = 'bandpass';
        filter.frequency.value = 1150;
        filter.Q.value = .9;
        level.gain.setValueAtTime(.0001, start);
        level.gain.linearRampToValueAtTime(.11, start + .006);
        level.gain.exponentialRampToValueAtTime(.0001, start + .085);
        source.connect(filter).connect(level).connect(master);
        source.start(start, 0, .09);
        source.stop(start + .09);
      }

      master.gain.setTargetAtTime(.2, now(), .16);
      context.resume().catch(() => {
        master.gain.cancelScheduledValues(now());
        master.gain.value = 0;
        closeAfter(100);
      });

      return {
        swell() {
          stringGain.gain.setTargetAtTime(.065, now(), .65);
        },
        heartbeat,
        lightning,
        chainClick,
        lightOn() {
          if (lightIsOn) return;
          lightIsOn = true;
          const start = now();
          stringGain.gain.setTargetAtTime(.0001, start, .18);
          droneGain.gain.setTargetAtTime(.055, start, .35);
          lampGain.gain.setTargetAtTime(.055, start, .09);
          master.gain.cancelScheduledValues(start);
          master.gain.setValueAtTime(master.gain.value, start);
          master.gain.linearRampToValueAtTime(.0001, start + 3);
          closeAfter(3150);
        },
        finish(natural) {
          if (natural && lightIsOn) return;
          const start = now();
          master.gain.cancelScheduledValues(start);
          master.gain.setValueAtTime(Math.max(.0001, master.gain.value), start);
          master.gain.linearRampToValueAtTime(.0001, start + .24);
          closeAfter(300);
        },
      };
    } catch {
      return null;
    }
  }

  function positionGhost() {
    const ghost = stage.querySelector('.intro-ghost');
    const bounds = chain.getBoundingClientRect();
    const ghostBounds = ghost.getBoundingClientRect();
    const mirror = window.matchMedia('(max-width: 500px)').matches;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const centerX = bounds.width ? bounds.left + bounds.width / 2 : width * (mirror ? .08 : .66);
    const centerY = bounds.height ? bounds.top + bounds.height / 2 : 48;
    const ghostWidth = ghostBounds.width;
    const ghostHeight = ghostBounds.height;
    const startX = width * (mirror ? .72 : .12);
    const startY = height * .06;
    const handX = mirror ? .027 : .973;
    const handY = .17;
    const endX = centerX - ghostWidth * handX;
    const endY = centerY - ghostHeight * handY;

    if (mirror) stage.classList.add('is-mirrored');
    else stage.classList.remove('is-mirrored');
    stage.style.setProperty('--ghost-start-x', `${startX}px`);
    stage.style.setProperty('--ghost-start-y', `${startY}px`);
    stage.style.setProperty('--ghost-dx', `${endX - startX}px`);
    stage.style.setProperty('--ghost-dy', `${endY - startY}px`);
    stage.style.setProperty('--lamp-x', `${centerX}px`);
    stage.style.setProperty('--lamp-y', `${centerY}px`);
  }

  function typeNote() {
    if (!dispatch) return;
    let count = 0;
    dispatch.textContent = '';
    typeTimer = window.setInterval(() => {
      count += 1;
      dispatch.textContent = Array.from(line).slice(0, count).join('');
      if (count >= Array.from(line).length) clearInterval(typeTimer);
    }, 28);
  }

  function finish({ chainWasPulled = false, natural = false } = {}) {
    if (done) return;
    done = true;
    state = 'done';
    clearTimers();
    abort.abort();
    try {
      sessionStorage.setItem(storageKey, 'true');
    } catch {
      // Keep the intro skippable when the browser denies session storage.
    }
    if (dispatch) dispatch.textContent = line;
    if (!chainWasPulled && chain.getAttribute('aria-pressed') !== 'true') chain.click();
    else if (chainWasPulled) delete root.dataset.lights;
    delete root.dataset.intro;
    root.classList.remove('intro-flashing', 'intro-lighting', 'intro-shaking');
    wall?.classList.remove('is-lightning');
    stage.remove();
    gate.remove();
    afterimage.remove();
    skip.remove();
    score?.finish(natural);
    live.textContent = 'The lights come on.';
  }

  function startIntro(withSound) {
    if (state !== 'gate' || done) return;
    state = 'intro';
    gate.remove();
    try {
      sessionStorage.setItem(storageKey, 'true');
    } catch {
      // Keep the intro usable even when the browser denies session storage.
    }

    if (withSound) {
      if (soundToggle && soundToggle.getAttribute('aria-pressed') !== 'true') soundToggle.click();
      score = createIntroScore();
    } else if (soundToggle?.getAttribute('aria-pressed') === 'true') {
      soundToggle.click();
    }

    schedule(420, () => {
      stage.classList.add('is-flashing', 'is-revealed');
      root.classList.add('intro-flashing', 'intro-shaking');
      wall?.classList.add('is-lightning');
      score?.lightning();
    });
    schedule(610, () => {
      stage.classList.remove('is-flashing');
      stage.classList.add('is-flickering');
      root.classList.remove('intro-flashing', 'intro-shaking');
      wall?.classList.remove('is-lightning');
    });
    schedule(1120, () => {
      positionGhost();
      stage.classList.add('is-drifting');
    });
    schedule(2100, () => score?.swell());
    schedule(2500, () => stage.classList.add('is-title-card'));
    schedule(3600, () => stage.classList.remove('is-title-card'));
    schedule(2420, () => score?.heartbeat(.075));
    schedule(3160, () => score?.heartbeat(.085));
    schedule(3650, () => score?.heartbeat(.095));
    schedule(4000, () => {
      positionGhost();
      stage.classList.add('is-reaching');
      score?.heartbeat(.105);
    });
    schedule(4500, () => {
      stage.classList.remove('is-reaching');
      stage.classList.add('is-dissolving', 'is-lighting');
      root.classList.add('intro-lighting');
      chain.click();
      score?.chainClick();
      score?.lightOn();
    });
    schedule(5120, () => root.classList.remove('intro-lighting'));
    schedule(5280, () => afterimage.classList.add('is-visible'));
    schedule(5440, () => afterimage.classList.remove('is-visible'));
    schedule(5550, typeNote);
    schedule(7150, () => finish({ natural: true }));
  }

  function onPointerDown(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest('.intro-gate, .intro-skip, a[href]')) return;
    finish({ chainWasPulled: target.closest('#lamp-chain') === chain });
  }

  function onKeyDown(event) {
    const target = event.target instanceof Element ? event.target : null;
    const gateChoice = target?.closest('.intro-gate button');
    const isButtonActivation = event.key === 'Enter' || event.key === ' ';
    const isNavigation = ['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(event.key);

    if (state === 'gate') {
      if (gateChoice && (isButtonActivation || isNavigation)) return;
      startIntro(false);
      return;
    }
    if (state === 'intro' && !(target?.closest('.intro-skip') && isButtonActivation)) {
      finish();
    }
  }

  gate.querySelector('.intro-enter-sound').addEventListener('click', () => startIntro(true));
  gate.querySelector('.intro-enter-silent').addEventListener('click', () => startIntro(false));
  skip.addEventListener('click', () => finish());
  window.addEventListener('pointerdown', onPointerDown, { capture: true, signal: abort.signal });
  window.addEventListener('keydown', onKeyDown, { capture: true, signal: abort.signal });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) finish();
  }, { signal: abort.signal });

  const stopOpening = () => document.getElementById('skip-opening')?.click();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', stopOpening, { once: true });
  } else {
    window.setTimeout(stopOpening, 0);
  }

  gate.querySelector('.intro-enter-sound').focus({ preventScroll: true });
}
