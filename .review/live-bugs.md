# Live Site Bug Hunt & UI Review — `https://the-last-exposure.pages.dev`

**Tested:** Live production deployment on `https://the-last-exposure.pages.dev` (read-only)  
**Viewports & Modes:** Desktop `1440×900`, Tablet `768×1024` & `680×800`, Mobile `390×844` & `360×740` (with touch emulation), keyboard-only navigation, `prefers-reduced-motion: reduce`, mid-animation viewport resize, mid-animation reload, browser Back/Forward, rapid double-clicks, slow photo load, and all 4 destination pages (`/`, `/prints/`, `/logbook/`, `/credits/`).  
**Screenshots:** Saved in `hack404/.review/live-shots/`

---

## Summary Counts

| Severity | Count |
| --- | --- |
| High | 2 |
| Medium | 6 |
| Low | 4 |
| **Total Bugs** | **12** |

Plus **7 ranked "feels basic / cheap" UI & design findings** (including the 4 plain destination pages).

**Console / Runtime Notes:**
- Zero uncaught JS `pageerror` exceptions were observed on any tested route or interaction.
- All static assets (`/style.css`, `/exchange.js`, `/routes.js`, `/photograph.js`, `/sound.js`, `/print-room.js`, `/favicon.svg`, fonts, textures, `/prints/?photo=*`, and `/prints/photos/*.jpg`) returned HTTP `200`.
- Every 404 route (`/ghost`, `/deep/lost/page`, `/logbok`, `/secret`, long paths) logs the standard browser console error `Failed to load resource: the server responded with a status of 404 ()` for the document itself (expected for an HTTP 404 response).

---

## Numbered Bugs

### 1. Plug drag cannot unplug an active socket and snaps prematurely to the whole button box
- **Severity:** High
- **Steps to reproduce:**
  1. Open `https://the-last-exposure.pages.dev/ghost` at `1440×900`.
  2. Drag `#plug` from its resting cradle toward the `Logbook` socket; stop halfway over the top/edge of the `Logbook` nameplate (`~65px` above the jack hole).
  3. Alternatively, plug into `Prints` (click or drag), then grab `#plug`, drag it off the switchboard (e.g. to `(720, 250)` or `(300, 200)`), and release the pointer in empty space.
- **Expected:**
  - Dragging `#plug` should follow the cursor smoothly until the plug tip nears a circular `.jack` hole, rather than snapping while over the nameplate/lamp area.
  - Dragging an already-plugged cord out of a socket should unplug it (or dropping it in empty space should disconnect/return the plug to the cradle and reset the receiver).
- **Actual:**
  - `socketAt()` hit-tests the entire `119×130px` `.socket` button box, so the plug abruptly snaps (`rotate(-52deg)`) into the jack as soon as the pointer grazes the nameplate/lamp edge while the mouse button is still held down (observed on both desktop mouse drag and `390×844` touch drag).
  - Pulling `#plug` out of an active socket never clears `active` (`aria-pressed="true"`, warm `ready` lighting, and the developed print remain active during drag), and releasing in empty space snaps `#plug` straight back into the previous socket—making it impossible to unplug back to the cradle.
  - Dragging across the workbench onto the Print Receiver places `#plug` on top of the photograph while the cord control point whips outside the left edge (`x = 47.8px`) into a stiff boomerang curve.
- **Screenshots:**
  - `live-shots/06-desktop-dragging-plug.png`
  - `live-shots/08-desktop-after-miss-drag.png`
  - `live-shots/15-mobile-390x844-touch-drag-mid.png`
  - `live-shots/25-desktop-drag-over-receiver.png`

---

### 2. Keyboard activation of a socket hijacks focus backwards in DOM order, creating a Tab loop
- **Severity:** High
- **Steps to reproduce:**
  1. Open `https://the-last-exposure.pages.dev/ghost`.
  2. Press `Tab` until `Prints` socket is focused (`Home ↗` → `Sound off` → `Front desk` → `Prints`).
  3. Press `Enter` to plug into `Prints` and wait `1.71s` for reception to finish.
  4. Press `Tab` to try to move to the next socket (`Logbook`) or the bottom directory.
