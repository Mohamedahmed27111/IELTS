// ===== READING.JS - Reading Practice Module =====

class ReadingModule {
    constructor() {
        this.currentPassage = null;
        this.userAnswers = {};
        this.timer = null;
        this.timeRemaining = 0;
        this.readingMode = 'select';
    }

    init() {
        this.displayPassageList();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Reading mode switching
        document.querySelectorAll('.reading-mode-selector .mode-btn').forEach(btn => {
            btn.removeEventListener('click', this.handleReadingModeSwitch);
            btn.addEventListener('click', (e) => this.handleReadingModeSwitch.call(this, e));
        });
    }

    handleReadingModeSwitch(e) {
        this.readingMode = e.currentTarget.dataset.readingMode;

        document.querySelectorAll('.reading-mode-selector .mode-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        e.currentTarget.classList.add('active');
    }

    displayPassageList() {
        const container = document.getElementById('passageList');
        container.innerHTML = '';

        app.readingData.forEach(passage => {
            const card = document.createElement('div');
            card.className = 'passage-card';
            card.innerHTML = `
                <h4>${passage.title}</h4>
                <div class="passage-meta">
                    <span class="difficulty">${passage.difficulty}</span>
                    <span>⏱️ ${passage.readingTime} min</span>
                </div>
            `;
            card.tabIndex = 0;
            card.setAttribute('role', 'button');
            card.addEventListener('click', () => this.startPractice(passage.id));
            card.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    this.startPractice(passage.id);
                }
            });
            container.appendChild(card);
        });
    }

    startPractice(passageId) {
        this.currentPassage = app.readingData.find(p => p.id === passageId);
        if (!this.currentPassage) return;

        // Hide selection, show practice
        document.getElementById('passageSelect').classList.add('hidden');
        document.getElementById('readingPractice').classList.remove('hidden');
        document.getElementById('readingResults').classList.add('hidden');

        // Display passage info
        document.getElementById('readingTitle').textContent = this.currentPassage.title;
        document.getElementById('readingDifficulty').textContent = this.currentPassage.difficulty;

        // Display passage
        document.getElementById('passageText').innerHTML = this.escapeHtml(this.currentPassage.passage);

        // Display questions
        this.displayQuestions();

        // Setup highlight feature
        this.setupHighlighting();

        // Start timer
        this.timeRemaining = parseInt(this.currentPassage.readingTime) * 60;
        this.startTimer();

        // Clear previous answers
        this.userAnswers = {};

        // Setup submit button
        document.getElementById('submitReadingBtn').onclick = () => this.submitAnswers();
        document.getElementById('retryReadingBtn').onclick = () => {
            document.getElementById('passageSelect').classList.remove('hidden');
            document.getElementById('readingPractice').classList.add('hidden');
            this.stopTimer();
        };
    }

    displayQuestions() {
        const container = document.getElementById('questionsContainer');
        container.innerHTML = '';

        this.currentPassage.questions.forEach((question, index) => {
            const questionDiv = document.createElement('div');
            questionDiv.className = 'question-item';
            questionDiv.id = `question-${index}`;

            let questionHTML = `<div class="question-text">${index + 1}. ${question.question}</div>`;

            if (question.questionType === 'trueOrFalse') {
                questionHTML += `
                    <div class="question-options">
                        <label class="option-label">
                            <input type="radio" name="question-${index}" value="true">
                            <span class="option-text">True</span>
                        </label>
                        <label class="option-label">
                            <input type="radio" name="question-${index}" value="false">
                            <span class="option-text">False</span>
                        </label>
                        <label class="option-label">
                            <input type="radio" name="question-${index}" value="ng">
                            <span class="option-text">Not Given</span>
                        </label>
                    </div>
                `;
            } else if (question.questionType === 'multipleChoice') {
                questionHTML += '<div class="question-options">';
                question.options.forEach((option, optIndex) => {
                    questionHTML += `
                        <label class="option-label">
                            <input type="radio" name="question-${index}" value="${optIndex}">
                            <span class="option-text">${option}</span>
                        </label>
                    `;
                });
                questionHTML += '</div>';
            } else if (question.questionType === 'shortAnswer') {
                questionHTML += `
                    <input type="text" class="question-input" data-question-id="${index}" placeholder="Enter your answer...">
                `;
            }

            questionDiv.innerHTML = questionHTML;

            // Add change listener to track answered questions
            const inputs = questionDiv.querySelectorAll('input');
            inputs.forEach(input => {
                input.addEventListener('change', () => {
                    this.userAnswers[index] = input.value;
                    questionDiv.classList.add('answered');
                });
            });

            container.appendChild(questionDiv);
        });
    }

    setupHighlighting() {
        const text = document.getElementById('passageText');
        text.addEventListener('mouseup', () => {
            const selection = window.getSelection();
            if (selection.toString().length > 0) {
                this.highlightSelection();
            }
        });

        document.getElementById('clearHighlightBtn').onclick = () => {
            const spans = text.querySelectorAll('.highlighted');
            spans.forEach(span => {
                const parent = span.parentNode;
                while (span.firstChild) {
                    parent.insertBefore(span.firstChild, span);
                }
                parent.removeChild(span);
            });
        };
    }

    highlightSelection() {
        const selection = window.getSelection();
        if (selection.rangeCount === 0) return;

        const range = selection.getRangeAt(0);
        const span = document.createElement('span');
        span.className = 'highlighted';
        span.onclick = (e) => {
            e.stopPropagation();
            const parent = span.parentNode;
            while (span.firstChild) {
                parent.insertBefore(span.firstChild, span);
            }
            parent.removeChild(span);
        };

        try {
            range.surroundContents(span);
        } catch (e) {
            // Handle complex selections
            span.appendChild(range.extractContents());
            range.insertNode(span);
        }

        selection.removeAllRanges();
    }

    startTimer() {
        const timerDisplay = document.getElementById('timer');

        this.timer = setInterval(() => {
            this.timeRemaining--;

            const minutes = Math.floor(this.timeRemaining / 60);
            const seconds = this.timeRemaining % 60;
            timerDisplay.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

            if (this.timeRemaining <= 0) {
                this.stopTimer();
                this.submitAnswers();
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }

    submitAnswers() {
        this.stopTimer();

        let correctCount = 0;
        const results = [];

        this.currentPassage.questions.forEach((question, index) => {
            const userAnswer = this.userAnswers[index];
            let isCorrect = false;

            if (question.questionType === 'shortAnswer') {
                isCorrect = userAnswer && userAnswer.toLowerCase().trim() === question.answer.toLowerCase().trim();
            } else {
                isCorrect = userAnswer && userAnswer.toString() === question.answer.toString();
            }

            if (isCorrect) correctCount++;

            results.push({
                question: question.question,
                userAnswer: userAnswer || 'Not answered',
                correctAnswer: question.answer,
                isCorrect: isCorrect,
                explanation: question.explanation
            });
        });

        this.displayResults(correctCount, results);
        app.markReadingCompleted(this.currentPassage.id);
        app.addPoints(correctCount * 5);
    }

    displayResults(correctCount, results) {
        document.getElementById('readingPractice').style.display = 'grid';
        document.getElementById('readingResults').classList.remove('hidden');

        const total = this.currentPassage.questions.length;
        const percentage = Math.round((correctCount / total) * 100);

        document.getElementById('resultScore').textContent = `${correctCount}/${total}`;
        document.getElementById('resultPercentage').textContent = `${percentage}%`;

        const reviewContainer = document.getElementById('answersReview');
        reviewContainer.innerHTML = '';

        results.forEach((result, index) => {
            const reviewDiv = document.createElement('div');
            reviewDiv.className = `answer-review ${result.isCorrect ? 'correct' : 'incorrect'}`;
            reviewDiv.innerHTML = `
                <div class="answer-question">${index + 1}. ${result.question}</div>
                <div class="answer-details">
                    <strong>Your answer:</strong> ${result.userAnswer}<br>
                    ${!result.isCorrect ? `<strong>Correct answer:</strong> ${result.correctAnswer}<br>` : ''}
                    <em>${result.explanation}</em>
                </div>
            `;
            reviewContainer.appendChild(reviewDiv);
        });
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML.replace(/\n/g, '<br>');
    }
}

// Initialize reading module
window.readingModule = new ReadingModule();