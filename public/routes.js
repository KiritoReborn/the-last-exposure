export const routes = Object.freeze({
  home: { href: '/', label: 'Front desk', scene: 'corridor', words: ['home', 'front', 'desk', 'index', 'exchange'], note: 'A light is still on at the front desk.' },
  prints: { href: '/prints/', label: 'Developed prints', scene: 'pier', words: ['print', 'prints', 'gallery', 'photo', 'photos', 'developed', 'archive'], note: 'The far end of the pier came through on the second exposure.' },
  logbook: { href: '/logbook/', label: 'The logbook', scene: 'stairs', words: ['log', 'logbook', 'journal', 'records', 'notes', 'diary'], note: 'The stairwell is in the log. No one signed it out.' },
  credits: { href: '/credits/', label: 'Credits', scene: 'fog', words: ['credit', 'credits', 'about', 'team', 'people', 'thanks'], note: 'Every print passed through someone’s hands.' },
});

export const secret = Object.freeze({ scene: 'corridor', note: 'I took one last photograph of the room. I was on the other side of the door.' });

export function decodedPath(path) {
  // Decode code points separately so a malformed escape does not hide valid ones.
  return path.replace(/%f[0-4](?:%[89ab][\da-f]){3}|%e[\da-f](?:%[89ab][\da-f]){2}|%c[2-9a-f]%[89ab][\da-f]|%d[\da-f]%[89ab][\da-f]|%[0-7][\da-f]/gi, (point) => {
    try { return decodeURIComponent(point); } catch { return point; }
  });
}

export function sanitizePath(path) {
  const clean = decodedPath(path).replace(/[\p{Cc}\p{Cf}]/gu, '');
  const characters = Array.from(clean.startsWith('/') ? clean : '/' + clean);
  return characters.length > 48 ? characters.slice(0, 47).join('') + '…' : characters.join('');
}

export function addressSize(label) {
  const length = Array.from(label).length;
  if (label.split('/').some((part) => Array.from(part).length > 29)) return 'dense-address';
  if (length > 21) return 'long-address';
  if (length > 14) return 'medium-address';
  return '';
}

export function renderMissingPath(shell, pathname) {
  const label = sanitizePath(pathname);
  const escaped = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const safe = label.replace(/[&<>"']/g, (character) => escaped[character]);
  const size = addressSize(label);
  const body = shell.replace('id="missing-path">this address', () => `id="missing-path">${safe}`);
  return size ? body.replace('id="error-title"', `id="error-title" class="${size}"`) : body;
}

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (const [i, letter] of Array.from(a).entries()) {
    const next = [i + 1];
    for (let j = 0; j < b.length; j++) {
      next.push(Math.min(row[j + 1] + 1, next[j] + 1, row[j] + (letter !== b[j])));
    }
    row = next;
  }
  return row[b.length];
}

export function matchRoute(path) {
  const words = decodedPath(path).toLowerCase().match(/[a-z]+/g) ?? [];
  let best = null;
  let score = Infinity;
  for (const [key, { words: keywords }] of Object.entries(routes)) {
    for (const word of words) {
      for (const keyword of keywords) {
        if (word === keyword) {
          if (score > 0) { best = key; score = 0; }
          continue;
        }
        if (word.length < 4 || keyword.length < 4 || Math.abs(word.length - keyword.length) > 2) continue;
        const limit = Math.max(word.length, keyword.length) >= 5 ? 2 : 1;
        const edits = distance(word, keyword);
        const value = edits / Math.max(word.length, keyword.length);
        if (edits <= limit && value < score) { best = key; score = value; }
      }
    }
  }
  return best;
}

export const photoIds = new Set([...Object.keys(routes), 'secret']);