- **Expected:** Either `#destination` sits after the switchboard in DOM/reading order, or focus stays on the activated socket (with the live region announcing the link) so pressing `Tab` continues forward through `Logbook`, `Credits`, `Unmarked socket`, and the directory.
- **Actual:** Because `<section class="receiver">` (`#destination`) precedes `<section class="board">` in the DOM, `destination.focus()` at the end of `complete()` throws focus backwards to `#destination` on the left panel. Pressing `Tab` afterwards moves back through `Front desk` → `Prints` again instead of advancing to `Logbook`, trapping keyboard users who browse multiple sockets in a backwards cycle. (With `prefers-reduced-motion: reduce`, `complete()` runs synchronously, jumping focus backwards immediately on `Enter`.)
- **Screenshots:**
  - `live-shots/18-keyboard-focus-prints-socket.png`

---

### 3. Mobile (`390×844` and `360×740`): Top-left brass screw overlaps `"The switchboard"` heading
- **Severity:** Medium
- **Steps to reproduce:**
  1. Open `https://the-last-exposure.pages.dev/ghost` at `390×844` or `360×740` (touch emulation or narrow viewport `<= 675px`).
  2. Inspect the top-left corner of `.board`.
- **Expected:** Decorative corner screws (`.fasteners`) should sit cleanly in the frame bezel with clear padding around `"The switchboard"` heading.
- **Actual:** At `@media (max-width: 675px)`, `.board` padding drops to `.44rem .43rem .33rem` and `.board-heading` uses `padding: .12rem .4rem .42rem`, placing the `"T"` of `"The switchboard"` directly underneath the top-left screw (`inset: .4rem`), visibly overlapping the letter on every mobile screen and `10-resize-mid-anim-to-390.png`.
- **Screenshots:**
  - `live-shots/13-mobile-390x844-initial.png`
  - `live-shots/13-mobile-360x740-initial.png`
  - `live-shots/10-resize-mid-anim-to-390.png`
  - `live-shots/28-mobile-360x740-secret.png`

---

### 4. Mobile (`390×844` and `360×740`): Switchboard cord droops below `.board-foot` and overflows the board frame
- **Severity:** Medium
- **Steps to reproduce:**
  1. Open `https://the-last-exposure.pages.dev/ghost` at `390×844` or `360×740`.
  2. Tap `Prints`, `Front desk`, or the unmarked `secret` socket (bottom-right).
- **Expected:** The cord sag should scale proportionally to the compact mobile `.board-foot` (`min-height: 3rem`) and stay inside the switchboard panel.
- **Actual:** `drawCord()` enforces a hard minimum `sag = Math.max(38, ...)`. On mobile, the cord belly hangs below the dark `.board-foot` recess across the bottom wood bezel on `Prints` (`14-mobile-*-prints-done.png`), and when plugged into the `secret` socket on `360×740`, the cord plunges completely outside the `.board` border into the outer workbench margin.
- **Screenshots:**
  - `live-shots/14-mobile-390x844-prints-done.png`
  - `live-shots/14-mobile-360x740-prints-done.png`
  - `live-shots/28-mobile-360x740-secret.png`

---

### 5. Tablet (`680×800`, `768×1024`) & Mobile (`360×740`): Brass plaque rivets overlap text and `"Front desk"` wraps asymmetrically
- **Severity:** Medium
- **Steps to reproduce:**
  1. Open `https://the-last-exposure.pages.dev/ghost` at `680×800`, `768×1024`, or `360×740`.
  2. Inspect the 4 `.engraving` plaques in `.sockets`.
- **Expected:** Plaque text should stay on one clean line (or share uniform plaque heights) with clear margin from the left/right plaque rivets.
- **Actual:**
  - In the `676px–930px` 2-column tablet range (`680×800`), each socket plaque is squeezed to `59.8px–62.4px` wide; the `.engraving::before` / `.engraving::after` dot rivets collide with the outer letters of `"Prints"`, `"Logbook"`, and `"Credits"`.
  - `"Front desk"` wraps onto 2 lines (`Front` / `desk`) across `768×1024`, `680×800`, `390×844`, and `360×740`, making its plaque taller (`33.2px` vs `29.6px` at tablet) and misaligned with the adjacent 3 plaques.
