import { matchRoute, routes, sanitizePath } from './routes.js';

// Plain help panel. The HTML already works without JS; this adds the typo match, back, copy, search and report.
export function mountHelp(t) {
  const root = document.querySelector('#help-desk');
  const what = root.querySelector('#help-what');
  const best = root.querySelector('#help-match');
  const back = root.querySelector('#help-back');
  const copy = root.querySelector('#help-copy');
  const report = root.querySelector('#help-report');
  const status = root.querySelector('#help-status');
  const search = root.querySelector('#help-search');
  const empty = root.querySelector('#help-empty');
  const items = [...root.querySelectorAll('#help-pages li')];
  const path = sanitizePath(location.pathname);
  const match = matchRoute(location.pathname);
  let statusKey = '';

  function render() {
    what.textContent = match
      ? t('The address {path} does not exist. It looks like a typo of {page}.', { path: () => path, page: routes[match].label })
      : t('The address {path} does not exist. It is not a page on this site.', { path: () => path });
    best.hidden = !match;
    if (match) {
      const link = document.createElement('a');
      link.href = routes[match].href;
      link.textContent = routes[match].href;
      const [before, after] = t('Did you mean {link}?').split('{link}');
      best.replaceChildren(before, link, after ?? '');
    }
    status.textContent = statusKey && t(statusKey);
  }
  const say = (key) => { statusKey = key; render(); };

  let sameOrigin = false;
  try { sameOrigin = new URL(document.referrer).origin === location.origin; } catch {}
  back.hidden = !(sameOrigin || history.length > 1);
  back.addEventListener('click', () => history.back());

  copy.addEventListener('click', async () => {
    try {
      // Some browsers leave the permission prompt pending forever; fall back after 800 ms.
      await Promise.race([
        navigator.clipboard.writeText(location.href),
        new Promise((_, reject) => setTimeout(reject, 800)),
      ]);
    } catch {
      const field = Object.assign(document.createElement('textarea'), { value: location.href });
      document.body.append(field);
      field.select();
      const done = document.execCommand('copy');
      field.remove();
      if (!done) return say('Could not copy. Select the address in the bar above.');
    }
    say('Copied');
  });

  report.addEventListener('click', async () => {
    report.disabled = true;
    const body = JSON.stringify({ path: location.pathname, referrer: document.referrer });
    let sent = false;
    if (navigator.onLine) {
      try {
        const response = await fetch('/api/report', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: AbortSignal.timeout(3500),
        });
        sent = response.ok;
      } catch {}
    }
    if (!sent) try { localStorage.setItem('forgotten-exchange.report', body); } catch {}
    say(sent ? 'Thanks, the operator will check this line.' : 'Couldn’t reach the operator. Noted on this device.');
  });

  const words = (item) => {
    const route = routes[item.dataset.page];
    return [route.label, item.textContent, route.href, ...route.words].join(' ').toLowerCase();
  };
  const visibleLinks = () => items.filter((item) => !item.hidden).map((item) => item.querySelector('a'));
  search.addEventListener('input', () => {
    const query = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    for (const item of items) item.hidden = !query.every((word) => words(item).includes(word));
    empty.hidden = visibleLinks().length > 0;
  });
  root.addEventListener('keydown', (event) => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    const links = visibleLinks();
    const index = links.indexOf(document.activeElement);
    if (event.target !== search && index < 0) return;
    event.preventDefault();
    const next = index + (event.key === 'ArrowDown' ? 1 : -1);
    (next < 0 ? search : links[Math.min(next, links.length - 1)])?.focus();
  });
  search.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && visibleLinks()[0]) location.assign(visibleLinks()[0].href);
  });

  root.querySelector('.help-tools').hidden = false;
  root.querySelector('.help-search').hidden = false;
  render();
  return render;
}
