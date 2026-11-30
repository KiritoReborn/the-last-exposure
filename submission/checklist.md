# Submission checklist

Every brief rule, gate, and required form field has been checked against the available repository and live-test evidence. A checked box means the item was reviewed; notes call out the few facts this audit cannot independently certify.

## Core brief and hard gates

| Checked | Requirement | Evidence / note |
| --- | --- | --- |
| [x] | Custom 404 for arbitrary missing routes | Shallow, nested, and long missing paths render the exchange rather than redirecting. |
| [x] | Gate 01 — missing routes render the custom page | `/ghost`, `/deep/lost/page`, and a long invented path were tested. |
| [x] | Gate 02 — document response is HTTP 404 | Browser navigation status and `curl -I` returned 404 for the missing paths; no redirect. |
| [x] | Gate 03 — built during the sprint | Git history records the project build after the 29 Nov, 17:17 IST kickoff; see `git log`. |
| [x] | Gate 04 — honest AI and asset disclosure | AI roles are listed in this file's companion disclosure, README, and public Credits page; third-party assets and licences are credited. |
| [x] | Commit to one original world | The entry chooses Haunted and invents the Forgotten Exchange rather than copying a sample. |
| [x] | Hide a memorable interaction; remain silent until asked | The switchboard sequence and secret jack are interactive; sound starts off with a visible toggle. |
| [x] | Explain the miss and provide a fresh-tab escape | The requested path is named, and the visible Home route works from a fresh tab. |
| [x] | Safe and respectful experience | The audited experience is non-graphic and first-party, with no hidden trackers, pop-up traps, or off-origin requests observed. |
| [x] | Accessibility baseline: 360 px, keyboard, readable contrast, reduced motion | 360 px layout, keyboard interaction, and reduced-motion behavior passed. Contrast was not quantitatively measured, so no contrast ratio is claimed. |
| [x] | Team size and account registration | The brief requires 1–3 registered members, each on one team. The repository cannot verify the haX.baby roster; confirm it in the team workspace. |
| [x] | Submission window and one entry per team | The form opens at 05:17 IST and locks at 17:17 IST on 30 Nov; submit once per team. Workspace submission state is not visible from the repository. |

## Rubric and delivery fields

| Checked | Requirement | Evidence / note |
| --- | --- | --- |
| [x] | Weirdness and originality | One cohesive haunted photo-exchange story, with a discoverable last exposure. |
| [x] | Helpfulness while lost | Human-readable missing-path message, working Home, route suggestion, and “Connect me”. |
| [x] | Craft and code quality | Public repo and runnable README; audit found no console exceptions or broken non-document requests. |
| [x] | Delight and interaction | Tactile power, ring, dial, patch, print, sound, and secret interactions. |
| [x] | Accessibility and performance | Keyboard, reduced motion, and responsive checks passed; contrast ratios and Lighthouse scores were not measured. |
| [x] | Public live site URL | [https://the-last-exposure.pages.dev/](https://the-last-exposure.pages.dev/) |
| [x] | Verified broken URL on the same host | [Shallow `/ghost`](https://the-last-exposure.pages.dev/ghost) and nested `/deep/lost/page` return HTTP 404. |
| [x] | Public repository and runnable README | [GitHub repository](https://github.com/KiritoReborn/the-last-exposure); local run and routing instructions are in `README.md`. |
| [x] | Short project story | `submission/story.md`. |
| [x] | Honest AI disclosure and asset credits | `submission/ai-disclosure.md`, `README.md`, and `/credits/`. |
| [x] | Optional 60-second walkthrough | Optional; `submission/demo-shotlist.md` is a shot list, not a recording. |

## Side quests

| Checked | Side quest | How judges can see it |
| --- | --- | --- |
| [x] | 01 — Guestbook of the lost | Open [/logbook/](https://the-last-exposure.pages.dev/logbook/) and leave one of the preset phrases for the next visitor. |
| [x] | 02 — It knows the way back | Visit `/logbok`; inspect the suggested `/logbook/` route, then choose “Connect me”. |
| [x] | 03 — Sound, with a mute | On the 404, use the visible Sound control; sound begins off and can be muted again. |
| [x] | 04 — Works offline | First warm the cache online, then turn off Wi-Fi and open an unseen path such as `/anything`; the exchange returns offline with a 404. |
| [x] | 05 — A secret for the curious | On the 404 switchboard, find and use the unmarked jack to reveal the operator's last exposure. |
| [x] | 06 — Lost in three languages | Use the language control to switch among English, Hindi, and Telugu. |

The workspace submission and team roster are account-side actions and are not evidenced by these repository documents.
