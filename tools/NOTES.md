# Full Test UI Handoff

## Current state
- The existing Quick Practice reading module remains in `js/reading.js`; the Full Test mode switch and hidden `readingFTView` are present.
- `js/reading-test.js` now renders all seven data-backed question types, test cards, passage tabs, the grouped 1–40 navigator, flags, notes, highlights, and accessible input controls.
- Test state autosaves and resumes from `ieltsReadingAttempt:v1`; the whole-test timer resumes from its last saved timestamp and submits at zero.
- Manual and automatic submission end the attempt with an in-app notice only. Scoring, results, review, and progress integration remain out of scope.
- `css/style.css` contains Full Test styling and the responsive exam layout; `js/app.js` lazy-loads test data and surfaces load errors.
- `data/reading-tests.json` has one complete 3-passage, 40-question test. `node tools/validate-reading.mjs` passes.
- Changed reading modules pass `node --check`; the validator still passes.
- Recovery-notes checkpoint: `1399768 docs(reading): update Full Test handoff notes`.

## Work left for P3
- Verify the completed flows and fix any issues found in a real browser, including at a 390px viewport.
- Syntax-check every project JavaScript file and retest Quick Practice after UI changes.
- Keep P3 limited to the Full Test experience; do not add scoring, review/results, or progress integration.

## Issues found during recovery
- The initial implementation used incorrect question field names and assumed `passage.questions`; the corrected renderers now use `passage.groups` and the real data fields.
