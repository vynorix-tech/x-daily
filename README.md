# x-daily

A daily page for Mohan: the day's X posts and the replies to paste under other accounts' posts, each with a copy button. He opens it on his phone, copies, and pastes in X himself. Nothing here posts anything.

- `index.html` — the page GitHub Pages serves (today's queue)
- `template.html` — the page template, with `{{DATE}}`, `{{RULE}}` and `{{BODY}}` placeholders
- `build.mjs` — builds a day's page from a queue file: `node build.mjs <queue.md> [out.html]`
- `queue/` — the queue files the pages were built from
