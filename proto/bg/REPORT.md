# Haunted exchange-room background

## Research and design notes

- [Awwwards WebGL collection](https://www.awwwards.com/awwwards/collections/webgl/) — studied full-screen depth, restrained motion, and the way light establishes a focal point before interaction.
- [Virtually Ever After Studio — Awwwards](https://www.awwwards.com/sites/virtually-ever-after-studio) — took the sense of discovering a place through small, legible interactions rather than adding a conventional UI on top.
- [Rain & Water Effect Experiments — Codrops](https://tympanus.net/codrops/2015/11/04/rain-water-effect-experiments/) — used layered, inexpensive moving streaks and a separate static field to give rain different scales; this build uses a bounded 2D canvas rather than its WebGL refraction.
- [Dynamic CSS Masks with Custom Properties and GSAP — Codrops](https://tympanus.net/codrops/2021/05/04/dynamic-css-masks-with-custom-properties-and-gsap/) — informed the pointer-positioned CSS mask for the torch reveal; the implementation here is native CSS with no GSAP.
- [Rain on the Window — CodePen](https://codepen.io/Jason-Leisure/pen/EaymNpa) — reference for treating the pane as an interactive surface, not a flat background.
- [Interactive Foggy Window — CodePen](https://codepen.io/Raed-Ennab/pen/ZYWPWej) — inspired the slowly restoring condensation and touch-sized wipe gesture; no source code or assets were copied.
- [Road to the IGF: Lucas Pope's Papers, Please — Game Developer](https://www.gamedeveloper.com/design/road-to-the-igf-lucas-pope-s-i-papers-please-i-) — took the quiet booth ambience, muted colors, and sparse, purposeful soundless motion as a model for the operator's room.

The scene is original HTML, CSS, canvas and hand-drawn SVG. No third-party code, textures, fonts, or runtime requests are used. The existing project's worn wood/brass and safelight palette informed the dark walnut, soot, old-paper, and sodium-neon colors. "Iron Nest" could not be tied to a reliable atmospheric-room source in the timebox, so no specific design detail is attributed to it.

## Delivered

- `bg.css`, `bg.js`, `assets/`, `demo.html`, `REPORT.md`, and `shots/`.
- The window rain, dust and fog are rendered locally. The city, wallpaper, and hat-and-long-coat figure are original SVGs; wallpaper, conduit, dead switchboards, clock, notices, portrait, chalk, neon, light sweep, grain and vignette are CSS/HTML.
- Lightning is a cold-white double flicker that lasts 120 ms, with a bright window wash, room-wide flash and diagonal pipe/wall shadows; the SVG figure is layered above the flash and disappears immediately afterward.
- The room uses blackout `#12090c`, walnut `#352720`, bone `#f1e6d6`, safelight red `#ff5c61`, and brass `#d9ab68`; a low red glow tints the wallpaper. The mountable layer contains no desk, desk lamp, pot, or receiver; those remain demo-only.
- Pointer movement creates depth and a soft wall torch; phone touch wipes the pane and tries device-orientation permission on the first gesture. Notices/photos spring when touched, the sign flickers when tapped, and `onEvent('connect')` surges the room, pauses rain and hides the silhouette.
- Motion is static when reduced motion is requested or preferred; animation and timers pause while the document is hidden.

## Mount

1. Import `initBackground` from `./bg.js` and load `./bg.css`.
2. Call `const bg = initBackground(sceneElement, { reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches })` on a positioned, full-size scene root.
3. Call `bg.onEvent('connect')` for a connection; call `bg.destroy()` when unmounting.

## Performance and assets

Chrome measured 60 fps at 1440 × 900 and 60 fps at a 390 × 844 phone viewport with 4× CPU throttling. These are animation-frame measurements in headless Chrome, not a physical handset benchmark. Rain paints at 30 fps and the fog/dust canvas at 20 fps on desktop (30 fps on phone) while the scene loop and pointer response remain at 60 fps. Canvas pixel ratios stay at or below 1 (below the 1.5 cap). The three original SVG assets total 2,938 bytes, well under the 600 KB limit.

## Captures

`shots/` contains refreshed captures: `room-1440.png`, `room-390.png`, `torch-1440.png`, `torch-390.png`, `lightning-1440.png`, and `lightning-390.png`. Both lightning captures freeze the second flash pulse so the wash, thrown shadows, and outside figure are clearly visible.