- **Screenshots:**
  - `live-shots/24-tablet-680x800-prints.png`
  - `live-shots/24-tablet-768x1024-prints.png`
  - `live-shots/13-mobile-360x740-initial.png`

---

### 6. Unmarked `secret` socket leaves users at a dead end with stale hidden `#destination` state
- **Severity:** Medium
- **Steps to reproduce:**
  1. Open `https://the-last-exposure.pages.dev/ghost`.
  2. Plug into `Prints` (note `"Go to Developed prints"` appears).
  3. Re-plug into the unmarked bottom-right `.socket.secret` (or activate it via keyboard `Enter`).
- **Expected:** Either the secret socket should offer a clear next action / secret destination (note `/secret` and `/secret/` currently return `404`), or explicitly clear stale `#destination` attributes and offer a reset/unplug cue so the user isn't left wondering if it broke.
- **Actual:** The print develops (`"I took one last photograph of the room. I was on the other side of the door."`) and the room shifts to `"ready"` amber lighting, but `#destination` is simply hidden while retaining the previous socket's `href` (or default `/`) in the DOM, leaving no destination link and no affordance to go anywhere from the developed print.
- **Screenshots:**
  - `live-shots/05-desktop-socket-secret.png`
  - `live-shots/19-keyboard-focus-secret-socket.png`
  - `live-shots/28-mobile-360x740-secret.png`

---

### 7. Fixed `figcaption` block-size crowds `"Go to …"` link flush against the bottom paper edge on tablet/mobile
- **Severity:** Medium
- **Steps to reproduce:**
  1. Open `https://the-last-exposure.pages.dev/ghost` at `680×800` or `360×740`.
  2. Click/tap `Prints` (whose caption wraps onto 2 lines: `"The far end of the pier came through on the second exposure."`).
- **Expected:** The white paper margin below `"Go to Developed prints"` should keep comfortable breathing room even when captions wrap.
- **Actual:** `.receiver figcaption` uses a fixed `block-size: 4.05rem` (`4rem` on mobile), so when the note wraps to 2 lines, the underlined `"Go to Developed prints"` link touches the very bottom border of the caption box with almost zero bottom clearance (and would clip/overflow under larger user font-size preferences).
- **Screenshots:**
  - `live-shots/24-tablet-680x800-prints.png`
  - `live-shots/14-mobile-360x740-prints-done.png`

---

### 8. `Front desk` socket cord pinches into an awkward S-kink against the grommet
- **Severity:** Medium
- **Steps to reproduce:**
  1. Open `https://the-last-exposure.pages.dev/ghost` at `1440×900`.
  2. Click the `Front desk` socket (first column).
- **Expected:** The cord should arc naturally from the `.grommet` up into the `Front desk` jack.
- **Actual:** Because `Front desk`'s jack sits almost directly above `.grommet` and the plug locks at a fixed `-52deg` up-right angle, the cord exits downward-left from the plug tail and pinches almost vertically into `.grommet`, nearly touching the grommet bezel.
- **Screenshots:**
  - `live-shots/05-desktop-socket-home.png`

---

### 9. Very long / single-segment URL paths break immediately after leading `/` and push directory links below the `900px` desktop fold
- **Severity:** Low
- **Steps to reproduce:**
  1. Visit `https://the-last-exposure.pages.dev/` + 180 `a` characters (`/...`) or a deep multi-segment URL (`/this/is/an/...`) at `1440×900` and `360×740`.
- **Expected:** The path should truncate or wrap smoothly inside the masthead without an orphaned `"No page at /"` first line or vertical overflow past `900px`.
- **Actual:** `exchange.js:12` inserts `<wbr>` immediately after the leading `/`, causing `"No page at /"` to sit alone on line 1 while the remaining `a…` wraps onto lines 2 and 3. Title height balloons to `192.4px`, inflating page `scrollHeight` to `991px` on `1440×900` (`927px` on `long_path`) and pushing `"Pages you can reach"` below the fold.
- **Screenshots:**
  - `live-shots/02-desktop-very_long_segment.png`
  - `live-shots/02-desktop-long_path.png`
  - `live-shots/29-mobile-360x740-long-segment.png`

