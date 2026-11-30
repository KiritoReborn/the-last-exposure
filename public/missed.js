import { matchRoute, routes } from './routes.js';

const list = document.querySelector('#missed-addresses-list');
if (list) {
  const showEmpty = () => {
    list.replaceChildren();
    const item = document.createElement('li');
    item.className = 'missed-empty';
    item.textContent = 'No missed calls logged yet.';
    list.append(item);
  };

  try {
    const response = await fetch('/api/missed', { headers: { accept: 'application/json' } });
    if (!response.ok) throw new Error(`Missed-address request failed with ${response.status}.`);
    const entries = await response.json();
    if (!Array.isArray(entries) || entries.length === 0) {
      showEmpty();
    } else {
      const fragment = document.createDocumentFragment();
      for (const entry of entries.slice(0, 10)) {
        if (typeof entry.path !== 'string' || !Number.isSafeInteger(entry.count) || entry.count < 1) continue;
        const destination = routes[matchRoute(entry.path)] ?? routes.home;
        const item = document.createElement('li');
        item.className = 'missed-entry';

        const path = document.createElement('span');
        path.className = 'missed-path';
        path.textContent = entry.path;
        const count = document.createElement('span');
        count.className = 'missed-count';
        count.textContent = `${entry.count} ${entry.count === 1 ? 'call' : 'calls'}`;
        const link = document.createElement('a');
        link.href = destination.href;
        link.textContent = `Closest: ${destination.label}`;

        item.append(path, count, link);
        fragment.append(item);
      }
      if (fragment.childElementCount) list.replaceChildren(fragment);
      else showEmpty();
    }
  } catch {
    showEmpty();
  }
}
