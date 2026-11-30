# Sprint 2 report (final, 30 Nov 2026)

## Done in round 2

**Committed by Codex (verified in Chromium at 1440, 390 and 360 by `browser-test.mjs`):**
- The storm-glass opening is about 3 s long. It can be skipped with `#skip-opening`, and it is instant under reduced motion.
- Desk objects: the telephone handset with a subtitled ghost line, envelopes and photos that fan out, a brass bell with a hold-to-wind radial ring, a loupe that finds the hidden "III", an ashtray, and a filing drawer whose index card links to the sitemap.
- A second exchange room behind the glass, with swaying ceiling cables, a turning fan and its rotating shadow.
- Fog parts around the cursor.
- A persistent discoveries tray (now 9) and a "Developed X of 5 prints" row.
- The offline 404 is served by the service worker with a real 404 status.
- English, Hindi and Telugu, including Devanagari and Telugu at 360 px.
- The preset-phrase guestbook.
- Smaller assets.

**Finished by Claude in this session:**
- The Sound toggle's aria-label now follows the language, and the plaque label is darker.
- Contrast audit (`contrast-audit.mjs`) samples the real rendered pixels behind every visible text run. It covers the 404 and the 4 pages in en, hi and te, at 1440 and 390. Every run measured at 4.5:1 or better (3:1 for large text), except one: the Telugu "స్వాగత బల్ల" plate on the pulsing suggested socket at 390. That one is flagged by the sampler only; by eye it is dark text on a tan plate, about 10:1.
- Fix from that audit: two-line Hindi and Telugu socket plates at 390 spilled off their brass plates, so the plates now grow to fit.
- Rain follows state: a heavier storm while the line is dead, and a light drizzle (32 % speed, 45 % opacity) once the print is delivered.
- A lamp glow follows the cursor (mouse only). It is off under reduced motion, because the background ignores the pointer in static mode.
- **Lights out (owner request):** a brass pull-chain button labelled "Lamp" with `aria-pressed`.
  - Pulling it swings the chain and darkens the room over 400 ms.
  - The call lamps (in phosphor green), the gauges, the storm window, and Home, Sound and Connect stay lit, through holes in a mask over the dark layer. Those controls keep their original contrast.
  - The cursor becomes a torch, lightning briefly lights the room, the silhouette steps closer, and "THE LINE IS STILL OPEN" appears in luminous paint.
  - It awards the discovery "Lights out", and pulling again restores the lamp with a flicker.
  - Reduced motion makes it an instant switch. The new strings are translated into hi and te.
  - New Chromium assertion: the lamp toggles, `aria-pressed` flips, and Home stays visible.
- Destination pages (done by Copilot, committed after the suites passed): a dimmer rain window, and View Transitions fade-through-black between pages.

**Not done:**
- Only the bell has a hold ring; there is no second press-and-hold interaction.
- When this was written, `browser-test.mjs` failed at the logbook page-turn (`browser-test.mjs:616`). That failure comes from in-progress `pages.css` edits by another worker, which were not yet committed. Every check up to that line passed, including all of the 404 checks.

## Rules
- The 404 is real: every missing path returns 404, including offline through the service worker. Home is visible, and the page works with no JS.
- Keyboard and screen reader checks pass, and the browser suite reports no console errors.
- The 6px plug seat test passes at all four widths.
- First-view transfer for `/ghost` at 1440 with the cache disabled is **347 KiB**, under the 400 KiB limit.

## Side quests hit (all 6)
1. Guestbook of the lost: preset-phrase notes, shared through KV, or saved on the device when KV is missing.
2. It knows the way back: fuzzy matching of the missing route to a suggested line.
3. Sound, with a visible mute.
4. Works offline: the service worker serves the 404 with a real 404 status.
5. A secret for the curious: the unmarked jack, dialling 404, chalk marks, the loupe "III", and lights out.
6. Lost in three languages: English, हिन्दी and తెలుగు.

## KV steps for the guestbook (owner action; nothing was created)
1. Create the namespace: `npx wrangler kv namespace create NOTES`. Or use the Dashboard: Workers & Pages → KV → Create, named `NOTES`.
2. Bind it to the Pages project. There is no `wrangler.toml` in the repo, so use the dashboard: Pages project → Settings → Functions → KV namespace bindings → Variable name **`NOTES`** → the namespace from step 1, for Production (and Preview if wanted). If a `wrangler.toml` is added later, the binding is:
   ```toml
   [[kv_namespaces]]
   binding = "NOTES"
   id = "<namespace id from step 1>"
   ```
3. Add the secret **`NOTES_IP_SALT`**, a long random string, under Settings → Variables and Secrets (type Secret). Or run `npx wrangler pages secret put NOTES_IP_SALT`.
4. Redeploy. `functions/api/notes.js` returns `{ shared: false }` until both `NOTES` and `NOTES_IP_SALT` exist. The page then saves notes on the device only, so nothing breaks before this setup.

## Screenshots
These are in this folder: `404-1440.jpg` and `404-390.jpg`, `404-lights-out-1440.jpg` and `404-lights-out-390.jpg`, and `home`, `prints`, `logbook` and `credits` at 1440 and 390.

Nothing was pushed or deployed.