---

### 10. Unexpected Layout Shift (`CLS = 0.086`) on load/state transition
- **Severity:** Low
- **Steps to reproduce:**
  1. Attach a `PerformanceObserver` for `layout-shift` on `https://the-last-exposure.pages.dev/ghost`.
  2. Load the page and click `Prints`.
- **Expected:** `CLS = 0` (`hadRecentInput: false` shifts should not occur on static elements).
- **Actual:** Browser records `CLS = 0.0863` attributed to `NAV#.directory` and `DIV#.mast-controls` shifting on arrival/font-swap.
- **Screenshots:**
  - `live-shots/01-desktop-ghost-initial.png`
  - `live-shots/04-desktop-prints-done.png`

---

### 11. Mid-animation resize leaves cord signal flash mismatched against squished receiver aspect ratio
- **Severity:** Low
- **Steps to reproduce:**
  1. Open `https://the-last-exposure.pages.dev/ghost` at `1440×900`.
  2. Click `Prints` and immediately resize the viewport to `390×844` mid-reception (`~300ms`).
- **Expected:** Responsive resize during feed should seamlessly re-layout without leaving a bright `.cord-signal` flash hovering out of sync with the interrupted/red lamp state or cutting off the mid-feed print awkwardly.
- **Actual:** Crossing the `675px` breakpoint mid-feed switches `.exposure` aspect ratio (`1.6` → `16/9`) while `#cord-signal` / `.cord-halo` renders a bright amber glow along the newly shrunk cord underneath the still-red receiver lamp.
- **Screenshots:**
  - `live-shots/10-resize-mid-anim-to-390.png`
  - `live-shots/11-resize-back-to-1440.png`

---

### 12. Eagerly fetches ~1.26 MB (all 5 high-res photos) on every 404 load, and swaps fallback prints abruptly on slow connections
- **Severity:** Low
- **Steps to reproduce:**
  1. Load `https://the-last-exposure.pages.dev/ghost` while monitoring network transfer size.
  2. Or throttle/delay `/prints/photos/<route>.jpg` past `1.71s` and click a socket before prefetch finishes.
- **Expected:** A 404 error page should load lightweight assets first and fetch non-suggested socket photos on demand (or crossfade cleanly if still downloading).
- **Actual:** On initial 404 load, `exchange.js` downloads **1,259,665 bytes** across 23 requests—including all 5 full JPEGs (`home.jpg` 235 KB, `logbook.jpg` 244 KB, `credits.jpg` 226 KB, `prints.jpg` 155 KB, `secret.jpg` 33 KB) plus two large WebP wood tiles (`131 KB` + `127 KB`). If a socket is clicked before its JPEG arrives, the receiver finishes printing the procedural vector fallback and then abruptly snaps to the real photo when it finishes decoding (`exchange.js:212`).
- **Screenshots:**
  - `live-shots/01-desktop-ghost-initial.png`
  - `live-shots/04-desktop-prints-done.png`

---

## "Feels Basic / Cheap" Problems (Ranked by Impact)

### 1. The 4 destination pages look completely plain and unfinished compared to the 404 page (Critical Impact)
- **What we observed:**
  - **`/` (Front desk)** (`live-shots/22-real-home-desktop.png`, `23-real-home-mobile390.png`): Just a display title, 2-line intro, one flat unstyled solid `#352720` box (`.static-slip`) holding `"The Last Exposure / A photograph is waiting on an interrupted line. / Open the interrupted line ↗"` (linking to `/ghost/deep`), and 3 bare underlined links. ~70% of the `1440×900` viewport is empty `#12090c` void.
  - **`/prints/` (Developed prints)** (`live-shots/22-real-prints-desktop.png`, `23-real-prints-mobile390.png`): Despite the plural title `"Developed prints"` and `"The last print on the drying rack"`, there is only **one** single photograph (`A receipt from the far end of the pier.`) on a flat solid dark screen—no drying rack hardware, no archive grid/strip, no darkroom lighting, and no metadata or inspection interaction.
  - **`/logbook/` (The logbook)** (`live-shots/22-real-logbook-desktop.png`): Another identical flat `#352720` box containing 3 sentences (`"Closing shift"`). No ledger lines, timestamps, log entries, page texture, or exchange atmosphere.
  - **`/credits/` (Credits)** (`live-shots/22-real-credits-desktop.png`): The exact same flat `#352720` box with 2 short paragraphs.
