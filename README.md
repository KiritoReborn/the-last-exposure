# The Last Exposure: The Forgotten Exchange

A 404 page for the haX.baby Haunted world. A broken address interrupts a photograph in an abandoned exchange. Connect the plug to a socket and the receiver develops a print with a note and a link. One socket is unmarked.

## Run locally

Use Node.js 22 or later. From this directory:

```sh
node server.mjs
node test.mjs
```

Open [the front desk](http://localhost:4040/) or [an interrupted line](http://localhost:4040/ghost/deep). The server reads `PORT` when set. It serves only `public/` and returns HTTP 404 with the requested address and working fallback links for missing paths.

Drag the plug, select a socket, or use Tab and Enter. The receiver settles immediately when reduced motion is enabled. A third visit to an interrupted line on the same origin changes the image if local storage is available.

The exchange opens silently. Use the Sound button to start its synthesized drone and mechanical effects. A saved opt-in can resume with the next sound or socket interaction. The print and status text carry the information from the sound cues.

## Cloudflare Pages

Set the project root to `hack404`, leave the build command empty, and set the output directory to `public`. Cloudflare Pages looks for the root `404.html` and uses it for missing paths, including nested paths. The optional Pages middleware in `functions/` uses that fallback response and inserts the sanitized address as text before sending it, which gives browsers with JavaScript disabled the exact address. A static-only upload uses a generic address in the initial HTML and fills it in when JavaScript runs. Verify status and address at both `/ghost` and `/deep/lost/page` after deployment.

See [Cloudflare Pages serving behavior](https://developers.cloudflare.com/pages/configuration/serving-pages/) and [Pages middleware](https://developers.cloudflare.com/pages/functions/middleware/).

## Photographs and fonts

The receiver checks for `home.jpg`, `prints.jpg`, `logbook.jpg`, `credits.jpg` and `secret.jpg` in `public/prints/photos/` via a same-origin availability request. It crops and develops the installed photo in the browser and draws an exposure if the JPEG is unavailable. The Latin fonts load from `public/fonts/` with system fallbacks.

The cabinet uses Poly Haven timber, the Sound control uses Lucide icons, and the receiver's effects are synthesized with Web Audio. The recorded sound samples are available for future sound design.

See [ASSETS.md](ASSETS.md) for the original shortlist and [the UI source review](.review/ui-sources.md) for the physical-control studies.

## Credits and AI disclosure

- Project and participant credits pending.
- AI assistance included Claude for planning and orchestration and Codex for implementation. Review and update this disclosure before submission.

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
| `icons/volume-2.svg`, `icons/volume-x.svg`, `icons/lucide-LICENSE.txt` | Lucide contributors, ISC. The supplied notice also covers MIT-licensed Feather icons. | [Volume 2](https://lucide.dev/icons/volume-2) · [Volume X](https://lucide.dev/icons/volume-x) · [Licence](https://github.com/lucide-icons/lucide/blob/main/LICENSE) |
| `materials/dark-wood.webp` | Dario Barresi, Dimitrios Savva and Rico Cilliers, CC0 1.0 | [Dark Wood](https://polyhaven.com/a/dark_wood) |
| `materials/wood-table-worn.webp` | Dimitrios Savva and Rico Cilliers, CC0 1.0 | [Wood Table Worn](https://polyhaven.com/a/wood_table_worn) |
| `sounds/whirr.mp3` | DisasterServices, CC0 1.0 | [whirr.WAV](https://freesound.org/people/DisasterServices/sounds/252791/) · [MP3 preview source](https://cdn.freesound.org/previews/252/252791_3873802-hq.mp3) |
| `sounds/click.mp3` | Lashim, CC0 1.0 | [Click.wav](https://freesound.org/people/Lashim/sounds/584294/) · [MP3 preview source](https://cdn.freesound.org/previews/584/584294_13113118-hq.mp3) |
| `sounds/paper-tear.mp3` | RealSquink, CC0 1.0 | [Paper Tear](https://freesound.org/people/RealSquink/sounds/787409/) · [MP3 preview source](https://cdn.freesound.org/previews/787/787409_12262933-hq.mp3) |

### Hardware studies

The switch, jack press feedback, pilot lens, plug collar and roller are original CSS illustrations. Their mechanical studies were Nawsome's illuminated rocker, round switch and SVG switch, Nicolas Jesenberger's raised push button, TheAbieza's rotating turntable, and Pradeep Saran's metal switch. The independent brass jack and plate layout was informed by Rengised's analog controls. [UI source review](.review/ui-sources.md)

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
