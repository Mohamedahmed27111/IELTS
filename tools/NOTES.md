# Full Test UI Handoff

## Current state
- The existing Quick Practice reading module remains in `js/reading.js`; the Full Test mode switch and hidden `readingFTView` are present.
- `js/reading-test.js` contains an initial Full Test UI implementation, and `css/style.css` contains its appended styles.
- `js/app.js` lazily fetches `data/reading-tests.json` when Full Test is opened.
- `data/reading-tests.json` has one complete 3-passage, 40-question test. `node tools/validate-reading.mjs` passes.
- All 5 project JavaScript files pass `node --check`.
- Recent implementation checkpoint: `909d78e wip: Full Test UI (agent hit its limit)`.

## Work left for P3
- Repair all renderers to use the actual data fields (`statement`, `sentence`, `question`, heading `{id,text}`, and group `text`).
- Finish the test list, resume flow, accessible exam controls, question navigator, answer flags, and passage switching.
- Verify and repair autosave/resume timing, word counters, highlighting/removal, notes, manual submit, and automatic submit.
- Complete responsive/mobile and reduced-motion styling.
- Run browser verification for both reading modes and the Full Test flows; do not add scoring, review/results, or progress integration.

## Issues found during recovery
- The current Full Test renderers reference several fields that do not exist in the test data, so questions render blank or headings do not render.
- Test cards assume `passage.questions` exists; the actual question groups are under `passage.groups`.
- The current submit flow uses alerts and returns to the list instead of showing the requested in-app submission notice.