- **Why it feels cheap:** Visitors who interact with a richly textured, tactile 404 switchboard and click `"Go to Developed prints"` or `"Go to The logbook"` land on sparse, unstyled dark placeholders with zero wood/brass craft, zero sound toggle, and inconsistent chrome.

### 2. Primary post-print CTA is a plain underlined text link (`Go to …`)
- **What we observed:** After plugging in a jack, watching the roller turn, and waiting `1.71s` for the photograph to feed out (`live-shots/04-desktop-prints-done.png`), the payoff is a small plain text hyperlink (`Go to Developed prints`) sitting at the bottom of the paper—visually indistinguishable from an unstyled HTML anchor, and visually competing with the identical plain links directly underneath in `"Pages you can reach"`.

### 3. Plug & cord physics look rigid and CSS-boxy rather than tactile hardware
- **What we observed:**
  - `#plug` (`live-shots/06-desktop-dragging-plug.png`, `25-desktop-drag-over-receiver.png`) stays locked at a static `-19°` during free drag and `-52°` when plugged, without velocity/angle follow-through or a realistic recessed plug-in depth (the tip visibly rests on the socket rim rather than seating inside the jack hole).
  - The resting `.cradle` (`live-shots/04-desktop-prints-done.png`) is a bare dark rectangle outline (`border: 0 .21rem .25rem`) that looks noticeably flatter than the brass jacks and wood grain around it.

### 4. Identical "torn parchment sticker" artifact pasted over every 404 photograph
- **What we observed:** Every 404 canvas render (`live-shots/01`, `04`, `05`, `07`) draws a `117×74px` beige torn-paper rectangle (`missingEmulsion`) on top of the image. Because it is a uniform tan rectangle with a soft drop shadow—often landing dead-center over the subject (such as the pier lights in `04-desktop-prints-done.png`)—it looks like a generic placeholder patch rather than authentic emulsion damage.

### 5. Large unused dark-wood margins on the desktop workbench (`1440×900`)
- **What we observed:** In `live-shots/01-desktop-ghost-initial.png`, the outer `.workbench` box has generous empty brown space above, below, and to the right of `.board`, making the receiver and switchboard feel like two separate cards floating on a plain wood slab instead of a cohesive, integrated operator console.

### 6. `"suggested"` / `"closest match"` and Sound persistence feel under-explained
- **What we observed:**
  - Only the suggested column populates row 3 of `.sockets`, leaving an awkward blank vertical strip above the other 3 jacks (`live-shots/01-desktop-ghost-initial.png`, `02-desktop-typo_logbok.png`).
  - After enabling sound and reloading (`live-shots/26-desktop-sound-resume-after-reload.png`), the top-right button changes to `"Resume sound"` with `aria-pressed="false"` and muted icon—offering no indicator that audio will auto-resume on the next socket click, and zero visual audio cue (like a faint meter or indicator) while the `1.71s` print motor runs.

### 7. Navigation duplication and lost state on browser Back
- **What we observed:**
  - `"Home ↗"` in the header, `"Front desk"` on the switchboard, and `"Front desk"` in `"Pages you can reach"` repeat the exact same routes three ways (`01-desktop-ghost-initial.png`).
  - Navigating via `"Go to Developed prints"` and pressing Browser Back (`12-desktop-after-back-button.png`) drops the user back to the interrupted initial state with the plug reset to the cradle rather than remembering the last plugged socket.
