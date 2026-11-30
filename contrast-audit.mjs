// Measures text contrast against the real rendered background (photos and textures included).
// Run with `node server.mjs` up: node contrast-audit.mjs. Exits 1 if anything fails WCAG AA.
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const base = process.env.EXCHANGE_URL ?? 'http://localhost:4040';
const scripts = process.env.TASTE_SKILL_DIR
  ? pathToFileURL(join(resolve(process.env.TASTE_SKILL_DIR), 'scripts/lib/cdp.mjs'))
  : new URL('../.claude/skills/design-taste-frontend/scripts/lib/cdp.mjs', import.meta.url);
const { Browser } = await import(scripts);

const paths = ['/ghost', '/', '/prints/', '/logbook/', '/credits/'];
const widths = [1440, 390];
const browser = await Browser.launch({ extraArgs: ['--disable-gpu'] });
const failures = [];

function collect() {
  const out = [];
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const el = node.parentElement;
    if (!node.textContent.trim() || seen.has(el) || el.closest('[hidden],[aria-hidden="true"],script,style,noscript,option')) continue;
    seen.add(el);
    const range = document.createRange();
    range.selectNodeContents(node);
    const r = range.getBoundingClientRect();
    const s = getComputedStyle(el);
    if (r.width < 2 || r.height < 2 || s.visibility !== 'visible') continue;
    let opacity = 1;
    for (let p = el; p; p = p.parentElement) opacity *= Number(getComputedStyle(p).opacity);
    if (el.getBoundingClientRect().width <= 1 || el.getBoundingClientRect().height <= 1) continue;
    if (opacity < 0.05 || el.closest('.sr-only, details:not([open]) > :not(summary)')) continue;
    let clipped = false;
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const ps = getComputedStyle(p);
      if (ps.overflow === 'visible' && ps.clipPath === 'none') continue;
      const pr = p.getBoundingClientRect();
      if (r.right <= pr.left + 1 || r.left >= pr.right - 1 || r.bottom <= pr.top + 1 || r.top >= pr.bottom - 1) { clipped = true; break; }
    }
    if (clipped) continue;
    const cx = r.left + Math.min(r.width / 2, 20), cy = r.top + r.height / 2;
    const hit = document.elementFromPoint(cx, cy);
    if (hit && !el.contains(hit) && !hit.contains(el)) continue;
    if (r.top < 0 || r.bottom > innerHeight || r.right < 0 || r.left > innerWidth) continue;
    const size = parseFloat(s.fontSize);
    const bold = Number(s.fontWeight) >= 700;
    out.push({
      text: node.textContent.trim().slice(0, 40), color: s.color, opacity,
      rect: [r.left, r.top, r.width, r.height],
      large: size >= 24 || (bold && size >= 18.66),
      tag: el.tagName.toLowerCase() + (el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''),
    });
  }
  return out;
}

async function measure(items, png) {
  const img = new Image();
  img.src = 'data:image/png;base64,' + png;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = img.width; canvas.height = img.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return items.map((item) => {
    // Glyphs sit in the middle of the line box; the box edges can overhang a small plate.
    const [x, y, w, h] = [item.rect[0], item.rect[1] + item.rect[3] * 0.25, item.rect[2], item.rect[3] * 0.5].map(Math.round);
    const cw = Math.max(1, Math.min(w, canvas.width - x)), ch = Math.max(1, Math.min(h, canvas.height - y));
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return { ...item, ratio: null };
    const data = ctx.getImageData(x, y, cw, ch).data;
    const m = item.color.match(/[\d.]+/g).map(Number);
    const alpha = (m[3] ?? 1) * item.opacity;
    const ratios = [];
    const step = Math.max(4, Math.floor(data.length / 4 / 400)) * 4;
    for (let i = 0; i < data.length; i += step) {
      const bg = [data[i], data[i + 1], data[i + 2]];
      const fg = m.slice(0, 3).map((c, k) => c * alpha + bg[k] * (1 - alpha));
      const a = lum(...fg), b = lum(...bg);
      ratios.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
    }
    ratios.sort((p, q) => p - q);
    return { ...item, ratio: ratios[Math.floor(ratios.length * 0.1)] };
  });
}

for (const language of ['en', 'hi', 'te']) {
  for (const width of widths) {
    for (const path of paths) {
      const page = await browser.newPage({ width, height: width > 500 ? 900 : 844, mobile: width < 500, reducedMotion: true });
      await page.goto(base + '/ghost', { settleMs: 200 });
      await page.eval((lang) => localStorage.setItem('forgotten-exchange.language', lang), language);
      await page.goto(base + path, { settleMs: 1800 });
      const height = await page.eval(() => document.documentElement.scrollHeight);
      const view = width > 500 ? 900 : 844;
      for (let y = 0; y < height; y += view - 100) {
        await page.eval(`scrollTo(0, ${y})`);
        await new Promise((done) => setTimeout(done, 150));
        const items = await page.eval(collect);
        await page.eval(() => {
          const style = document.createElement('style');
          style.id = 'contrast-hide';
          style.textContent = '*, *::before, *::after { color: transparent !important; text-shadow: none !important; -webkit-text-fill-color: transparent !important; caret-color: transparent !important; transition: none !important; }';
          document.head.append(style);
        });
        const png = await page.screenshot({ format: 'png' });
        const results = await page.eval(`(${measure})(${JSON.stringify(items)}, ${JSON.stringify(png)})`);
        await page.eval(() => document.querySelector('#contrast-hide').remove());
        for (const r of results) {
          if (r.ratio == null) continue;
          const need = r.large ? 3 : 4.5;
          if (r.ratio < need) failures.push(`${language} ${width} ${path} ${r.tag} "${r.text}" ${r.ratio.toFixed(2)} < ${need}`);
        }
      }
      await page.close();
    }
  }
}
await browser.close();
console.log(failures.length ? failures.join('\n') : 'All measured text meets WCAG AA contrast.');
process.exitCode = failures.length ? 1 : 0;
