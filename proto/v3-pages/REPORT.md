# Destination pages v3

## What changed

Copied and upgraded the current front desk, prints, logbook and credits pages.
The pages use CSS perspective with pointer parallax and opt-in device tilt,
without WebGL or third-party requests. Prints swing on damped springs and can
be dragged/lifted; the logbook turns between two accessible leaves with a
moving edge shadow; the credits plaque tilts with a pointer-following glint; the
front desk counter rolls and its operator note lifts on hover. Reduced motion
disables the depth and motion treatments. The existing links and page content
are retained.

## Browser checks

Rendered every page at 1440px and 390px. All eight captures had no console
errors, failed same-origin requests, or horizontal document overflow. Verified
print dragging/lift and normal print inspection, logbook page switching, and
the reduced-motion state in Chromium.

## Screenshots

Viewport captures (1440 × 1100 and 390 × 1100):

| Page | 1440px | 390px |
| --- | --- | --- |
| Front desk | `shots/front-1440.png` | `shots/front-390.png` |
| Prints | `shots/prints-1440.png` | `shots/prints-390.png` |
| Logbook | `shots/logbook-1440.png` | `shots/logbook-390.png` |
| Credits | `shots/credits-1440.png` | `shots/credits-390.png` |

## Asset inventory

The destination pages reuse assets already under `public/`; this prototype
adds no asset files. The separate `assets-v3/` package is **868,221 bytes
(847.9 KiB)** before credits: walnut maps 86,506 B, aged metal maps 177,116 B,
desk leather maps 191,746 B, ivory maps 39,628 B, paper maps 297,712 B, the
HDRI 31,685 B, and nine sounds 43,828 B. `../../assets-v3/CREDITS.md` lists each
file size, author, CC0 licence and source URL.

## Exact merge steps for Codex

1. Copy these six files:
   - `proto/v3-pages/front/index.html` → `public/index.html`
   - `proto/v3-pages/prints/index.html` → `public/prints/index.html`
   - `proto/v3-pages/logbook/index.html` → `public/logbook/index.html`
   - `proto/v3-pages/credits/index.html` → `public/credits/index.html`
   - `proto/v3-pages/pages.css` → `public/pages.css`
   - `proto/v3-pages/depth.js` → `public/destination-depth.js`
2. In the four copied HTML files, use `/pages.css` and
   `/destination-depth.js`; change `/public/destination.js` to
   `/destination.js`, `/public/ghost/deep` to `/ghost/deep`, and the
   destination-page `href="../front/"` links to `href="/"`.
3. In the copied HTML and CSS, remove the `/public` prefix from asset URLs
   (fonts, icons, favicon, materials and print photographs), so they resolve
   from the deployed `public/` root.
4. Keep the existing `public/destination.js`, `public/sound.js`, fonts,
   materials, icons, favicon, print photographs and `/ghost/deep` route; do
   not copy the prototype screenshots.

At this handoff, the parallel Codex worktree already has modified destination
HTML plus in-progress `public/pages.css` and `public/destination-depth.js`.
Merge the prototype changes into those current files rather than overwriting
them. This worker did not edit `public/`, `functions/`, `test.mjs` or
`server.mjs`.
