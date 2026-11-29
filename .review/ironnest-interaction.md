# Iron Nest → Forgotten Exchange: interaction design

Research brief for making The Last Exposure’s 404 (`hack404/PLAN.md`, live v1 at https://the-last-exposure.pages.dev) feel like *IRON NEST: Heavy Turret Simulator* — a dense, tactile, diegetic cockpit — without stranding visitors. Scope target: ~6 hours, plain HTML/CSS/JS + GSAP.

---

## 1. What makes Iron Nest’s controls satisfying

### Core thesis (verified across sources)

Satisfaction comes from **operating a machine with your hands**, not choosing menu options. Almost every consequential action is a physical control in the cab: grab with LMB and drag levers / turn valves / crank wheels; `E` only starts an interaction or flips a switch you are looking at ([Iron Nest DB — Controls](https://ironnestdb.com/controls); [Pro Game Guides beginner guide](https://progameguides.com/iron-nest/complete-iron-nest-beginners-guide-learn-how-to-play/)). Steam copy: “Every lever, every dial, and every shot is under your control… Drag the heavy lever and feel the entire structure shudder beneath your feet” ([Steam store page](https://store.steampowered.com/app/2950790/IRON_NEST_Heavy_Turret_Simulator/)).

### Control types (observed / documented)

| Type | How it appears in Iron Nest | Why it feels good |
|---|---|---|
| Heavy levers | Traverse / elevation “fast” levers; shell selector; powder charge levers; arming levers; calculate lever | Weight + throw length; machine reacts while the lever is held ([TheGamer firing guide](https://www.thegamer.com/iron-nest-heavy-turret-simulator-turret-firing-guide/); Steam) |
| Fine wheels / handwheels | Precision traverse & elevation after the coarse lever | Dual-speed ritual: get close, then dial digit-for-digit ([Steam Community operator guide](https://steamcommunity.com/sharedfiles/filedetails/?id=3673768517); fan wiki loading guide) |
| Valves | Pressure / hydraulics near rotation & elevation | Continuous turn; gauges above them are live pressure, not decoration (dev Nick Nieuwoudt on Steam discussion; [Iron Nest Wiki loading/aiming](https://ironnestwiki.vercel.app/guides/loading-aiming-guide)) |
| Pull-cords / central handle | Fire cord; also “yank pull-cord” language for rotation in guides | One committed yank ends the ritual ([TheGamer](https://www.thegamer.com/iron-nest-heavy-turret-simulator-turret-firing-guide/); Pro Game Guides) |
| Rammer handles | Shell rammer, powder rammer (pull sideways) | Left-to-right loading bay reads as a checklist without UI chrome ([Pro Game Guides](https://progameguides.com/iron-nest/complete-iron-nest-beginners-guide-learn-how-to-play/); wiki) |
| Switches / knobs | Firing console: arm, readiness indicators, “flip all five switches” before the cord (wiki) | Discrete confirmations before irreversible fire |
| Gauges / needles | System pressure above nearly every lever/wheel; inclinometer / rotation counters | Instant cause→effect; green band teaches “safe” without a tutorial tooltip ([Steam discussion + wiki](https://ironnestwiki.vercel.app/guides/loading-aiming-guide)) |
| Teleprinters / typewriters | High Command + Field Reports machines spit orders onto paper | Diegetic briefing; text is part of the machine ([Pro Game Guides](https://progameguides.com/iron-nest/complete-iron-nest-beginners-guide-learn-how-to-play/); Steam “teleprinters”) |
| Warning / readiness lamps | Green readiness before fire (wiki); Steam: “Beware: the machine may fail” | State readable at a glance across the console |

**Not strongly verified in primary sources (do not treat as Iron Nest canon):** hinged **safety guards** over toggles, classic **breaker** panels, or industrial **push buttons with mushroom caps**. Those are reasonable *exchange-room* borrowings for our 404, but trailers/guides emphasize levers, wheels, valves, gauges, teleprinters, and cords more than guarded breakers. Cranks appear as “crank the handle” on the ballistic calculator in gameplay videos ([YouTube first-look transcripts](https://www.youtube.com/watch?v=91cPWfg6fT0)).

### Procedures / checklists

The game is a **fixed ritual**, not freeform sandbox:

1. Read teletype orders → 2. Measure on map → 3. Ballistic calculator (input + compute lever) → 4. Load left-to-right (select → ram shell → dispense charges → ram charges) → 5. Traverse + elevate (coarse then fine) → 6. Confirm console → arm → fire cord → wait for delayed impact report ([TheGamer 11-step table](https://www.thegamer.com/iron-nest-heavy-turret-simulator-turret-firing-guide/); Pro Game Guides).

Elevation locks until breech sealed; shell/charges cannot be unloaded once rammed — **irreversibility** raises stakes ([wiki](https://ironnestwiki.vercel.app/guides/loading-aiming-guide); Steam Community guide).

### Feedback

- **Motion:** turret/gun movement you wait for; structure shudder on heavy traverse (Steam); recoil on fire (wiki).
- **Sound:** “observe, hear, and feel the machine… crank and whine and click” (Steam review quoted by Playcritik); coffee-machine and loading bay SFX in Let’s Plays.
- **Gauges:** needles/pressure track the system you just touched; out-of-band pressure slows or stops interactions (dev reply).
- **Lights / indicators:** readiness greens; map skull tokens for hit/friendly fire (delayed, indirect confirmation — tension lives in the wait) ([Playcritik review](https://playcritik.com/en/review/iron-nest-heavy-turret-simulator)).
- **Pacing:** large moves take real time; skilled players multitask (Steam: use rotation time for other tasks / coffee). Calibration / early ops have no timer so you can learn by wandering ([YouTube calibration mission](https://www.youtube.com/watch?v=mJywMIrZ6ig)).

### Failure states

- Wrong math / charge / bearing → miss; you own it (Steam, Playcritik).
- Overpressure / slammed levers → blowouts, jams, repair minigames (wiki; treat wiki as secondary).
- Irreversible bad load forces fire-and-reload or re-solve around the mistake (wiki).
- Soft pressure decay if valves neglected (dev: real but “not very penalizing”).

### How it teaches without a floating tutorial UI

1. **Spatial checklist:** loading bay left→right; gauges sit *above* their controls.
2. **Diegetic text:** High Command teleprinter + clipboard copy-paste of numbers; fire mission card.
3. **Campaign spine:** early “calibration” / operations walkthrough as missions, not overlay wizards (Iron Nest DB “Operations walkthrough”; Let’s Plays).
4. **Minimal HUD verbs:** look + `E` / grab-drag; the machine labels itself.
5. **Locks:** can’t elevate until loaded — the world refuses the wrong order instead of a modal.

### Could not verify / weak evidence

- Exact trailer shot lists of every control silhouette (watched via transcripts + secondary guides, not frame-by-frame asset dump).
- Official confirmation that “five switches” on the fire console is still current post-launch (wiki + community; Steam page does not enumerate them).
- Whether safety-guarded toggles exist in-cab (proposed for *our* exchange as metaphor, not claimed as Iron Nest).
- Precise audio design document / sound hierarchy (player descriptions only).
- Devlogs beyond Steam discussion replies and store copy (no deep engineering post read for this brief).

---

## 2. Translate to The Forgotten Exchange

### Design goal

Keep one environment (the exchange) and one reward (the photograph), but wrap the existing plug→socket act in a **short power-up ritual** of 4–6 physical steps so the bench feels like a heavy machine the visitor *operates*, not a menu they click.

Live v1 already has: Home link, sound-off-until-toggled, socket buttons + optional drag plug, typed ticket, lamp, reduced-motion snap, keyboard sockets. This design **adds a procedure around that**, never replaces escape routes.

### Non-negotiable hackathon rails

| Rule | How the Iron Nest layer obeys it |
|---|---|
| Nobody stranded | `Home ↗` stays in mast; always-visible **Connect me** control skips remaining procedure and runs the current “suggested socket → print” path |
| Keyboard + screen reader | Every control is a real `<button>` / slider / radiogroup with name, state, and `aria-live` status; drag/rotate are progressive enhancement |
| Reduced motion | Skip GSAP throws; snap controls to end states; print appears immediately (current behavior) |
| Sound off until toggled | Keep existing `#sound-toggle`; procedure SFX only if opted in |
| Phone thumbs | Controls ≥44×44px, single-finger press or short vertical/horizontal drag; no precision dual-speed aiming |
| Escape always | Procedure never blocks links in “Pages you can reach” or Home |

### Recommended procedure (5 must-have steps + 1 optional)

Spatial order left→right on a new **power bay** strip above/beside the socket board (reads like Iron Nest’s loading bay):

```
[ MAIN POWER ] → [ RING ] → [ LINE SELECTOR ] → [ PLUG + SOCKETS ] → [ PRINT ]
     gauges / lamps / teletype strip spanning the bay
```

**Connect me** sits as a brass shortcut plate under the bay (always enabled): “Skip procedure — connect closest match.”

---

### Control catalog

#### A. MAIN POWER (guarded toggle) — step 1

| | Spec |
|---|---|
| **Look** | Brass toggle under a hinged clear/smoked guard; engraved `MAIN`; safelight gem above; small breaker-style plate |
| **States** | `guard-down` → `guard-up` → `power-on` (and reverse only via Connect me / reset) |
| **Input** | Click/tap guard to lift; click/tap toggle to ON. Keyboard: focus guard → Enter/Space lifts; focus toggle → Enter/Space flips. Pointer: optional short upward drag on guard |
| **Feedback** | Guard hinge rotate (GSAP 200–300ms). Toggle snaps with click. Filament lamps warm (CSS opacity + slight amber). Both gauge needles twitch from rest into low band. Teletype: `MAIN POWER — ON` |
| **Text alt** | Button names: “Lift main power guard”, then “Main power, off” / “Main power, on”. Live: “Main power on. Lamps warming.” |
| **Scope** | **Must-have** (treat as two micro-steps that count as one procedure step) |

#### B. RING crank — step 2

| | Spec |
|---|---|
| **Look** | Side crank / magneto handle on a circular dial labeled `RING`; pulse lamp |
| **States** | `idle` → `ringing` (2–3 turns) → `line-awake` (lamp steady amber) |
| **Input** | Pointer: drag circularly or flick clockwise (accumulate ≥270°). Touch: same, or long-press “Hold to ring”. Keyboard: Enter starts auto-crank animation (or ArrowRight ×3). Disabled until power on |
| **Feedback** | Crank rotates; soft tick per 90°; needle on **LINE** gauge climbs; teletype characters stutter `RINGING LOST LINE…` then `CARRIER DETECTED`. Optional subtle bench shake (2–3px, respect reduced motion) |
| **Text alt** | “Ring crank. Turn to wake the lost line.” Live: “Line ringing.” / “Carrier detected.” |
| **Scope** | **Must-have** |

#### C. LINE SELECTOR knob — step 3

| | Spec |
|---|---|
| **Look** | Rotary knob with engraved detents matching sockets: Front desk / Prints / Logbook / Credits / (blank for secret later). Pointer marks nearest suggested route by default after ring |
| **States** | One of N detents; `unset` until first change after ring |
| **Input** | Drag rotate or click left/right chevrons; keyboard ArrowLeft/Right or Home/End. On phone: large tap targets for prev/next, not tiny knob precision |
| **Feedback** | Detent click; corresponding socket lamp brightens; others dim. Teletype: `SELECTOR — PRINTS` (etc.). Does **not** yet print — only pre-aims the cord’s “intent” |
| **Text alt** | Radiogroup “Line selector” with option names matching socket engravings |
| **Scope** | **Must-have** (maps Iron Nest’s shell/selector + bearing choice into one thumb-friendly control) |

#### D. PLUG + SOCKET (existing, gated) — step 4

| | Spec |
|---|---|
| **Look** | Keep current plug, cord, socket board |
| **States** | Locked visually (`aria-disabled`) until steps 1–3 done *unless* Connect me / keyboard user activates a socket (sockets remain operable for a11y — see Teaching) |
| **Input** | Unchanged: drag plug or activate socket button |
| **Feedback** | Existing cord light-run; plus needle spike on **SIGNAL** gauge; teletype `PATCH — CONNECTED` |
| **Text alt** | Existing socket names; announce “Line connected to Prints” |
| **Scope** | **Must-have** (already built; add gate + gauge hook) |

#### E. PRINT lever — step 5

| | Spec |
|---|---|
| **Look** | Vertical pull lever beside printer, engraved `PRINT` / `RECEIVE`; not a text link |
| **States** | `locked` until patched → `armed` → `pulled` (fires existing receive/print sequence) |
| **Input** | Drag down or click; keyboard Enter. Auto-arm after successful patch so one gesture finishes |
| **Feedback** | Lever travel + latch; rollers engage; photo develops (current); lamp red→amber; teletype `EXPOSURE — DEVELOPING` → `PRINT COMPLETE`. This is our “fire cord” |
| **Text alt** | “Print lever. Pull to receive the photograph.” |
| **Scope** | **Must-have** |

#### F. Optional sixth: ARM / BREAKER — nice-to-have

Small guarded switch `EXPOSURE ARM` between patch and print (mirrors Iron Nest arm-before-cord). Skip if time slips — auto-arm after patch is enough.

---

### Gauge / needle panel (must-have, simplified)

Three analog gauges in one brass bezel row (SVG needles + CSS):

| Gauge | Idle | After power | After ring | After patch | After print |
|---|---|---|---|---|---|
| **BUS** (main) | 0 | ~30% twitch | 40% | 55% | 70% settle |
| **LINE** | flat | flat | climbs + ticks | holds | soft decay |
| **SIGNAL** | flat | noise floor | low buzz | spike then hold | peak then amber rest |

Needles: GSAP `rotation` on `<g>`; reduced motion → set final rotation with no tween. Each gauge has a visually hidden text value updated for AT (`BUS 30 percent`).

### Teletype status strip (must-have)

A single-line IBM Plex Mono strip under the gauges (diegetic cousin of Iron Nest High Command paper + our existing typed ticket):

- Prefix: `EXCH>` 
- Append-only short clauses (max ~2 lines visually; older lines scroll up or fade)
- Examples: `EXCH> WAITING FOR POWER` → `MAIN POWER — ON` → `RINGING LOST LINE…` → `CARRIER DETECTED` → `SELECTOR — LOGBOOK` → `PATCH — CONNECTED` → `PRINT COMPLETE`
- Mirror into `#line-status` / `aria-live="polite"` so screen readers get the same words
- Opening ticket (“No page at /path”) can remain; teletype is the *procedure* voice

### Teaching without a tutorial overlay

Borrow Iron Nest’s methods, not a modal:

1. **Left→right bay** + numbers stamped `1`…`5` on plates (engraved, not badges floating on media).
2. **Next control breathes:** only the current step’s control gets a 2% scale / safelight edge; others sit cold (skip animation if reduced motion — use static “NEXT” engraving instead).
3. **Locks with reason in teletype:** e.g. ring while powered off → `DENIED — MAIN POWER OFF` (harmless; no stranding).
4. **Connect me** + always-on Home = Iron Nest’s “you can walk away / multitask” safety valve for the web.
5. **Keyboard path:** Tab order = Home, Sound, Connect me, then steps 1→5, then sockets. Activating a socket early may auto-complete prior steps silently (announce “Procedure completed for keyboard”) so SR users are never forced through drag gestures.

### Failure / playful friction (keep soft)

Iron Nest’s harsh irreversibility is wrong for a 404. Use **soft diegetic denial** only:

- Wrong order → teletype denial + light thunk; no lost progress.
- Optional nice-to-have: if sound on, a dull “dead line” tone when ringing before power.
- Never block Home, real page list, or Connect me.

### Phone layout

Stack: mast → teletype+gauges → power bay (large controls) → printer → sockets. Knob becomes prev/next. Crank is hold-to-ring button with visible progress arc. Lever is a tall swipe-down hit area.

---

## 3. Scope for ~6 hours (HTML/CSS/JS + GSAP)

### Must-have (ship in ~6h)

1. Power bay layout + MAIN POWER guard/toggle  
2. RING control (crank *or* hold-to-ring with rotating handle art)  
3. LINE SELECTOR (detents ↔ sockets)  
4. Gate/enhance existing plug + PRINT lever that triggers current receive flow  
5. Three-needle gauge panel + teletype strip wired to `aria-live`  
6. Connect me shortcut + Home untouched  
7. Keyboard path + reduced-motion snaps + sound still opt-in  
8. GSAP only for lever/guard/needle throws (fallback: CSS transitions / instant)

### Nice-to-have (cut first)

- Exposure ARM switch; dual-speed anything; pressure “leak” over time  
- Bench shake, dust motes sync, filament bloom textures  
- Secret-socket detent on selector; multi-line teletype scrollback  
- Full circular crank physics; breaker trip minigame; stereo spatial SFX  
- Parallax rivets / extra valves that are non-functional set dressing beyond 1–2

### Explicit non-goals

- First-person walking, map measuring, math puzzles, timers that punish  
- Replacing the photograph reward or removing socket list  
- Requiring sound or mouse  
- New routes or backend  

### Build notes vs current PLAN.md

PLAN.md originally forbade libraries; this Iron Nest pass **explicitly allows GSAP** for throws. Keep Cloudflare Pages static; load GSAP from a vendored file or approved CDN only if disclosure allows — prefer vendored `gsap.min.js` under `public/` for offline/hackathon clarity.

Approximate split: 1.5h layout/SVG controls → 2h state machine + a11y → 1.5h GSAP/feedback → 1h phone + reduced motion + Connect me QA.

---

## 4. Top 5 interactions recommended (priority order)

1. **MAIN POWER guard + toggle** — teaches “hands on machine”; lamps + needle twitch = instant Iron Nest dopamine  
2. **PRINT lever after patch** — the fire-cord moment; commits the existing photo reward  
3. **Teletype strip + gauge needles** — diegetic feedback loop; carries meaning when sound is off  
4. **RING crank / hold-to-ring** — procedural drama before the plug; makes the lost line feel physical  
5. **LINE SELECTOR knob** — coarse “aim” before plug; ties ritual to existing sockets without a second board  

*(Connect me is mandatory accessibility chrome, not a “delight” interaction — always ship it, don’t count it as the fantasy.)*

---

## 5. Sources

| Source | URL | Used for |
|---|---|---|
| Steam store | https://store.steampowered.com/app/2950790/IRON_NEST_Heavy_Turret_Simulator/ | Fantasy, levers/dials, shudder, teleprinters, failure line |
| Iron Nest DB Controls | https://ironnestdb.com/controls | Grab-drag model, E/LMB, clamp-to-valve |
| Pro Game Guides beginner | https://progameguides.com/iron-nest/complete-iron-nest-beginners-guide-learn-how-to-play/ | Full loop, loading L→R, coarse/fine, teletype |
| TheGamer firing guide | https://www.thegamer.com/iron-nest-heavy-turret-simulator-turret-firing-guide/ | 11-step operate/fire checklist |
| Steam Community operator guide | https://steamcommunity.com/sharedfiles/filedetails/?id=3673768517 | Lever vs wheel, elevation lock until breech sealed |
| Playcritik review | https://playcritik.com/en/review/iron-nest-heavy-turret-simulator | Tactility, delayed confirmation, cab aesthetic; Steam review quote on sound |
| Pro Game Guides first impressions | https://progameguides.com/preview/iron-nest-first-impressions/ | Weight, clicks, non-gamey affordances |
| Steam discussion (dev reply) | https://steamcommunity.com/app/2950790/discussions/0/567037949153324805/ | Live pressure gauges; soft failure |
| Iron Nest Wiki loading/aiming | https://ironnestwiki.vercel.app/guides/loading-aiming-guide | Irreversible load, arm+switches+cord, malfunctions (secondary) |
| Gameplay videos | https://www.youtube.com/watch?v=mJywMIrZ6ig · https://www.youtube.com/watch?v=91cPWfg6fT0 · https://www.youtube.com/watch?v=2wgzN02e0w | Calibration teaching, crank calculator, pressure-by-ear/eye (via transcripts) |
| Project | `hack404/PLAN.md`, live v1, `public/404.html` + `exchange.js` | Current plug flow, a11y rails, sound toggle |

---

## 6. Blockers / risks for implementers

- **Scope creep:** recreating Iron Nest’s full gunnery loop will blow the hackathon; stick to the five must-haves.  
- **A11y vs gate:** do not hard-disable socket buttons for keyboard users; auto-complete prior steps or keep Connect me one Tab away.  
- **PLAN.md vs GSAP:** resolve vendoring/disclosure before merge.  
- **Thumb crank:** circular drag fails on small phones — ship hold-to-ring fallback on day one.  
- **Unverified Iron Nest chrome:** guarded toggles are *our* exchange fiction; don’t claim 1:1 parity in credits copy.
