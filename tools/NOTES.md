# Full Test UI Handoff

## Current state
- The existing Quick Practice reading module remains in `js/reading.js`; the Full Test mode switch and hidden `readingFTView` are present.
- `js/reading-test.js` now renders all seven data-backed question types, test cards, passage tabs, the grouped 1–40 navigator, flags, notes, highlights, and accessible input controls.
- Test state autosaves and resumes from `ieltsReadingAttempt:v1`; the whole-test timer resumes from its last saved timestamp and submits at zero.
- Manual and automatic submission end the attempt with an in-app notice only. Scoring, results, review, and progress integration remain out of scope.
- Word limits support spelled-out counts (ONE through FOUR); hyphenated answers count as one word.
- `css/style.css` contains Full Test styling and the responsive exam layout; `js/app.js` lazy-loads test data and surfaces load errors.
- `data/reading-tests.json` has one complete 3-passage, 40-question test. `node tools/validate-reading.mjs` passes.
- Browser verification passed for Quick Practice, each Full Test question type, answer entry, word-limit warning, heading reuse warning, flags, navigation, highlights/removal, notes, manual and timed submission, and reload/resume of answers and time.
- At 390px, the browser reported no horizontal overflow; reduced-motion mode also reduced transitions and animations.
- JavaScript syntax checks and the data validator pass.
- Latest complete implementation checkpoint: `26158c8 feat(reading): render Full Test questions`.

## Work left for P3
- No P3 implementation work remains. Keep scoring, review/results, and progress integration out of scope.

## Issues found during recovery
- The initial implementation used incorrect question field names and assumed `passage.questions`; the corrected renderers now use `passage.groups` and the real data fields.
