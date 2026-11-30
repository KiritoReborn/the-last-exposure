import { formatNote, signatures, templates } from './note-presets.js';

export function mountGuestbook(spool) {
  const key = 'forgotten-exchange.local-note';
  const form = spool.querySelector('form');
  const list = spool.querySelector('.note-list');
  const status = spool.querySelector('.note-feedback');
  const button = form.querySelector('button');
  const { detail, sign, template } = form.elements;
  let remote = [];
  let local;
  let shared = false;
  try { local = JSON.parse(localStorage.getItem(key)); } catch {}

  function options(select, entries) {
    select.replaceChildren(...Object.entries(entries).map(([value, text]) => new Option(text, value)));
  }
  function updateDetail() {
    options(detail, templates[template.value].choices);
  }
  function render() {
    const entries = local && formatNote(local) ? [local, ...remote] : remote;
    list.replaceChildren(...entries.map((entry) => {
      const { text, signature } = formatNote(entry);
      const slip = document.createElement('li');
      slip.textContent = text;
      if (signature) {
        const from = document.createElement('span');
        from.textContent = '— ' + signature;
        slip.append(from);
      }
      return slip;
    }));
  }
  async function json(init) {
    if (!navigator.onLine || document.querySelector('#offline-note')?.hidden === false) return null;
    try {
      const response = await fetch('/api/notes', { ...init, signal: AbortSignal.timeout(3500) });
      return response.ok ? await response.json() : null;
    } catch { return null; }
  }

  options(template, Object.fromEntries(Object.entries(templates).map(([value, { label }]) => [value, label])));
  options(sign, signatures);
  updateDetail();
  template.addEventListener('change', updateDetail);
  render();
  form.hidden = false;

  const openLine = json().then((response) => {
    shared = response?.shared === true;
    if (Array.isArray(response?.notes)) remote = response.notes.filter(formatNote).slice(0, 20);
    render();
  });
  const waiting = 'Notes will be sent when you’re back online.';
  let pending = null;
  if (!navigator.onLine) status.textContent = waiting;
  addEventListener('offline', () => { status.textContent = waiting; });
  addEventListener('online', async () => {
    const response = await json();
    shared = response?.shared === true;
    if (!pending) { status.textContent = ''; return; }
    const sent = shared && await json({
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pending),
    });
    if (sent?.shared && formatNote(sent.note)) {
      remote = [sent.note, ...remote].slice(0, 20);
      local = null;
      try { localStorage.removeItem(key); } catch {}
      status.textContent = 'Your note was sent.';
    } else {
      status.textContent = 'Saved on this device.';
    }
    pending = null;
    render();
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    const preset = Object.fromEntries(new FormData(form));
    if (!formatNote(preset)) return;
    button.disabled = true;
    if (!navigator.onLine) {
      local = preset;
      pending = preset;
      try { localStorage.setItem(key, JSON.stringify(preset)); } catch {}
      status.textContent = waiting;
      render();
      button.disabled = false;
      return;
    }
    try {
      await openLine;
      const response = shared && await json({
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(preset),
      });
      if (response?.shared && formatNote(response.note)) {
        remote = [response.note, ...remote].slice(0, 20);
        status.textContent = 'Left for the next caller.';
      } else {
        local = preset;
        try { localStorage.setItem(key, JSON.stringify(preset)); } catch {}
        status.textContent = 'Saved on this device.';
      }
      render();
    } finally {
      button.disabled = false;
    }
  });
}
