# Life app (planner repo)

- `index.html`: the life app shell. Tabs on phone (liquid glass bar), sidebar at 900px+. Pages: Home, Planner, To-dos, Replies, More.
- `app-planner.js`: the Planner tab, built natively to the v6 mockups (week strip, colour-coded timeline, gaps, block sheet with steps, presets, day templates, copy, repeat, +15, focus, end-of-day sweep, Plan my day on tap only). Exposes `window.PLANNER`. Uses `window.LIFE.api`.
- `icons.js`: lucide icon paths (`window.__ICONS`).
- `planner.html`: the old planner, kept for reference only. Not linked from the app.
- `api/planner.js`: Vercel function on Notion. Env: `NOTION_KEY`, `APP_PASSCODE`. Both pages share the passcode in localStorage `planner-pass`; theme in `life-theme` (auto/light/dark).
- Replies: Notion "reply queue" DB (439aedaf73e881029d2efad43b9bcb80, under library). iOS 27 Shortcuts notification automations POST op replyAdd {app, person, preview}. No AI drafts, ever; she replies herself. Later = 3 hr snooze on the device.
- Sorter: More > Sorter. She picks photos (file input), CLIP zero-shot runs in the browser via transformers.js from jsdelivr (no key), she taps Yes or No; Yes saves to Notion "sorted" DB (439aedaf73e8816391c7ca6ea42935c2) with the picture via Notion file upload.
- Diary: More > Diary. her existing Notion "diary entries" DB (3e0aedaf73e880648824c1b2ebbbdb87): one page per date, pink "dear diary" paragraph then lowercase text, mood multi-select; ops diaryList, diaryGet, diarySave.
- Saved (More > Wardrobe): gallery of sorted pictures per list, tick dot marks done (ops savedList, savedDone).
- Money (read only, finance DB 412aedaf73e88092b461f1e3ab068d1a, weekly 120 excludes rent, bills, student loan, investing) and Reading (reading DB 41baedaf73e880af810fdbb202f478b0, button cycles status).
- People: last message per person from the reply queue, longest first. Routines, Sunday reset (a habit row) and Catch-up were dropped: no data behind them.
- Steps: Notion "steps" DB (439aedaf73e881d2b998e51bf359d0e1). Health Shortcut POSTs {op:"stepsSet", count} with x-passcode; Home shows a Steps row once a count exists.
- Flashcards: More > Flashcards, Notion "flashcards" DB (439aedaf73e8819d8dfbebb2f824518a): question, answer, course, due, interval, reviews; ops cards, cardAdd, cardReview (Again 1d, Good x2.2, Easy x3.5), cardDelete.
- Make cards: More > Make cards (#more/make), also embedded in the Notion lecture notes template. No AI: heading (heading block, or brown/bold ending in a colon) = question, text under it = answer; she ticks which to keep. Ops lectureCards, cardAddMany.
- Recipes: More > Recipes. Reads the recipes DB (411aedaf73e880d79001dc00e56e03c4), made dot toggles "made?", plus Sorter items listed as Recipes.
- Home: weather from Open-Meteo (London, no key), exams hardcoded in `EXAMS`, Energy and Water stored per day in localStorage for now.

- Punjabi audio: api/tts.js proxies Google Translate pa speech (GET q, k=passcode), Hear it buttons. Progress syncs via ops paGet/paSet (row "punjabi progress" in planner DB, merged by latest due).
- Punjabi: More > Learn > Punjabi (`app-punjabi.js`, offline, progress in localStorage `pa-state`). 35 Gurmukhi letters + 15 phrases in her own forms (feminine, pai/aa endings). Daily: 5 letters + 3 phrases new, spaced review (Again/Good/Easy), Mark done. Curriculum: project files punjabi/curriculum.md. Next: audio, phase 2 phrases, habit link, Home tile.

## Rules
British spelling, no emoji, no blue, no chatty UI text (dates, times, names, numbers). Show her looks visually before changing them. Never write to the Notion flat page.

## Next
Steps tile once the Health Shortcut exists.

## Skills: use them without being asked
Use an installed skill whenever the task fits. Do not wait for her to name it.
- frontend-design: any screen, page, tab, sheet or other UI work. Run it before writing markup or CSS. Example: "add a Steps tile to Home" means frontend-design first, then one rough preview.
- grill-me: before building anything big or unclear. Ask all questions up front in one go, then build. Example: "build the wardrobe lookbook".
- superpowers (brainstorming, writing-plans): multi-step plans. Plan the Notion data first, then features one at a time. Example: a new app section with its own database.
- hyperframes: any video or motion piece, such as a clip, title card or animated overlay.
- agent-browser: after building a page, open it in a browser to check it works. Screenshots only when a visual check is needed.
- ponytail: keep code short and the change small. Applies to every coding task.
- teach: it only runs when she types /teach, so never start it yourself. When she is learning something (Punjabi, a course topic, how something works), say in one line: "Type /teach for this."

## Writing to her
Instructions to her use big text and short, clear numbered steps. Safari only.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, use the graph before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. For a precise structural lookup, run a terse `file:line` command — `graphify def NAME`, `graphify callers NAME` / `graphify callees NAME` (add `--depth 3` for callers of callers), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, or `graphify outline FILE`; `callers` already cross-checks with rg, so do not grep again to confirm. Use `graphify query "<question>"` for a broad question about how a feature spans files. Read raw files only for the lines these commands point to. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
