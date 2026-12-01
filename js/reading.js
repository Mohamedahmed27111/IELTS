class ReadingModule {
    constructor() {
        this.initialized = false;
        this.mode = 'practice'; // 'practice' or 'fulltest'
        this.currentPassage = null;
        this.currentIndex = 0;
        this.topic = '';
        this.difficulty = 'both';
        this.answers = {};
        this.selfMarks = {};
        this.submitted = false;
        this.timer = null;
        this.timeRemaining = 0;
        this.highlights = new Set();
        this.mobilePane = 'passage';
    }

    init() {
        this.container = document.getElementById('readingContent');
        if (!this.container) return;
        if (!this.initialized) {
            this.renderShell();
            this.bindEvents();
            this.initialized = true;
        }
        this.renderList();
        document.getElementById('passageCount').textContent = app.readingData.length;
    }

    onActivate() {
        if (this.currentPassage && !this.submitted) this.updateTimerDisplay();
    }

    renderShell() {
        const topics = [...new Set(app.readingData.map(passage => passage.topic))];
        this.container.innerHTML = `
            <div class="reading-mode-switch">
                <button type="button" class="reading-mode-btn active" data-mode="practice" aria-pressed="true">Quick Practice</button>
                <button type="button" class="reading-mode-btn" data-mode="fulltest" aria-pressed="false">Full Test</button>
            </div>
            <div id="readingListView">
                <div class="reading-filters control-panel">
                    <label><span class="eyebrow">TOPIC</span><select id="readingTopic" class="field"><option value="">All topics</option>${topics.map(topic => `<option value="${this.escapeAttr(topic)}">${this.escape(topic)}</option>`).join('')}</select></label>
                    <label><span class="eyebrow">DIFFICULTY</span><select id="readingDifficultyFilter" class="field"><option value="both">Both levels</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label>
                    <p id="passageFilterCount" class="mono-counter"></p>
                </div>
                <div id="passageTiles" class="bento-grid passage-grid"></div>
            </div>
            <div id="readingFTView" hidden></div>
            <div id="readingPracticeView" hidden></div>
            <div id="readingResultsView" hidden></div>
        `;
    }

    bindEvents() {
        this.container.querySelectorAll('.reading-mode-btn').forEach(btn => {
            btn.addEventListener('click', () => this.setReadingMode(btn.dataset.mode));
        });
        this.container.querySelector('#readingTopic').addEventListener('change', event => {
            this.topic = event.target.value;
            this.renderList();
        });
        this.container.querySelector('#readingDifficultyFilter').addEventListener('change', event => {
            this.difficulty = event.target.value;
            this.renderList();
        });
        this.container.addEventListener('click', event => this.handleClick(event));
        this.container.addEventListener('input', event => this.handleInput(event));
        this.container.addEventListener('change', event => this.handleInput(event));
        this.container.addEventListener('mouseup', event => this.offerHighlight(event));
        document.addEventListener('selectionchange', () => this.updateHighlightButton());
    }

    setReadingMode(mode) {
        this.mode = mode;
        document.querySelector('.app-shell').classList.remove('reading-session-active');
        this.container.querySelectorAll('.reading-mode-btn').forEach(btn => {
            const active = btn.dataset.mode === mode;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', String(active));
        });
        if (mode === 'practice') {
            this.container.querySelector('#readingListView').hidden = false;
            this.container.querySelector('#readingFTView').hidden = true;
            this.container.querySelector('#readingPracticeView').hidden = true;
            this.container.querySelector('#readingResultsView').hidden = true;
            this.renderList();
        } else if (mode === 'fulltest') {
            this.container.querySelector('#readingListView').hidden = true;
            this.container.querySelector('#readingFTView').hidden = false;
            this.container.querySelector('#readingPracticeView').hidden = true;
            this.container.querySelector('#readingResultsView').hidden = true;
            this.stopTimer();
            if (window.readingTestModule) {
                window.readingTestModule.init();
            }
        }
    }

    renderList() {
        const filtered = app.readingData.filter(passage =>
            (!this.topic || passage.topic === this.topic) &&
            (this.difficulty === 'both' || passage.difficulty === this.difficulty)
        );
        this.container.querySelector('#passageFilterCount').textContent = `${filtered.length} / ${app.readingData.length} passages`;
        this.container.querySelector('#passageTiles').innerHTML = filtered.map(passage => {
            const index = app.readingData.indexOf(passage);
            return `
                <button type="button" class="passage-tile tile" style="--tile-color:${this.color(passage.topic)};--card-turn:${index % 2 ? '1deg' : '-1deg'}" data-open-passage="${this.escapeAttr(passage.id)}">
                    <span class="chip" style="--chip-color:${this.color(passage.topic)}">${this.escape(passage.topic)}</span>
                    <span class="tag">${this.escape(passage.difficulty)}</span>
                    <h2>${this.escape(passage.title)}</h2>
                    <span class="passage-tile-meta"><span>${this.escape(passage.readingTime)} min</span><span>${passage.questions.length} questions</span></span>
                    <span class="passage-open">Start practice →</span>
                </button>`;
        }).join('') || '<div class="empty-state"><h2>No passages match those filters.</h2></div>';
    }

    startPractice(passageId) {
        const index = app.readingData.findIndex(passage => String(passage.id) === String(passageId));
        if (index < 0) return;
        this.stopTimer();
        this.currentIndex = index;
        this.currentPassage = app.readingData[index];
        this.answers = {};
        this.selfMarks = {};
        this.submitted = false;
        this.highlights.clear();
        this.mobilePane = 'passage';
        document.querySelector('.app-shell').classList.add('reading-session-active');
        this.container.querySelector('#readingListView').hidden = true;
        this.container.querySelector('#readingResultsView').hidden = true;
        const practice = this.container.querySelector('#readingPracticeView');
        practice.hidden = false;
        this.renderPractice();
        window.scrollTo({ top: 0, behavior: 'auto' });
        this.startTimer();
    }

    renderPractice() {
        const passage = this.currentPassage;
        const practice = this.container.querySelector('#readingPracticeView');
        practice.innerHTML = `
            <header class="practice-heading">
                <button class="action-button back-button" type="button" data-reading-action="list">← All passages</button>
                <div><p class="eyebrow">${this.escape(passage.topic)} · ${this.escape(passage.difficulty)}</p><h2>${this.escape(passage.title)}</h2></div>
                <div class="reading-timer"><span class="eyebrow">TIME LEFT</span><strong id="readingTimer" class="timer-display"></strong></div>
            </header>
            <p id="timeExpiredBanner" class="notice" hidden>Time is up. You can still answer and submit your questions.</p>
            <div class="mobile-reading-tabs segmented" role="tablist" aria-label="Reading practice view">
                <button type="button" role="tab" data-pane="passage" aria-selected="true">Passage</button>
                <button type="button" role="tab" data-pane="questions" aria-selected="false">Questions</button>
            </div>
            <div class="practice-layout">
                <article class="passage-pane" data-practice-pane="passage" aria-label="Reading passage">
                    <div class="passage-prose" id="passageProse">${passage.passage.split(/\n\n/).map(paragraph => `<p>${this.escape(paragraph).replace(/\n/g, '<br>')}</p>`).join('')}</div>
                    <div class="highlight-tools"><button class="action-button" type="button" data-reading-action="clear-highlights">Clear highlights</button></div>
                </article>
                <section class="questions-pane mobile-hidden" data-practice-pane="questions" aria-label="Questions">
                    <div class="questions-scroll">
                        <div class="questions-head"><h3>Questions</h3><span class="mono-counter">${passage.questions.length} total</span></div>
                        <nav class="question-nav" aria-label="Jump to question">${passage.questions.map((question, index) => `<button type="button" class="question-nav-button" data-jump-question="${index}" aria-label="Go to question ${index + 1}">${index + 1}</button>`).join('')}</nav>
                        <div class="question-list">${passage.questions.map((question, index) => this.renderQuestion(question, index)).join('')}</div>
                    </div>
                    <div class="submit-row"><p class="submit-hint" id="submitHint"></p><button class="action-button primary submit-reading" type="button" data-reading-action="submit">${this.submitted ? 'Show results' : 'Submit answers'}</button></div>
                </section>
            </div>`;
        this.updateTimerDisplay();
        this.updateQuestionStates();
        this.setMobilePane(this.mobilePane);
        this.attachHighlightButton();
    }

    renderQuestion(question, index) {
        const id = String(question.id);
        const answer = this.answers[id];
        let body = '';
        if (question.questionType === 'trueOrFalse') {
            body = `<div class="question-choice-row">${[['true', 'TRUE'], ['false', 'FALSE']].map(([value, label]) => `<button type="button" class="question-choice ${String(answer) === value ? 'selected' : ''}" data-question="${this.escapeAttr(id)}" data-value="${value}" ${this.submitted ? 'disabled' : ''}>${label}</button>`).join('')}</div>`;
        } else if (question.questionType === 'multipleChoice') {
            body = `<div class="reading-option-list">${question.options.map((option, optionIndex) => `<button type="button" class="reading-option ${Number(answer) === optionIndex ? 'selected' : ''}" data-question="${this.escapeAttr(id)}" data-value="${optionIndex}" ${this.submitted ? 'disabled' : ''}><kbd>${String.fromCharCode(65 + optionIndex)}</kbd><span>${this.escape(option)}</span></button>`).join('')}</div>`;
        } else if (question.questionType === 'shortAnswer') {
            body = `<label class="short-answer-label"><span class="sr-only">Your answer to question ${index + 1}</span><input class="field short-answer-input" data-short-answer="${this.escapeAttr(id)}" type="text" value="${this.escapeAttr(answer || '')}" placeholder="Write a short answer..." ${this.submitted ? 'disabled' : ''}></label>
                ${this.submitted ? `<div class="model-answer"><p class="eyebrow">MODEL ANSWER</p><p>${this.escape(question.answer)}</p><div class="self-mark" role="group" aria-label="Mark your answer">${[['correct', 'I got it'], ['wrong', 'I missed it']].map(([value, label]) => `<button type="button" class="self-mark-button ${this.selfMarks[id] === value ? 'selected' : ''}" data-self-mark="${this.escapeAttr(id)}" data-mark="${value}">${label}</button>`).join('')}</div></div>` : ''}`;
        }
        return `<article class="question-card brutal-card" id="reading-question-${index}" data-question-index="${index}" data-question-type="${question.questionType}">
            <div class="question-card-heading"><span class="question-number">${String(index + 1).padStart(2, '0')}</span><span class="tag">${this.questionTypeLabel(question.questionType)}</span></div>
            <h4>${this.escape(question.question)}</h4>${body}
            ${this.submitted ? `<div class="question-explanation"><p><strong>Explanation</strong></p><p>${this.escape(question.explanation)}</p></div>` : ''}
        </article>`;
    }

    handleClick(event) {
        const highlight = event.target.closest('.passage-highlight');
        if (highlight) {
            highlight.replaceWith(document.createTextNode(highlight.textContent));
            return;
        }
        const button = event.target.closest('button');
        if (!button) return;
        if (button.dataset.openPassage) this.startPractice(button.dataset.openPassage);
        else if (button.dataset.question) {
            this.answers[button.dataset.question] = button.dataset.value;
            this.renderPractice();
        } else if (button.dataset.selfMark) {
            this.selfMarks[button.dataset.selfMark] = button.dataset.mark;
            this.renderPractice();
        } else if (button.dataset.jumpQuestion !== undefined) {
            this.container.querySelector(`#reading-question-${button.dataset.jumpQuestion}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (button.dataset.pane) {
            this.setMobilePane(button.dataset.pane);
        } else if (button.dataset.readingAction === 'submit') {
            if (!this.submitted) {
                this.submitted = true;
                this.renderPractice();
                if (!this.currentPassage.questions.some(question => question.questionType === 'shortAnswer')) this.finishResults();
            } else if (this.allShortAnswersMarked()) {
                this.finishResults();
            }
        } else if (button.dataset.readingAction === 'list') {
            this.stopTimer();
            document.querySelector('.app-shell').classList.remove('reading-session-active');
            this.container.querySelector('#readingPracticeView').hidden = true;
            this.container.querySelector('#readingListView').hidden = false;
            window.scrollTo({ top: 0, behavior: 'auto' });
        } else if (button.dataset.readingAction === 'clear-highlights') {
            this.highlights.clear();
            this.renderPractice();
        } else if (button.dataset.resultAction === 'retry') {
            this.startPractice(this.currentPassage.id);
        } else if (button.dataset.resultAction === 'next') {
            this.startPractice(app.readingData[(this.currentIndex + 1) % app.readingData.length].id);
        } else if (button.dataset.resultAction === 'list') {
            this.container.querySelector('#readingResultsView').hidden = true;
            this.container.querySelector('#readingListView').hidden = false;
        }
    }

    handleInput(event) {
        const input = event.target.closest('[data-short-answer]');
        if (!input || this.submitted) return;
        this.answers[input.dataset.shortAnswer] = input.value;
        this.updateQuestionStates();
    }

    updateQuestionStates() {
        if (!this.currentPassage || !this.container.querySelector('#readingPracticeView')) return;
        this.currentPassage.questions.forEach((question, index) => {
            const id = String(question.id);
            const button = this.container.querySelector(`[data-jump-question="${index}"]`);
            const card = this.container.querySelector(`#reading-question-${index}`);
            const hasAnswer = this.answers[id] !== undefined && String(this.answers[id]).trim() !== '';
            const status = this.submitted ? (this.isCorrect(question) ? 'correct' : this.isWrong(question) ? 'wrong' : '') : hasAnswer ? 'answered' : '';
            button.className = `question-nav-button ${status}`;
            card?.classList.toggle('has-answer', hasAnswer);
        });
    }

    isCorrect(question) {
        const answer = this.answers[String(question.id)];
        if (question.questionType === 'trueOrFalse') return String(answer) === String(question.answer);
        if (question.questionType === 'multipleChoice') return Number(answer) === question.correctOption;
        return this.selfMarks[String(question.id)] === 'correct';
    }

    isWrong(question) {
        const answer = this.answers[String(question.id)];
        if (question.questionType === 'shortAnswer') return this.selfMarks[String(question.id)] === 'wrong';
        return answer !== undefined && answer !== '' && !this.isCorrect(question);
    }

    allShortAnswersMarked() {
        return this.currentPassage.questions.filter(question => question.questionType === 'shortAnswer')
            .every(question => this.selfMarks[String(question.id)]);
    }

    finishResults() {
        if (!this.allShortAnswersMarked()) {
            const hint = this.container.querySelector('#submitHint');
            hint.textContent = 'Self-mark each short answer before viewing your results.';
            return;
        }
        this.stopTimer();
        document.querySelector('.app-shell').classList.remove('reading-session-active');
        const questions = this.currentPassage.questions;
        const score = questions.filter(question => this.isCorrect(question)).length;
        app.markReadingCompleted(this.currentPassage.id, score, questions.length);
        const results = this.container.querySelector('#readingResultsView');
        results.hidden = false;
        this.container.querySelector('#readingPracticeView').hidden = true;
        results.innerHTML = `
            <section class="results-banner brutal-card">
                <span class="stamp">${score === questions.length ? 'Excellent' : 'Practice complete'}</span>
                <p class="eyebrow">YOUR RESULT</p><h2>${score}<span> / ${questions.length}</span></h2>
                <p>${this.escape(this.currentPassage.title)}</p>
                <div class="results-actions"><button class="action-button" type="button" data-result-action="retry">Retry</button><button class="action-button primary" type="button" data-result-action="next">Next passage →</button><button class="action-button" type="button" data-result-action="list">All passages</button></div>
            </section>
            <h3 class="review-heading">Answer review</h3>
            <div class="answer-review-list">${questions.map((question, index) => `
                <article class="review-card brutal-card ${this.isCorrect(question) ? 'review-correct' : 'review-wrong'}">
                    <div class="question-card-heading"><span class="question-number">${String(index + 1).padStart(2, '0')}</span><span class="tag">${this.isCorrect(question) ? 'Correct' : 'Review'}</span></div>
                    <h4>${this.escape(question.question)}</h4>
                    <p><strong>Your answer:</strong> ${this.escape(this.formatAnswer(question, this.answers[String(question.id)]))}</p>
                    <p><strong>Correct answer:</strong> ${this.escape(this.formatCorrectAnswer(question))}</p>
                    <p><strong>Explanation:</strong> ${this.escape(question.explanation)}</p>
                </article>`).join('')}</div>`;
    }

    formatAnswer(question, answer) {
        if (answer === undefined || answer === '') return 'No answer';
        if (question.questionType === 'trueOrFalse') return String(answer).toUpperCase();
        if (question.questionType === 'multipleChoice') return question.options[Number(answer)] || 'No answer';
        const mark = this.selfMarks[String(question.id)];
        return `${answer}${mark ? ` (${mark === 'correct' ? 'self-marked correct' : 'self-marked incorrect'})` : ''}`;
    }

    formatCorrectAnswer(question) {
        if (question.questionType === 'trueOrFalse') return question.answer ? 'TRUE' : 'FALSE';
        if (question.questionType === 'multipleChoice') return question.options[question.correctOption] || '';
        return question.answer;
    }

    startTimer() {
        const minutes = Number.parseInt(this.currentPassage.readingTime, 10);
        this.timeRemaining = Math.max(0, (Number.isFinite(minutes) ? minutes : 0) * 60);
        this.updateTimerDisplay();
        this.timer = window.setInterval(() => {
            if (this.timeRemaining > 0) this.timeRemaining--;
            this.updateTimerDisplay();
            if (this.timeRemaining === 0) {
                this.stopTimer();
                const banner = this.container.querySelector('#timeExpiredBanner');
                if (banner) banner.hidden = false;
            }
        }, 1000);
    }

    updateTimerDisplay() {
        const display = this.container?.querySelector('#readingTimer');
        if (!display) return;
        const minutes = Math.floor(this.timeRemaining / 60);
        const seconds = this.timeRemaining % 60;
        display.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        display.classList.toggle('timer-amber', this.timeRemaining <= 300 && this.timeRemaining > 60);
        display.classList.toggle('timer-red', this.timeRemaining <= 60);
    }

    offerHighlight(event) {
        if (!event.target.closest('#passageProse')) return;
        const selection = window.getSelection();
        if (!selection || !selection.toString().trim()) return;
        this.showHighlightButton(selection.getRangeAt(0).getBoundingClientRect());
    }

    attachHighlightButton() {
        this.highlightButton?.remove();
        this.highlightButton = document.createElement('button');
        this.highlightButton.className = 'action-button floating-highlight';
        this.highlightButton.type = 'button';
        this.highlightButton.textContent = 'Highlight';
        this.highlightButton.setAttribute('aria-label', 'Highlight selected passage text');
        this.highlightButton.hidden = true;
        this.highlightButton.addEventListener('click', () => this.highlightSelection());
        document.body.appendChild(this.highlightButton);
    }

    updateHighlightButton() {
        const selection = window.getSelection();
        if (!this.highlightButton || !selection || !selection.toString().trim()) return;
        if (!selection.anchorNode || !this.container.querySelector('#passageProse')?.contains(selection.anchorNode)) return;
        this.showHighlightButton(selection.getRangeAt(0).getBoundingClientRect());
    }

    showHighlightButton(rect) {
        if (!this.highlightButton) return;
        this.highlightButton.hidden = false;
        this.highlightButton.style.left = `${Math.max(8, rect.left + rect.width / 2 - 45)}px`;
        this.highlightButton.style.top = `${Math.max(8, rect.top - 52)}px`;
    }

    highlightSelection() {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0 || !selection.toString().trim()) return;
        const range = selection.getRangeAt(0);
        if (!this.container.querySelector('#passageProse')?.contains(range.commonAncestorContainer)) return;
        const mark = document.createElement('mark');
        mark.className = 'passage-highlight';
        try {
            range.surroundContents(mark);
        } catch (error) {
            mark.appendChild(range.extractContents());
            range.insertNode(mark);
        }
        selection.removeAllRanges();
        this.highlightButton.hidden = true;
    }

    setMobilePane(pane) {
        this.mobilePane = pane;
        this.container.querySelectorAll('[data-practice-pane]').forEach(element => element.classList.toggle('mobile-hidden', element.dataset.practicePane !== pane));
        this.container.querySelectorAll('[data-pane]').forEach(button => button.setAttribute('aria-selected', String(button.dataset.pane === pane)));
    }

    questionTypeLabel(type) {
        return ({ trueOrFalse: 'TRUE / FALSE', multipleChoice: 'MULTIPLE CHOICE', shortAnswer: 'SHORT ANSWER' })[type] || type;
    }

    stopTimer() { if (this.timer) window.clearInterval(this.timer); this.timer = null; }
    color(topic) { return window.TOPIC_COLORS[topic] || '#FFFFFF'; }
    escape(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]); }
    escapeAttr(value) { return this.escape(value); }
}

window.readingModule = new ReadingModule();
