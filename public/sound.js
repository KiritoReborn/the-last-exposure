const preferenceKey = 'forgotten-exchange.sound';

export function createSound(toggle) {
  let preferred = false;
  let playing = false;
  let context;
  let master;
  let noise;
  let motor;
  let activation = 0;
  let lastRustle = -1;
  const text = toggle.querySelector('span') ?? toggle;
  try { preferred = localStorage.getItem(preferenceKey) === 'on'; } catch {}

  function label() {
    text.textContent = playing ? 'Sound on' : preferred ? 'Resume sound' : 'Sound off';
    toggle.setAttribute('aria-pressed', String(playing));
  }

  function tone(type, frequency, target, gain, duration, slide = frequency) {
    const start = context.currentTime;
    const osc = context.createOscillator();
    const level = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    level.gain.value = gain;
    osc.connect(level).connect(target);
    osc.start();
    if (duration) {
      osc.frequency.exponentialRampToValueAtTime(slide, start + duration);
      level.gain.exponentialRampToValueAtTime(.0001, start + duration);
      osc.stop(start + duration + .02);
    }
  }

  function texture({ frequency, gain, duration, sustain = false, delay = 0 }) {
    const start = context.currentTime + delay;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const level = context.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = .8;
    source.connect(filter).connect(level).connect(master);
    level.gain.setValueAtTime(.0001, start);
    level.gain.linearRampToValueAtTime(gain, start + (sustain ? .15 : .008));
    if (!sustain) level.gain.exponentialRampToValueAtTime(.0001, start + duration - .01);
    source.start(start);
    source.stop(start + duration);
    return () => {
      const now = context.currentTime;
      level.gain.cancelAndHoldAtTime?.(now);
      level.gain.setTargetAtTime(.0001, now, .016);
      try { source.stop(now + .085); } catch {}
    };
  }

  async function start() {
    const id = ++activation;
    try {
      if (!context) {
        const Audio = window.AudioContext ?? window.webkitAudioContext;
        if (!Audio) {
          toggle.disabled = true;
          text.textContent = 'Sound unavailable';
          return false;
        }
        context = new Audio();
        master = context.createGain();
        master.gain.value = 0;
        master.connect(context.destination);
        noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        tone('sine', 49, master, .045);
        tone('sine', 73.6, master, .014);
        tone('triangle', 98.12, master, .009);
      }
      await context.resume();
      if (id !== activation || context.state !== 'running') return false;
      master.gain.setTargetAtTime(.52, context.currentTime, .08);
      playing = true;
      texture({ frequency: 740, gain: .058, duration: .29 });
      tone('triangle', 118, master, .035, .25, 102);
      label();
      return true;
    } catch {
      return false;
    }
  }

  function save(value) {
    preferred = value;
    try { localStorage.setItem(preferenceKey, value ? 'on' : 'off'); } catch {}
  }

  toggle.addEventListener('click', async () => {
    if (playing || preferred && context?.state === 'running') {
      ++activation;
      master?.gain.setTargetAtTime(0, context.currentTime, .02);
      motor?.();
      motor = null;
      playing = false;
      save(false);
      label();
    } else {
      save(true);
      if (!await start() && !toggle.disabled) label();
    }
  });

  label();
  return {
    mechanism(kind) {
      if (!playing) return;
      const cues = {
        guard: [540, .07, .08, 330],
        power: [178, .13, .16, 80],
        ring: [320, .065, .21, 230],
        detent: [680, .07, .07, 380],
        patch: [216, .085, .15, 57],
        lever: [140, .12, .19, 52],
        release: [115, .07, .12, 65],
        denied: [106, .035, .17, 74],
      };
      const [frequency, gain, duration, slide] = cues[kind];
      tone('triangle', frequency, master, gain, duration, slide);
      if (kind === 'ring') {
        for (let i = 0; i < 4; i++) texture({ frequency: 920, gain: .045, duration: .067, delay: i * .13 });
      }
    },
    rustle() {
      if (!playing || context.currentTime - lastRustle < .12) return;
      lastRustle = context.currentTime;
      texture({ frequency: 680, gain: .038, duration: .14 });
    },
    connect(reduced) {
      if (!playing) return;
      motor?.();
      motor = null;
      tone('sine', 210, master, .19, .15, 55);
      texture({ frequency: 1600, gain: .12, duration: .075 });
      texture({ frequency: 2100, gain: .075, duration: .06, delay: .13 });
      if (!reduced) motor = texture({ frequency: 440, gain: .12, duration: 1.57, sustain: true, delay: .12 });
    },
    complete() {
      if (!playing) return;
      motor?.();
      motor = null;
      tone('triangle', 920, master, .06, .045, 460);
      texture({ frequency: 2300, gain: .13, duration: .27 });
    },
  };
}
