# IELTS Studio

A light-only, static IELTS practice app built with HTML, CSS, and vanilla JavaScript. No build step or dependencies are required.

## Features

- **Vocabulary:** Search the vocabulary deck, filter by the data's topics and level, browse flip cards, practice keyboard-controlled flashcards, and take four-option English-to-Arabic quizzes.
- **Reading:** Explore the passage library, filter by topic and difficulty, practice with a countdown timer, highlight passage text, and review scored answers. Short answers are self-marked.
- **Progress:** Track known words by topic, study streaks, completed passages, and best passage scores. Progress is stored locally in the browser.
- **Responsive layout:** Desktop sidebar and split reading practice; mobile bottom navigation and passage/questions tabs.

## Run locally

Serve the repository root over HTTP so the browser can fetch the JSON data:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Project structure

- `index.html` — app shell and navigation
- `css/style.css` — design tokens, responsive layout, and component styles
- `js/app.js` — shared data loading, navigation, and progress persistence
- `js/vocabulary.js` — vocabulary filters and study modes
- `js/reading.js` — passage practice, timer, questions, and results
- `js/progress.js` — progress dashboard
- `data/vocabulary.json` — vocabulary records
- `data/reading.json` — reading passages and questions

Both JSON datasets are loaded together at app startup. Progress stays in this browser's `localStorage`; clearing browser storage or using another browser/device will not carry it over.
