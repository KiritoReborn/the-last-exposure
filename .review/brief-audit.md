# haX.baby 404 brief audit — The Last Exposure

**Audit date:** 30 November 2026 (IST)  
**Live site:** [the-last-exposure.pages.dev](https://the-last-exposure.pages.dev/)  
**Evidence:** Full local `BRIEF.md`, live Chromium and `curl` checks, repository/submission documents. The official event page could not be reached during this audit.

## 1. Compliance table

No live-site hard-gate failure was found. These are the five highest-priority risks or verification gaps; each has a concrete next step.

| Priority | Status | Risk and evidence | Exact fix |
|---|---|---|---|
| 1 | RISK | **Initial payload is substantial:** cache-disabled Chromium measured `/ghost` at 29 requests and 689,728 bytes transferred (about 674 KiB); `/prints/` was 15 requests / 1,134,290 bytes. The largest 404 assets were `home.jpg` (235 KB), `wood-table-worn.webp` (131 KB), `dark-wood.webp` (128 KB), and Caveat font (75 KB). | Convert/downscale the hero photograph and wood textures, subset Caveat to the glyphs used, and target under 400 KiB for the first 404 view. Re-measure on a throttled mobile profile. |
| 2 | RISK | **No formal Lighthouse or contrast report:** Lighthouse is not installed here. Keyboard, reduced-motion and 360 px checks passed, but contrast against the textured/photographic areas has not been measured. | Run Lighthouse and a contrast checker before freeze; verify at least 4.5:1 for normal text and 3:1 for large text and controls, adjusting the relevant foreground/background tokens if needed. |
| 3 | RISK | **Team eligibility is not evidenced in the repository:** the brief requires 1–3 builders, each registered and assigned to one team. | Confirm the haX.baby workspace roster contains 1–3 registered members and the correct team before submitting. |
| 4 | RISK | **Submission state and optional walkthrough are unverified:** the Markdown checklist is marked ready, but no account/form state was accessible; `demo-shotlist.md` is a plan, not a recording. | Submit/update the team entry before 17:17 IST, verify the workspace shows it as submitted, and record/upload the optional 60-second walkthrough if time permits. |
| 5 | RISK | **Official live source could not be rechecked:** `https://hax.baby/hack404` failed in Chromium; `curl` reset connections for both it and `/hack404/problem`, and `web_fetch` reported a transport-level failure for `/hack404`. The copied `BRIEF.md` was fully read, but live organizer links/starter material could not be inspected. | Retry the event and problem pages from a working network, and inspect any newly exposed organizer-linked starter/theme repo before final submission. No organizer starter link was available in the local brief. |

| Rule / gate | Status | Evidence |
|---|---|---|
| Build one custom 404 that serves arbitrary missing paths with a true HTTP 404 | PASS | Chromium navigation response status and `curl -I`: `/ghost`, `/deep/lost/page`, and a 1,800-character path all returned 404 and rendered the custom experience. No redirect was observed. |
| Gate 01 — missing routes render the custom page | PASS | `/ghost`, nested missing route, and long path each displayed “No page at …” in Chromium. |
| Gate 02 — the document response is HTTP 404 | PASS | Chromium `PerformanceNavigationTiming.responseStatus` was 404 for all three missing-path cases; `curl -I` agreed. The real routes returned 200. |
| Commit to one world; make an original destination rather than copying the samples | PASS | The site is explicitly Haunted: an original abandoned photo exchange, interrupted exposure and night operator. It does not reproduce the Lunar, Clover Lane or Side B sample. |
| Hide a memorable interaction | PASS | The switchboard, plug, print and unmarked socket form an interactive sequence; the unmarked line reveals the operator’s last exposure. Accessible labels expose the controls. |
| Sound starts silent and has a visible mute | PASS | The Sound control starts “Sound off” with `aria-pressed="false"`. Keyboard Enter toggled it on and back off; no console exception. |
| Offer a graceful reduced-motion path | PASS | With Chromium emulating `prefers-reduced-motion: reduce`, the opening state was skipped on all four real pages and the 404. |
| Explain the miss and provide an escape that works from a fresh tab | PASS | The page says “No page at /ghost”; its visible Home link is `/`. A fresh tab opened at `/ghost` followed that link to `/` (200). “Connect me” also receives the suggested print. |
| Gate 03 — code/design built during the sprint | PASS | Git history begins with a project build commit at 20:43 IST on 29 Nov, after the 17:17 kickoff; recent commits and modified-file timestamps are within the 30 Nov build window and before the 17:17 close. |
| Gate 04 — honest AI and asset disclosure | PASS | `submission/ai-disclosure.md`, `README.md`, `ASSETS.md`, and the credits page list AI tools/roles and third-party asset creators/licences. |
| Team size and account registration | RISK | These account/workspace facts cannot be established from the repo; see priority 3 above. |
| Use any stack; original code/assets must be credited | PASS | The project is static HTML/CSS/JS with local assets and an asset register; the public GitHub repo and README are accessible. |
| Safe and respectful experience; no hidden trackers, malware, pop-up traps, hateful/gory/explicit content | PASS | The tested experience is quiet, non-graphic and first-party; the page makes no third-party requests, and no pop-ups or non-document failures were observed. |
| Accessibility baseline — 360 px, keyboard-only, readable contrast, reduced motion | RISK | All pages fit 360 px without horizontal overflow; keyboard reached Sound and Connect me, and Enter completed the suggested print; reduced motion worked. Contrast was not quantitatively audited; see priority 2. |
| Judge’s two-mistyped-URL / fresh-tab visit | PASS | Shallow and nested missing URLs render the custom 404/status; Home works in a fresh tab. |
| Phone/laptop, no console errors or broken network assets | PASS | At 1440, 390 and 360 px, the four real pages and tested 404 paths had no horizontal overflow. Chromium reported no console exceptions, failed non-document responses, or off-origin requests. |
| Tie-breaker order | N/A | This is an instruction for judging (weirdness, then helpfulness), not an implementation gate. |

**Live response and cold-load measurements** (Chromium; cache disabled; transfer sizes include headers):

| URL | Status | Requests | Transferred bytes |
|---|---:|---:|---:|
| `/` | 200 | 14 | 639,901 |
| `/prints/` | 200 | 15 | 1,134,290 |
| `/logbook/` | 200 | 12 | 404,390 |
| `/credits/` | 200 | 10 | 329,725 |
| `/ghost` | 404 | 29 | 689,728 |
| `/deep/lost/page` | 404 | 29 | 689,772 |
| `/<1,800 x characters>` | 404 | 29 | 689,742 |

The long path stayed at 360 px without overflow; its visible address was safely shortened to 48 characters plus an ellipsis. Lighthouse was not available (`lighthouse` executable/module absent), so these figures are browser transfer measurements, not Lighthouse scores.

## 2. Side quests

| Side quest | Status | Evidence / implementation note |
|---|---|---|
| 01 — Guestbook of the lost | Not hit; **not a credible 90-minute add** | The logbook is story content, not a visitor-writeable guestbook. A cross-visitor guestbook needs durable storage, validation, abuse/rate controls and a moderation/privacy decision; localStorage alone would not satisfy “the next person.” |
| 02 — It knows the way back | **Hit** | `/logbok` suggests “Closest match: The logbook”; “Connect me” runs the sequence and delivers the suggested print. |
| 03 — Sound, with a mute | **Hit** | Starts off, has a visible, keyboard-operable Sound toggle, and turns back off with Enter. |
| 04 — Works offline | Not hit; **feasible in about 90 minutes** | Add a root-scoped service worker; precache the 404 shell, its critical CSS/JS, fonts and small fallback image. On failed navigation fetches, return the cached shell with status 404 and the requested path. Test a new nested path with DevTools Offline and confirm both rendering and status. |
| 05 — A secret for the curious | **Hit** | The unmarked socket is keyboard-labelled and reveals the operator’s last exposure. |
| 06 — Lost in three languages | Not hit; **feasible in about 90 minutes if scoped to essential copy** | Add a small static `en`/Hindi/one additional language dictionary for the 404 heading, Home, Connect me, suggested-route text and status messages; add a keyboard-operable language switch, update `<html lang>` and all corresponding accessible names, then test each locale at 360 px. |

## 3. Rubric

| Rubric line | Score | Honest assessment |
|---|---:|---|
| Weirdness & originality (30) | **27/30** | A cohesive, unusual haunted photo-exchange premise with its own vocabulary and a discoverable last exposure; the tuned image/print reveal could become even more distinctive. |
| Helpfulness while lost (20) | **19/20** | Clear error copy, working Home, route suggestion and one-click “Connect me”; the error explanation remains visible without using the interaction. |
| Craft & code quality (20) | **17/20** | Strong bespoke HTML/CSS/JS craft, accessible names, public README, credited assets, working real pages and clean live console/network. Payload weight and lack of an automated Lighthouse run keep it below full marks. |
| Delight & interaction (15) | **14/15** | Tactile board, cord, dial, developing print, optional sound and hidden socket provide multiple purposeful interactions. |
| Accessibility & performance (15) | **12/15** | Keyboard flow, mute, reduced motion and responsive layouts passed. Contrast is unmeasured and cold transfer is about 674 KiB for the 404 and 1.08 MiB for Prints. |
| **Total** | **89/100** | Strong entry; performance evidence is the clearest scoring opportunity. |

**Three changes most likely to raise the score**

1. Reduce the 404’s first-view transfer below 400 KiB: optimize the hero JPEG and two wood textures, then subset the Caveat font.
2. Make the last exposure a more surprising, controllable reveal (see idea 1 below), with both keyboard and pointer operation.
3. Add a carefully scoped language switch for the essential error/escape/status copy; it directly improves helpfulness and the accessibility story.

## 4. Ten research-backed ideas (HTML/CSS/JS only; no WebGL)

Ranked by likely judge impact relative to implementation effort. These are enhancements to the current visual language, not claims that the existing controls are absent.

| Rank | Idea and judge impact / effort | Exact implementation note |
|---:|---|---|
| 1 | **Silver-gelatin ghost reveal** — High / Medium | Draw the current photo and a second, subtly altered exposure as stacked layers; move a radial CSS mask with the existing loupe/drag point to reveal the operator or a route clue. Add arrow-key steps and a visible focus treatment so the reveal is not pointer-only. |
| 2 | **Tilted switchboard cabinet** — High / Medium | Give the board one shallow `perspective` scene with `transform-style: preserve-3d`; offset bezel, screws, meters, sockets and dial by small `translateZ()` values. Keep tilt bounded, disable it under reduced motion, and reset on blur/touch. |
| 3 | **A rotary dial with real depth stops** — High / Small | Rotate a layered dial face and raised finger stop on `--dial-angle`; snap to line positions on click/arrow keys and sync the native selector. Use `backface-visibility`/shadows rather than rasterized animation. |
| 4 | **A stack of prints that feeds forward** — High / Medium | Build the receiver tray from 3–4 offset paper sheets; the Print action lifts the top sheet with `rotateX()` and `translateY()`, then settles it flat with the route photograph and note. Keep the semantic photograph/caption outside decorative layers. |
| 5 | **Storm glass with a second view** — High / Medium | Layer the existing window with a silhouette/route-map SVG; a pointer-following light or the wipe button reveals it through a radial mask, while a keyboard focus action advances the same reveal. Use a static final state for reduced motion. |
| 6 | **Fold-out route plaques** — Medium / Small | Make directory plaques look like hinged enamel plates: `transform-origin` on one edge, a short `rotateY()` reveal, and native links on the reverse face. Focus and Enter must expose the same destinations without hover. |
| 7 | **A contact sheet of lost negatives** — Medium / Medium | Fan a small stack of the four credited images in 3D, with left/right keys and touch swipes selecting one; selecting a frame patches its real route. Lazy-load non-selected photos. |
| 8 | **The bell’s pulse travelling down the cord** — Medium / Small | On Ring, animate a bright dash along the existing SVG cord using `stroke-dasharray`/`stroke-dashoffset`; use a short pulse, not a flashing strobe, and announce the line state in the existing live region. |
| 9 | **Suspended lamp and moving light cone** — Medium / Medium | Hinge the pendant by a few degrees and shift a layered CSS radial-gradient beam toward the active socket; use one low-frequency settle animation and no autonomous camera movement. |
| 10 | **Dust and rain at three depths** — Medium / Small | Reuse the local SVG wall assets with three lightweight CSS pseudo-element layers at different scales/opacities; drift only a few pixels, pause when hidden, and turn off under reduced motion. |

**Research basis:** MDN’s [perspective](https://developer.mozilla.org/en-US/docs/Web/CSS/perspective) and [`transform-style`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/transform-style) references describe native CSS depth/preserved 3D; MDN’s [`prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion) reference documents the accessibility hook. The [CSS perspective and cursor-light demo](https://dev.to/zeuslab/scroll-into-the-picture-a-depth-hero-with-css-perspective-an-easing-camera-and-a-cursor-light-4e3n) demonstrates layered depth and a masked second view using plain HTML/CSS/JS. Recommendations above are adapted to the exchange; no WebGL or additional library is needed.

## 5. Submission field checklist

| Form field | Does `submission/*.md` cover it? | Evidence / remaining action |
|---|---|---|
| Public live site URL | **Yes** | `submission/checklist.md` gives the Pages URL; root currently returns 200. |
| Verified HTTP 404 broken URL on the same host | **Yes** | Checklist names shallow and nested paths; both plus a long path returned 404 in this audit. |
| Public repository and runnable README | **Yes** | Checklist links `https://github.com/KiritoReborn/the-last-exposure`; `gh` confirms it is public. `README.md` documents Node run/test steps, routing and verification. |
| Short project story | **Yes** | `submission/story.md` covers the Haunted world, lost destination, interaction and implementation. |
| Honest AI disclosure and asset credits | **Yes** | `submission/ai-disclosure.md` lists AI tools/roles and credited assets/licences; `ASSETS.md` and the live Credits page provide supporting detail. |
| Optional 60-second walkthrough | **Partly** | `submission/demo-shotlist.md` contains a shot list, but no recording/link was present in `submission/`. |

The Markdown files cover all five required content fields, but document completeness does not prove that the workspace form was actually submitted. Confirm team roster and form status in haX.baby; attach the optional recording if available.
