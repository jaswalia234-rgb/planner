# Life app (planner repo)

- `index.html`: the life app shell. Tabs on phone (liquid glass bar), sidebar at 900px+. Pages: Home, Planner, To-dos, Replies, More.
- `planner.html`: the original planner, unchanged in behaviour, restyled (rose + cocoa, Fraunces + Sora, light/dark). Shown inside the Planner tab in an iframe (`?embed=1` adds room for the tab bar). Keep every planner feature working.
- `api/planner.js`: Vercel function on Notion. Env: `NOTION_KEY`, `APP_PASSCODE`. Both pages share the passcode in localStorage `planner-pass`; theme in `life-theme` (auto/light/dark).
- Home: weather from Open-Meteo (London, no key), exams hardcoded in `EXAMS`, Energy and Water stored per day in localStorage for now.

## Rules
British spelling, no emoji, no blue, no chatty UI text (dates, times, names, numbers). Show her looks visually before changing them. Never write to the Notion flat page.

## Next
Habits + Steps on Home (new API op), Replies (notification automations), Sorter, More pages, planner timeline restyle to the colour-coded mockups.
