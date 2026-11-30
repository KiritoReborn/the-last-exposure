# The Last Exposure: The Forgotten Exchange

A 404 page for the haX.baby Haunted world (The Last Transmission). A broken address interrupts a photograph in an abandoned exchange. Connect the plug to a socket and the receiver develops a print with a note and a link. One socket is unmarked.

**The story.** In 1968 a photo exchange, which sent photographs down phone lines, was torn down with its night operator still on shift. Every broken link is a call into that dead exchange. The missing page arrives as a half-received photograph; restore the line and the operator's last photographs print out: 11:52 pm the pier, 11:58 pm the stairs to the switch room, 12:04 am the road out, and the next morning, all that was left of the building.

[Live site](https://the-last-exposure.pages.dev/) · [Try an interrupted line](https://the-last-exposure.pages.dev/ghost) · [GitHub repository](https://github.com/KiritoReborn/the-last-exposure)

## Side quests (all six)

| # | Side quest | Where to see it |
|---|---|---|
| 01 | Guestbook of the lost | Preset-phrase notes, shared through Cloudflare KV |
| 02 | It knows the way back | `/logbok` suggests the logbook |
| 03 | Sound, with a mute | Silent until clicked; visible Sound toggle |
| 04 | Works offline | Service worker serves the 404 with a real 404 status |
| 05 | A secret for the curious | Unmarked jack, dial 404, pull the lamp chain |
| 06 | Lost in three languages | English, हिन्दी, తెలుగు |

## Run locally

Use Node.js 22 or later. From this directory:

```sh
node server.mjs
node test.mjs
```

Open [the front desk](http://localhost:4040/) or [an interrupted line](http://localhost:4040/ghost/deep). The server reads `PORT` when set. It serves only `public/` and returns HTTP 404 with the requested address and working fallback links for missing paths.

The operator’s lamp strikes and the call ticket types out the address on arrival. Click, tap, scroll or press a key to skip the opening. Lift the main power guard, switch it on, ring, select a line, seat the plug and pull Print. Connect me runs the same sequence for the closest match. A socket also works directly before you start the manual sequence. Once the print develops, use the brass destination key or plug another line. Reduced motion skips the opening, cord motion and development sequence. A third visit to an interrupted line changes the image if local storage is available.

The rotary dial selects lines 1–4 after ringing. Focus any hole to enter a digit or move between holes with the arrow keys. You can grab the cord along its length, flip a delivered print, and wipe the rain window. Keyboard users can focus the wall torch to reveal the chalk marks.

The optional `node browser-test.mjs` suite exercises the interaction in Chromium while the server is running. It uses the design-taste-frontend skill’s Chromium driver. Set `TASTE_SKILL_DIR` to the skill directory if it lives outside the Orca workspace, and `EXCHANGE_URL` to check a different local origin.

The exchange opens silently. Use the Sound button to start its synthesized drone and mechanical effects, which include CC0 recordings. A saved opt-in labels the button Resume sound on your next visit. The print and status text carry the information from the sound cues.

## How to explore

- Open [/ghost/deep](https://the-last-exposure.pages.dev/ghost/deep) and watch the storm window give way to the operator's desk; click, tap, scroll, or press a key to skip the opening.
- Lift the power guard and switch on the desk; the exchange starts with sound off.
- Press Ring, then use the rotary dial to choose a line; try 404 for the wrong-number mystery.
- Drag or keyboard-operate the cord to a jack, then pull Print to develop the destination and its route home.
- Inspect the unmarked jack for the secret exposure, then browse the discoveries tray at [/prints/](https://the-last-exposure.pages.dev/prints/).
- Visit the [/logbook/](https://the-last-exposure.pages.dev/logbook/) and leave one of its preset phrases for the next lost visitor.
- Change the language between English, Hindi, and Telugu; the interface and helpful route copy change with it.
- After one connected visit has warmed the cache, go offline and open an unseen path such as `/anything` to see the exchange still answer with a 404.

## Cloudflare Pages

Run Wrangler from the repository root so it finds both `functions/` and `public/`. Cloudflare Pages uses the root `404.html` for missing paths, including nested paths. The Pages middleware inserts the sanitized address into that response so it works with JavaScript disabled.

```sh
npx wrangler@4 pages deploy public --project-name the-last-exposure --branch main
```

See [Cloudflare Pages serving behavior](https://developers.cloudflare.com/pages/configuration/serving-pages/) and [Pages middleware](https://developers.cloudflare.com/pages/functions/middleware/).

### Shared messages

The 404's message spool stores one local slip until the shared backend is enabled. To share slips across visitors, create a Workers KV namespace for the exchange, then add it in the Pages project's **Settings → Bindings** as a KV binding named `NOTES`. Add an encrypted `NOTES_IP_SALT` secret with a randomly generated value of at least 32 bytes. Configure both for each target environment where shared messages should appear.

`GET /api/notes` returns the latest 20 preset slips. The function accepts only whitelisted phrase pieces and applies a 60-second HMAC-keyed write limit. Rate markers expire after a minute, and slips expire after 30 days. No raw IP is written. KV replication is eventually consistent across locations, so closely concurrent posts routed to separate regions can occasionally exceed the limit. [Pages bindings](https://developers.cloudflare.com/pages/functions/bindings/) · [KV consistency](https://developers.cloudflare.com/kv/api/write-key-value-pairs/)

After the first connected visit warms the service worker cache, the four destinations and the interactive 404 shell work offline. Unseen missing addresses still return 404, and Home is available from the cached directory. The message API always uses a live connection.

## Verifying the 404

Run `curl -sI https://the-last-exposure.pages.dev<path>`. These are the observed production status lines.

| Path | Status line |
| --- | --- |
| `/` | `HTTP/1.1 200 OK` |
| `/prints/` | `HTTP/1.1 200 OK` |
| `/logbook/` | `HTTP/1.1 200 OK` |
| `/credits/` | `HTTP/1.1 200 OK` |
| `/style.css` | `HTTP/1.1 200 OK` |
| `/favicon.svg` | `HTTP/1.1 200 OK` |
| `/fonts/cormorant-garamond-latin.woff2` | `HTTP/1.1 200 OK` |
| `/prints/photos/home.jpg` | `HTTP/1.1 200 OK` |
| `/ghost` | `HTTP/1.1 404 Not Found` |
| `/deep/lost/page` | `HTTP/1.1 404 Not Found` |

Both missing URLs returned their 404 status directly with no `Location` header. The HTML returned by `curl -s https://the-last-exposure.pages.dev/ghost` contained:

```html
<h1 id="error-title">No page at <bdi id="missing-path">/ghost</bdi></h1>
```

Headless Chromium verified the document status and dragged the plug onto the Prints jack. The receiver developed the photo and exposed the `/prints/` link. All page requests stayed on the production origin, with zero JavaScript or asset errors. Chromium logged the expected 404 for the document itself.

## Photographs and fonts

The receiver checks for `home.jpg`, `prints.jpg`, `logbook.jpg`, `credits.jpg` and `secret.jpg` in `public/prints/photos/` via a same-origin availability request. It crops and develops the installed photo in the browser and draws an exposure if the JPEG is unavailable. The Latin fonts load from `public/fonts/` with system fallbacks.

The cabinet uses downscaled Poly Haven WebP timber, the Sound control uses Lucide icons, and the receiver mixes synthesized sound with CC0 samples through Web Audio. The front-desk photo is a progressive JPEG and the Caveat web font is subset to the app's Latin glyphs. The [asset register](ASSETS.md#sound-effects) lists the recorded cues.

See [ASSETS.md](ASSETS.md) for the original shortlist and [the UI source review](.review/ui-sources.md) for the physical-control studies.

## Credits and AI disclosure

- **Claude (Opus 5.5)** handled planning, orchestration, review, and round-2 finishing implementation.
- **Codex (GPT-6.2 Sol)** handled the main implementation, testing, and deployment.
- **Antigravity (Gemini 4 Hydrogen)** handled visual review and the live bug hunt.
- **Cursor** prototyped the destination rooms, researched Iron Nest interactions, and prepared the submission docs.
- **GitHub Copilot** sourced assets, created the storm background, developed destination-page depth and atmosphere, and audited brief compliance.
- **ChatGPT** helped brainstorm the concept.

### Bundled assets

The site serves these files from `public/`. The MIT source copies live in the separate project `references/` directory.

| Files | Creator and licence | Source |
| --- | --- | --- |
| `prints/photos/prints.jpg` | Alexander Orlov, CC0 1.0 | [Pier In The Fog](https://commons.wikimedia.org/wiki/File:Arcachon_Pier_In_The_Fog_(189044007).jpg) |
| `prints/photos/credits.jpg` | Benjamin Balazs, CC0 1.0 | [Foggy Forest](https://commons.wikimedia.org/wiki/File:Foggy_Forest_(236813825).jpeg) |
| `prints/photos/home.jpg` | Baltimore Heritage, CC0 1.0 | [Interior, abandoned building](https://commons.wikimedia.org/wiki/File:Interior,_abandoned_building_(26822074828).jpg) |
| `prints/photos/logbook.jpg` | Ned Goode, Historic American Buildings Survey, U.S. public domain | [Primitive Hall stair](https://commons.wikimedia.org/wiki/File:Primitive_Hall_stair.jpg) |
| `prints/photos/secret.jpg` | Unknown photographer, Toledo Lucas County Public Library collection, U.S. public domain | [Operator at the Home Telephone Company](https://commons.wikimedia.org/wiki/File:Operator_at_the_Home_Telephone_Company_-_DPLA_-_e9ee6c418653b5d2bad1763faabb57fe.jpg) |
| `fonts/cormorant-garamond-latin.woff2`, `fonts/cormorant-garamond-OFL.txt` | Christian Thalmann and the Cormorant Project Authors, SIL OFL 1.1 | [Font](https://fonts.gstatic.com/s/cormorantgaramond/v21/co3bmX5slCNuHLi8bLeY9MK7whWMhyjYqXtK.woff2) · [Licence](https://github.com/google/fonts/blob/main/ofl/cormorantgaramond/OFL.txt) |
| `fonts/ibm-plex-mono-latin.woff2`, `fonts/ibm-plex-mono-OFL.txt` | IBM Corp. and the IBM Plex team, SIL OFL 1.1 | [Font](https://fonts.gstatic.com/s/ibmplexmono/v23/-F63fjptAgt5VM-kVkqdyU8n1i8q1w.woff2) · [Licence](https://github.com/google/fonts/blob/main/ofl/ibmplexmono/OFL.txt) |
| `fonts/caveat-latin.woff2`, `fonts/OFL-Caveat.txt` | The Caveat Project Authors, SIL OFL 1.1 | [Font](https://fonts.gstatic.com/s/caveat/v23/Wnz6HAc5bAfYB2Q7ZjYY.woff2) · [Licence](https://github.com/google/fonts/blob/main/ofl/caveat/OFL.txt) |
| `icons/volume-2.svg`, `icons/volume-x.svg`, `icons/lucide-LICENSE.txt` | Lucide contributors, ISC. The supplied notice also covers MIT-licensed Feather icons. | [Volume 2](https://lucide.dev/icons/volume-2) · [Volume X](https://lucide.dev/icons/volume-x) · [Licence](https://github.com/lucide-icons/lucide/blob/main/LICENSE) |
| `materials/dark-wood.webp` | Dario Barresi, Dimitrios Savva and Rico Cilliers, CC0 1.0 | [Dark Wood](https://polyhaven.com/a/dark_wood) |
| `materials/wood-table-worn.webp` | Dimitrios Savva and Rico Cilliers, CC0 1.0 | [Wood Table Worn](https://polyhaven.com/a/wood_table_worn) |
| `bg/assets/night-skyline.svg`, `bg/assets/wallpaper-tile.svg`, `bg/assets/figure.svg` | Original illustrations created with GitHub Copilot | Bundled room background |
| `sounds/whirr.mp3` | DisasterServices, CC0 1.0 | [whirr.WAV](https://freesound.org/people/DisasterServices/sounds/252791/) · [MP3 preview source](https://cdn.freesound.org/previews/252/252791_3873802-hq.mp3) |
| `sounds/click.mp3` | Lashim, CC0 1.0 | [Click.wav](https://freesound.org/people/Lashim/sounds/584294/) · [MP3 preview source](https://cdn.freesound.org/previews/584/584294_13113118-hq.mp3) |
| `sounds/paper-tear.mp3` | RealSquink, CC0 1.0 | [Paper Tear](https://freesound.org/people/RealSquink/sounds/787409/) · [MP3 preview source](https://cdn.freesound.org/previews/787/787409_12262933-hq.mp3) |

### Hardware studies

The switch, jack press feedback, pilot lens, plug collar and roller are original CSS illustrations. Their mechanical studies were Nawsome's illuminated rocker, round switch and SVG switch, Nicolas Jesenberger's raised push button, TheAbieza's rotating turntable, and Pradeep Saran's metal switch. The independent brass jack and plate layout was informed by Rengised's analog controls. [UI source review](.review/ui-sources.md)

The manual power, ring, patch and print sequence takes inspiration from operating the hands-on controls in [Iron Nest](https://store.steampowered.com/app/2950790/IRON_NEST_Heavy_Turret_Simulator/).

These paths are relative to the project root.

| Files | Creator and licence | Source |
| --- | --- | --- |
| `references/uiverse/Nawsome_empty-snail-69.html.txt` | Nawsome, MIT | [Illuminated rocker](https://uiverse.io/Nawsome/empty-snail-69) |
| `references/uiverse/njesenberger_thin-owl-11.html.txt` | Nicolas Jesenberger, MIT | [Raised press button](https://uiverse.io/njesenberger/thin-owl-11) |
| `references/uiverse/Nawsome_short-dolphin-98.html.txt` | Nawsome, MIT | [Round red switch](https://uiverse.io/Nawsome/short-dolphin-98) |
| `references/uiverse/TheAbieza_nasty-vampirebat-71.html.txt` | TheAbieza, MIT | [Vintage turntable loader](https://uiverse.io/TheAbieza/nasty-vampirebat-71) |
| `references/uiverse/Nawsome_good-dragon-17.html.txt` | Nawsome, MIT | [SVG switch](https://uiverse.io/Nawsome/good-dragon-17) |
| `references/uiverse/Pradeepsaranbishnoi_honest-penguin-58.html.txt` | Pradeep Saran, MIT | [Metallic rectangular switch](https://uiverse.io/Pradeepsaranbishnoi/honest-penguin-58) |
| `references/uiverse/LICENSE.txt` | Uiverse, MIT | [Galaxy source archive and licence](https://github.com/uiverse-io/galaxy/blob/main/LICENSE) |
