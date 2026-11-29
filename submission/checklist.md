# Submission checklist

Official items for the haX.baby 404 Hackathon form, and how this entry meets each one.

| Requirement | Status | How it is satisfied |
| --- | --- | --- |
| **Live URL** | Ready | Production site: [https://the-last-exposure.pages.dev](https://the-last-exposure.pages.dev/). Home and real pages (`/`, `/prints/`, `/logbook/`, `/credits/`) return 200. |
| **Broken URL on the same host** | Ready | Same origin returns a true HTTP 404 for missing paths, e.g. [https://the-last-exposure.pages.dev/ghost](https://the-last-exposure.pages.dev/ghost) and `/deep/lost/page`. Root `404.html` via Cloudflare Pages; no redirect. Heading includes the requested path (e.g. `No page at /ghost`). |
| **Public repo + README** | Ready | [https://github.com/KiritoReborn/the-last-exposure](https://github.com/KiritoReborn/the-last-exposure) — public repository with README covering story, local run, Cloudflare deploy, 404 verification table, AI disclosure, and asset credits. |
| **Story** | Ready | Paste or attach from `hack404/submission/story.md` (Haunted world, lost destination as the unfinished photograph, how it was built). |
| **AI / asset disclosure** | Ready | Paste or attach from `hack404/submission/ai-disclosure.md` (Claude, Codex, Antigravity, Cursor, ChatGPT + full asset credit tables from the README). |
| **Optional video** | Optional | Use `hack404/submission/demo-shotlist.md` for a ~60 s walkthrough (broken URL, Network 404, plug interaction, keyboard, phone, fresh-tab Home). Record and upload only if the form allows or you choose to include it. |

### Quick verify before submit

```sh
curl -sI https://the-last-exposure.pages.dev/
curl -sI https://the-last-exposure.pages.dev/ghost
curl -sI https://the-last-exposure.pages.dev/deep/lost/page
```

Expect `/` → 200; the two missing paths → 404 with no `Location` header.
