# IELTS Master

A lightweight static web app for practicing IELTS vocabulary and reading skills.

## Features

- Vocabulary study cards with topic and level filters
- Quiz mode for vocabulary practice
- Reading passage selection and timed practice
- Multiple question types: true/false, multiple choice, and short answer
- Progress tracking with local storage
- Achievement badges and score tracking

## Project Structure

- `index.html` — app layout and sections
- `css/style.css` — styling
- `js/app.js` — main app state and progress logic
- `js/vocabulary.js` — vocabulary module
- `js/reading.js` — reading practice module
- `data/vocabulary.json` — vocabulary dataset
- `data/reading.json` — reading passages and questions

## Run Locally

Because this is a static front-end project, you can open it directly in a browser or serve it locally.

### Option 1: Open directly

- Open `index.html` in your browser.

### Option 2: Use a local web server

From the project root, run:

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## Notes

- User progress is saved in the browser using `localStorage`.
- This project does not require a backend or database.
- Data is stored as JSON files in the `data/` folder.

## Future Improvements

- Add speaking and writing modules
- Add more IELTS passages and question sets
- Add export/import for progress data
- Improve accessibility and mobile responsiveness
- Add authentication for multi-device progress tracking
