class ReadingTestModule {
    constructor() {
        this.initialized = false;
        this.currentTest = null;
        this.currentPassageIndex = 0;
        this.answers = {};
        this.flags = new Set();
        this.notes = {};
        this.highlights = {};
        this.timeRemaining = 0;
        this.deadline = 0;
        this.timerInterval = null;
        this.attemptKey = 'ieltsReadingAttempt:v1';
        this.mobilePane = 'passage';
        this.submitted = false;
        this.storageWarningShown = false;
    }

    async init() {
        this.container = document.getElementById('readingFTView');
        if (!this.container || this.initialized) return;

        await app.loadReadingTests();
        this.bindEvents();
        this.initialized = true;
        if (!app.readingTestsData || app.readingTestsData.length === 0) {
            const message = app.readingTestsError
                ? 'Full tests could not be loaded. Please refresh or check your connection.'
                : 'No full tests are available yet.';
            this.container.innerHTML = `<div class="empty-state" role="status"><h2>${message}</h2></div>`;
            return;
        }

        this.renderTestList();
    }

    bindEvents() {
        if (this.eventsBound) return;
        this.eventsBound = true;

        this.container.addEventListener('click', event => {
            const target = event.target.closest('button, [data-highlight-index]');
            if (!target || !this.container.contains(target)) return;

            if (target.hasAttribute('data-resume')) {
                const attempt = this.readSavedAttempt();
                if (attempt) this.resumeTest(attempt);
            } else if (target.hasAttribute('data-fresh')) {
                this.removeSavedAttempt();
                this.renderTestList();
            } else if (target.dataset.startTest) {
                const attempt = this.readSavedAttempt();
                if (attempt && attempt.testId === target.dataset.startTest) {
                    this.resumeTest(attempt);
                } else {
                    this.startTest(target.dataset.startTest);
                }
            } else if (target.dataset.passageTab !== undefined) {
                this.switchPassage(Number(target.dataset.passageTab));
            } else if (target.dataset.mobileTab) {
                this.setMobilePane(target.dataset.mobileTab);
            } else if (target.dataset.answerChoice) {
                const questionNumber = Number(target.dataset.answerChoice);
                this.answers[questionNumber] = target.dataset.value;
                this.container.querySelectorAll(`[data-answer-choice="${questionNumber}"]`).forEach(button => {
                    const selected = button.dataset.value === target.dataset.value;
                    button.classList.toggle('selected', selected);
                    button.setAttribute('aria-pressed', String(selected));
                });
                this.refreshNavigator();
                this.autosave();
            } else if (target.dataset.flag !== undefined) {
                this.toggleFlag(Number(target.dataset.flag));
            } else if (target.dataset.jump !== undefined) {
                this.jumpToQuestion(Number(target.dataset.jump));
            } else if (target.dataset.submit !== undefined) {
                this.submitTest();
            } else if (target.dataset.highlightIndex !== undefined) {
                this.removeHighlight(Number(target.dataset.highlightIndex));
            } else if (target.dataset.highlightAction === 'add') {
                this.addHighlight();
            }
        });

        this.container.addEventListener('input', event => {
            const target = event.target;
            if (target.matches('[data-answer]')) {
                this.setAnswer(Number(target.dataset.answer), target.value);
                this.updateWordCount(target);
                this.updateHeadingWarnings();
            } else if (target.matches('[data-notes]')) {
                this.notes[target.dataset.notes] = target.value;
            } else {
                return;
            }
            this.refreshNavigator();
            this.autosave();
        });

        this.container.addEventListener('change', event => {
            const target = event.target;
            if (target.matches('select[data-answer], input[type="radio"][data-answer]')) {
                this.setAnswer(Number(target.dataset.answer), target.value);
                this.refreshNavigator();
                this.updateHeadingWarnings();
                this.autosave();
            }
        });

        this.container.addEventListener('mouseup', event => {
            if (event.target.closest('.ft-passage-text')) this.offerHighlight();
        });
    }

    renderTestList() {
        this.stopTimer();
        document.querySelector('.app-shell').classList.remove('reading-session-active');
        this.currentTest = null;
        const savedAttempt = this.readSavedAttempt();
        const testsHTML = app.readingTestsData.map(test => {
            const questionCount = this.countQuestions(test);
            const canResume = savedAttempt && savedAttempt.testId === test.id;
            return `
                <article class="ft-test-card">
                    <div class="ft-test-header">
                        <h2 class="ft-test-title">${this.escape(test.title)}</h2>
                    </div>
                    <div class="ft-test-meta">
                        <span>${test.passages.length} passages</span>
                        <span>${questionCount} questions</span>
                        <span>${this.escape(test.timeLimitMinutes)} min</span>
                    </div>
                    <button class="action-button primary ft-start-btn" type="button" data-start-test="${this.escapeAttr(test.id)}">
                        ${canResume ? 'Resume' : 'Start'}
                    </button>
                </article>
            `;
        }).join('');

        const resumeHTML = savedAttempt ? `
            <div class="ft-resume-banner" role="status">
                <p>Unfinished test: <strong>${this.escape(this.getTest(savedAttempt.testId)?.title || '')}</strong>
                    — ${Math.ceil(savedAttempt.timeRemaining / 60)} minutes remaining.</p>
                <div class="ft-resume-actions">
                    <button type="button" class="ft-resume-btn" data-resume>Resume test</button>
                    <button type="button" class="ft-fresh-btn" data-fresh>Discard attempt</button>
                </div>
            </div>
        ` : '';
        this.container.innerHTML = `${resumeHTML}<div class="ft-test-list">${testsHTML}</div>`;
    }

    startTest(testId) {
        const test = this.getTest(testId);
        if (!test) return;

        this.removeSavedAttempt();
        this.currentTest = test;
        this.currentPassageIndex = 0;
        this.answers = {};
        this.flags = new Set();
        this.notes = {};
        this.highlights = {};
        this.timeRemaining = Number(test.timeLimitMinutes) * 60;
        this.deadline = Date.now() + this.timeRemaining * 1000;
        this.mobilePane = 'passage';
        document.querySelector('.app-shell').classList.add('reading-session-active');
        this.submitted = false;
        this.submittedMessage = '';
        this.renderExamScreen();
        window.scrollTo({ top: 0, behavior: 'auto' });
        this.startTimer();
        this.autosave();
    }

    resumeTest(attempt) {
        const test = this.getTest(attempt.testId);
        if (!test) {
            this.removeSavedAttempt();
            this.renderTestList();
            return;
        }

        const savedAt = Number(attempt.savedAt);
        const elapsed = Number.isFinite(savedAt) && savedAt > 0
            ? Math.max(0, Math.floor((Date.now() - savedAt) / 1000))
            : 0;
        this.currentTest = test;
        this.currentPassageIndex = Math.min(
            Math.max(0, Number(attempt.passageIndex) || 0),
            test.passages.length - 1
        );
        this.answers = attempt.answers && typeof attempt.answers === 'object' && !Array.isArray(attempt.answers)
            ? attempt.answers
            : {};
        this.flags = new Set(Array.isArray(attempt.flags) ? attempt.flags.filter(Number.isInteger) : []);
        this.notes = attempt.notes && typeof attempt.notes === 'object' && !Array.isArray(attempt.notes)
            ? attempt.notes
            : {};
        this.highlights = attempt.highlights && typeof attempt.highlights === 'object' && !Array.isArray(attempt.highlights)
            ? attempt.highlights
            : {};
        this.timeRemaining = Math.max(0, Math.min(
            Number(test.timeLimitMinutes) * 60,
            Number(attempt.timeRemaining) - elapsed
        ));
        this.deadline = Date.now() + this.timeRemaining * 1000;
        this.mobilePane = 'passage';
        document.querySelector('.app-shell').classList.add('reading-session-active');
        this.submitted = false;
        this.submittedMessage = '';
        this.renderExamScreen();
        window.scrollTo({ top: 0, behavior: 'auto' });
        if (this.timeRemaining === 0) this.autoSubmitTest();
        else this.startTimer();
    }

    renderExamScreen() {
        if (!this.currentTest) return;
        document.querySelector('.app-shell').classList.add('reading-session-active');
        this.container.innerHTML = `
            <div class="ft-exam-screen">
                <header class="ft-top-bar">
                    <div class="ft-timer" data-timer role="timer" aria-label="Time remaining"></div>
                    <nav class="ft-passage-tabs" aria-label="Reading passages">
                        ${this.currentTest.passages.map((passage, index) => `
                            <button type="button" class="ft-passage-tab ${index === this.currentPassageIndex ? 'active' : ''}"
                                data-passage-tab="${index}" aria-pressed="${index === this.currentPassageIndex}">
                                Passage ${index + 1}
                            </button>
                        `).join('')}
                    </nav>
                    <button type="button" class="ft-submit-btn" data-submit ${this.submitted ? 'disabled' : ''}>Submit test</button>
                </header>
                ${this.submittedMessage ? `<p class="ft-submission-notice" role="status" aria-live="polite">${this.escape(this.submittedMessage)}</p>` : ''}
                <div class="ft-mobile-tab-btns" role="tablist" aria-label="Test content">
                    <button type="button" class="ft-mobile-tab-btn ${this.mobilePane === 'passage' ? 'active' : ''}"
                        data-mobile-tab="passage" role="tab" aria-selected="${this.mobilePane === 'passage'}">Passage</button>
                    <button type="button" class="ft-mobile-tab-btn ${this.mobilePane === 'questions' ? 'active' : ''}"
                        data-mobile-tab="questions" role="tab" aria-selected="${this.mobilePane === 'questions'}">Questions</button>
                </div>
                <div class="ft-split-view">
                    <section class="ft-passage-pane" aria-label="Reading passage">
                        ${this.renderPassage()}
                        ${this.renderNotes()}
                    </section>
                    <section class="ft-questions-pane" aria-label="Test questions">
                        ${this.renderQuestions()}
                        ${this.renderNavigator()}
                    </section>
                </div>
            </div>
        `;
        this.setMobilePane(this.mobilePane);
        this.updateTimer();
    }

    renderPassage() {
        const passage = this.currentTest.passages[this.currentPassageIndex];
        const highlights = this.highlights[this.currentPassageIndex] || [];
        return `
            <article class="ft-passage-content">
                <h2>${this.escape(passage.title)}</h2>
                <div class="ft-passage-text">
                    ${passage.paragraphs.map(paragraph => {
                        let text = this.escape(paragraph.text);
                        highlights.forEach((highlight, index) => {
                            if (highlight.paragraph !== paragraph.label || !highlight.text) return;
                            const escapedText = this.escape(highlight.text);
                            const matchIndex = text.indexOf(escapedText);
                            if (matchIndex < 0) return;
                            text = `${text.slice(0, matchIndex)}<mark data-highlight-index="${index}" title="Click to remove highlight">${escapedText}</mark>${text.slice(matchIndex + escapedText.length)}`;
                        });
                        return `<p><strong>${this.escape(paragraph.label)}.</strong> ${text}</p>`;
                    }).join('')}
                </div>
                <div class="ft-highlight-tools">
                    <button type="button" class="ft-highlight-btn" data-highlight-action="add" hidden>Highlight selection</button>
                </div>
            </article>
        `;
    }

    renderNotes() {
        const index = this.currentPassageIndex;
        return `
            <div class="ft-notes">
                <label for="ft-notes-${index}"><strong>Notes for Passage ${index + 1}</strong></label>
                <textarea id="ft-notes-${index}" data-notes="${index}" placeholder="Your notes for this passage..."
                    aria-label="Notes for Passage ${index + 1}">${this.escape(this.notes[index] || '')}</textarea>
            </div>
        `;
    }

    renderQuestions() {
        const passage = this.currentTest.passages[this.currentPassageIndex];
        return passage.groups.map(group => this.renderQuestionGroup(group)).join('');
    }

    renderQuestionGroup(group) {
        const renderer = {
            trueFalseNotGiven: this.renderTrueFalseNotGiven,
            matchingHeadings: this.renderMatchingHeadings,
            matchingInformation: this.renderMatchingInformation,
            sentenceCompletion: this.renderSentenceCompletion,
            summaryCompletion: this.renderSummaryCompletion,
            multipleChoice: this.renderMultipleChoice,
            shortAnswer: this.renderShortAnswer
        }[group.type];
        return renderer ? renderer.call(this, group) : '';
    }

    renderGroupHeader(group) {
        return `
            <header class="ft-group-instructions">
                <h3>Questions ${group.range[0]}–${group.range[1]}</h3>
                <p>${this.escape(group.instructions)}</p>
                ${group.wordLimit ? `<p class="ft-word-limit">Word limit: ${this.escape(group.wordLimit)}</p>` : ''}
            </header>
        `;
    }

    renderQuestionHeader(item) {
        return `
            <div class="ft-question-header">
                <span class="ft-question-number">Question ${item.number}</span>
                <button type="button" class="ft-flag-btn ${this.flags.has(item.number) ? 'flagged' : ''}"
                    data-flag="${item.number}" aria-pressed="${this.flags.has(item.number)}" ${this.submitted ? 'disabled' : ''}>
                    ${this.flags.has(item.number) ? 'Flagged for review' : 'Flag for review'}
                </button>
            </div>
        `;
    }

    renderItem(item, content) {
        return `<article class="ft-question-item" id="ft-question-${item.number}">
            ${this.renderQuestionHeader(item)}
            ${content}
        </article>`;
    }

    renderTrueFalseNotGiven(group) {
        return `<section class="ft-question-group">${this.renderGroupHeader(group)}
            ${group.items.map(item => this.renderItem(item, `
                <p class="ft-question-text">${this.escape(item.statement)}</p>
                <div class="ft-tfng-options" role="group" aria-label="Answer for question ${item.number}">
                    ${['TRUE', 'FALSE', 'NOT GIVEN'].map(value => `
                        <button type="button" class="ft-tfng-btn ${this.answers[item.number] === value ? 'selected' : ''}"
                            data-answer-choice="${item.number}" data-value="${value}"
                            aria-pressed="${this.answers[item.number] === value}" ${this.submitted ? 'disabled' : ''}>${value}</button>
                    `).join('')}
                </div>
            `)).join('')}
        </section>`;
    }

    renderMatchingHeadings(group) {
        return `<section class="ft-question-group">${this.renderGroupHeader(group)}
            <div class="ft-heading-list"><h4>List of Headings</h4>
                <ol>${group.headings.map(heading => `<li><strong>${this.escape(heading.id)}</strong> ${this.escape(heading.text)}</li>`).join('')}</ol>
            </div>
            ${group.items.map(item => this.renderItem(item, `
                <label class="ft-question-text" for="ft-answer-${item.number}">Paragraph ${this.escape(item.paragraph)}</label>
                <select id="ft-answer-${item.number}" class="ft-select" data-answer="${item.number}" aria-label="Heading for question ${item.number}" ${this.submitted ? 'disabled' : ''}>
                    <option value="">Select a heading</option>
                    ${group.headings.map(heading => `<option value="${this.escapeAttr(heading.id)}" ${this.answers[item.number] === heading.id ? 'selected' : ''}>
                        ${this.escape(heading.id)}. ${this.escape(heading.text)}
                    </option>`).join('')}
                </select>
                <p class="ft-heading-warning" data-heading-warning="${item.number}" role="status" ${this.isHeadingReused(item.number) ? '' : 'hidden'}>
                    This heading is also selected for another question.
                </p>
            `)).join('')}
        </section>`;
    }

    renderMatchingInformation(group) {
        const passage = this.currentTest.passages[this.currentPassageIndex];
        const letters = passage.paragraphs.map(paragraph => paragraph.label);
        return `<section class="ft-question-group">${this.renderGroupHeader(group)}
            ${group.items.map(item => this.renderItem(item, `
                <p class="ft-question-text">${this.escape(item.statement)}</p>
                <label class="sr-only" for="ft-answer-${item.number}">Paragraph for question ${item.number}</label>
                <select id="ft-answer-${item.number}" class="ft-select" data-answer="${item.number}" ${this.submitted ? 'disabled' : ''}>
                    <option value="">Select a paragraph</option>
                    ${letters.map(letter => `<option value="${letter}" ${this.answers[item.number] === letter ? 'selected' : ''}>${letter}</option>`).join('')}
                </select>
            `)).join('')}
        </section>`;
    }

    renderTextAnswer(item, prompt, wordLimit) {
        const value = this.answers[item.number] || '';
        const count = this.countWords(value);
        const max = this.parseWordLimit(wordLimit);
        return this.renderItem(item, `
            <label class="ft-question-text" for="ft-answer-${item.number}">${prompt}</label>
            <input id="ft-answer-${item.number}" type="text" class="ft-text-input" data-answer="${item.number}"
                value="${this.escapeAttr(value)}" placeholder="Your answer..." ${this.submitted ? 'disabled' : ''}>
            <p class="ft-word-count ${max && count > max ? 'over-limit' : ''}" data-word-count="${item.number}" aria-live="polite">
                ${count} ${count === 1 ? 'word' : 'words'}${max ? ` / ${max} max` : ''}
            </p>
        `);
    }

    renderSentenceCompletion(group) {
        return `<section class="ft-question-group">${this.renderGroupHeader(group)}
            ${group.items.map(item => this.renderTextAnswer(item, item.sentence, group.wordLimit)).join('')}
        </section>`;
    }

    renderSummaryCompletion(group) {
        let summary = this.escape(group.text);
        group.items.forEach(item => {
            const value = this.answers[item.number] || '';
            const count = this.countWords(value);
            const max = this.parseWordLimit(group.wordLimit);
            const questionHTML = `
                <span class="ft-summary-gap">
                    <span class="ft-summary-number">Q${item.number}</span>
                    <label class="sr-only" for="ft-answer-${item.number}">Answer for question ${item.number}</label>
                    <input id="ft-answer-${item.number}" type="text" class="ft-summary-input" data-answer="${item.number}"
                        value="${this.escapeAttr(value)}" ${this.submitted ? 'disabled' : ''}>
                    <span class="ft-word-count ${max && count > max ? 'over-limit' : ''}" data-word-count="${item.number}" aria-live="polite">
                        ${count}/${max || '∞'} words
                    </span>
                    ${this.renderFlagButton(item.number)}
                </span>`;
            summary = summary.replace(`[[${item.number}]]`, questionHTML);
        });
        return `<section class="ft-question-group">${this.renderGroupHeader(group)}
            ${group.summaryTitle ? `<h4 class="ft-summary-title">${this.escape(group.summaryTitle)}</h4>` : ''}
            <div class="ft-question-item ft-summary-text">${summary}</div>
        </section>`;
    }

    renderFlagButton(questionNumber) {
        const flagged = this.flags.has(questionNumber);
        return `<button type="button" class="ft-flag-btn ft-inline-flag ${flagged ? 'flagged' : ''}"
            data-flag="${questionNumber}" aria-pressed="${flagged}" aria-label="${flagged ? 'Remove flag from' : 'Flag'} question ${questionNumber}" ${this.submitted ? 'disabled' : ''}>
            ${flagged ? 'Flagged' : 'Flag'}
        </button>`;
    }

    renderMultipleChoice(group) {
        return `<section class="ft-question-group">${this.renderGroupHeader(group)}
            ${group.items.map(item => this.renderItem(item, `
                <p class="ft-question-text">${this.escape(item.question)}</p>
                <div class="ft-mc-options" role="radiogroup" aria-label="Answer for question ${item.number}">
                    ${Object.entries(item.options).map(([letter, text]) => `
                        <label class="ft-mc-option ${this.answers[item.number] === letter ? 'selected' : ''}">
                            <input type="radio" name="question-${item.number}" data-answer="${item.number}" value="${this.escapeAttr(letter)}"
                                ${this.answers[item.number] === letter ? 'checked' : ''} ${this.submitted ? 'disabled' : ''}>
                            <span class="ft-mc-label"><strong>${this.escape(letter)}.</strong> ${this.escape(text)}</span>
                        </label>
                    `).join('')}
                </div>
            `)).join('')}
        </section>`;
    }

    renderShortAnswer(group) {
        return `<section class="ft-question-group">${this.renderGroupHeader(group)}
            ${group.items.map(item => this.renderTextAnswer(item, item.question, group.wordLimit)).join('')}
        </section>`;
    }

    renderNavigator() {
        return `<nav class="ft-navigator" aria-label="Question navigator">
            <h3>Question navigator</h3>
            ${this.currentTest.passages.map((passage, passageIndex) => {
                const questions = passage.groups.flatMap(group => group.items);
                if (!questions.length) return '';
                return `<section class="ft-nav-passage">
                    <h4 class="ft-nav-passage-title">Passage ${passageIndex + 1} (Questions ${questions[0].number}–${questions[questions.length - 1].number})</h4>
                    <div class="ft-nav-grid">${questions.map(item => {
                        const answer = this.answers[item.number];
                        const answered = answer !== undefined && String(answer).trim() !== '';
                        const flagged = this.flags.has(item.number);
                        const status = [answered ? 'answered' : '', flagged ? 'flagged' : ''].filter(Boolean).join(', ');
                        return `<button type="button" class="ft-nav-btn ${answered ? 'answered' : ''} ${flagged ? 'flagged' : ''}"
                            data-jump="${item.number}" aria-label="Question ${item.number}${status ? `, ${status}` : ', unanswered'}">${item.number}</button>`;
                    }).join('')}</div>
                </section>`;
            }).join('')}
        </nav>`;
    }

    switchPassage(index) {
        if (!this.currentTest || index < 0 || index >= this.currentTest.passages.length) return;
        this.currentPassageIndex = index;
        this.renderExamScreen();
        this.autosave();
    }

    setMobilePane(pane) {
        if (!['passage', 'questions'].includes(pane)) return;
        this.mobilePane = pane;
        this.container.querySelectorAll('.ft-mobile-tab-btn').forEach(button => {
            const active = button.dataset.mobileTab === pane;
            button.classList.toggle('active', active);
            button.setAttribute('aria-selected', String(active));
        });
        this.container.querySelector('.ft-passage-pane')?.classList.toggle('mobile-active', pane === 'passage');
        this.container.querySelector('.ft-questions-pane')?.classList.toggle('mobile-active', pane === 'questions');
    }

    jumpToQuestion(questionNumber) {
        const passageIndex = this.currentTest.passages.findIndex(passage =>
            passage.groups.some(group => group.items.some(item => item.number === questionNumber))
        );
        if (passageIndex < 0) return;
        if (passageIndex !== this.currentPassageIndex) this.switchPassage(passageIndex);
        this.mobilePane = 'questions';
        this.setMobilePane('questions');
        this.container.querySelector(`[data-jump="${questionNumber}"]`)?.focus({ preventScroll: true });
        this.container.querySelector(`#ft-question-${questionNumber}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        this.autosave();
    }

    toggleFlag(questionNumber) {
        if (this.flags.has(questionNumber)) this.flags.delete(questionNumber);
        else this.flags.add(questionNumber);
        const flagged = this.flags.has(questionNumber);
        this.container.querySelectorAll(`[data-flag="${questionNumber}"]`).forEach(button => {
            button.classList.toggle('flagged', flagged);
            button.setAttribute('aria-pressed', String(flagged));
            if (button.classList.contains('ft-inline-flag')) {
                button.textContent = flagged ? 'Flagged' : 'Flag';
                button.setAttribute('aria-label', `${flagged ? 'Remove flag from' : 'Flag'} question ${questionNumber}`);
            } else {
                button.textContent = flagged ? 'Flagged for review' : 'Flag for review';
            }
        });
        this.refreshNavigator();
        this.autosave();
    }

    setAnswer(questionNumber, value) {
        this.answers[questionNumber] = value;
    }

    refreshNavigator() {
        this.container.querySelectorAll('.ft-nav-btn[data-jump]').forEach(button => {
            const number = Number(button.dataset.jump);
            const answer = this.answers[number];
            const answered = answer !== undefined && String(answer).trim() !== '';
            const flagged = this.flags.has(number);
            button.classList.toggle('answered', answered);
            button.classList.toggle('flagged', flagged);
            const status = [answered ? 'answered' : '', flagged ? 'flagged' : ''].filter(Boolean).join(', ');
            button.setAttribute('aria-label', `Question ${number}${status ? `, ${status}` : ', unanswered'}`);
        });
    }

    updateWordCount(input) {
        const number = Number(input.dataset.answer);
        const counter = this.container.querySelector(`[data-word-count="${number}"]`);
        if (!counter) return;
        const count = this.countWords(input.value);
        const group = this.findGroupForQuestion(number);
        const max = group ? this.parseWordLimit(group.wordLimit) : null;
        counter.classList.toggle('over-limit', Boolean(max && count > max));
        counter.textContent = input.classList.contains('ft-summary-input')
            ? `${count}/${max || '∞'} words`
            : `${count} ${count === 1 ? 'word' : 'words'}${max ? ` / ${max} max` : ''}`;
    }

    updateHeadingWarnings() {
        this.container.querySelectorAll('[data-heading-warning]').forEach(warning => {
            warning.hidden = !this.isHeadingReused(Number(warning.dataset.headingWarning));
        });
    }

    isHeadingReused(questionNumber) {
        const answer = this.answers[questionNumber];
        if (!answer) return false;
        const group = this.findGroupForQuestion(questionNumber);
        return group?.type === 'matchingHeadings' && group.items.some(item =>
            item.number !== questionNumber && this.answers[item.number] === answer
        );
    }

    offerHighlight() {
        const selection = window.getSelection();
        const passageText = this.container.querySelector('.ft-passage-text');
        const button = this.container.querySelector('[data-highlight-action="add"]');
        if (!button) return;
        if (!selection || selection.isCollapsed || !passageText) {
            button.hidden = true;
            return;
        }
        const range = selection.getRangeAt(0);
        if (!passageText.contains(range.commonAncestorContainer) || !selection.toString().trim()) {
            button.hidden = true;
            return;
        }
        button.hidden = false;
        const rect = range.getBoundingClientRect();
        button.style.position = 'fixed';
        button.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - 180))}px`;
        button.style.top = `${Math.max(8, rect.bottom + 6)}px`;
    }

    addHighlight() {
        const selection = window.getSelection();
        const selectedText = selection?.toString().trim();
        if (!selectedText || !this.currentTest) return;
        const passageText = this.container.querySelector('.ft-passage-text');
        const range = selection.getRangeAt(0);
        const paragraphElement = range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
            ? range.commonAncestorContainer.closest('p')
            : range.commonAncestorContainer.parentElement.closest('p');
        if (!passageText?.contains(paragraphElement)) return;
        const label = paragraphElement.querySelector('strong')?.textContent.replace('.', '').trim();
        const paragraph = this.currentTest.passages[this.currentPassageIndex].paragraphs.find(item => item.label === label);
        if (!paragraph || !paragraph.text.includes(selectedText)) return;
        const passageIndex = this.currentPassageIndex;
        if (!this.highlights[passageIndex]) this.highlights[passageIndex] = [];
        this.highlights[passageIndex].push({ paragraph: label, text: selectedText });
        selection.removeAllRanges();
        this.renderExamScreen();
        this.autosave();
    }

    removeHighlight(index) {
        const highlights = this.highlights[this.currentPassageIndex] || [];
        if (index < 0 || index >= highlights.length) return;
        highlights.splice(index, 1);
        this.renderExamScreen();
        this.autosave();
    }

    startTimer() {
        this.stopTimer();
        if (this.submitted) return;
        this.timerInterval = window.setInterval(() => {
            this.timeRemaining = Math.max(0, Math.ceil((this.deadline - Date.now()) / 1000));
            this.updateTimer();
            this.autosave();
            if (this.timeRemaining === 0) this.autoSubmitTest();
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) window.clearInterval(this.timerInterval);
        this.timerInterval = null;
    }

    updateTimer() {
        const timer = this.container.querySelector('[data-timer]');
        if (!timer) return;
        const minutes = Math.floor(this.timeRemaining / 60);
        const seconds = this.timeRemaining % 60;
        timer.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        timer.classList.toggle('warning', this.timeRemaining <= 600 && this.timeRemaining > 300);
        timer.classList.toggle('danger', this.timeRemaining <= 300);
        timer.setAttribute('aria-label', `${minutes} minutes ${seconds} seconds remaining`);
    }

    autosave() {
        if (!this.currentTest || this.submitted) return;
        try {
            localStorage.setItem(this.attemptKey, JSON.stringify({
                testId: this.currentTest.id,
                passageIndex: this.currentPassageIndex,
                answers: this.answers,
                flags: Array.from(this.flags),
                notes: this.notes,
                highlights: this.highlights,
                timeRemaining: this.timeRemaining,
                savedAt: Date.now()
            }));
        } catch (error) {
            if (!this.storageWarningShown) {
                console.error('Unable to save the Full Test attempt:', error);
                this.storageWarningShown = true;
            }
        }
    }

    readSavedAttempt() {
        try {
            const raw = localStorage.getItem(this.attemptKey);
            if (!raw) return null;
            const attempt = JSON.parse(raw);
            if (!attempt || typeof attempt.testId !== 'string' ||
                !Number.isFinite(Number(attempt.timeRemaining)) || Number(attempt.timeRemaining) < 0 ||
                !this.getTest(attempt.testId)) {
                this.removeSavedAttempt();
                return null;
            }
            return attempt;
        } catch (error) {
            console.error('Unable to read the saved Full Test attempt:', error);
            this.removeSavedAttempt();
            return null;
        }
    }

    removeSavedAttempt() {
        try {
            localStorage.removeItem(this.attemptKey);
        } catch (error) {
            console.error('Unable to remove the saved Full Test attempt:', error);
        }
    }

    submitTest() {
        this.endAttempt('Submitted — scoring comes in the next phase.');
    }

    autoSubmitTest() {
        this.endAttempt('Time is up. Test submitted — scoring comes in the next phase.');
    }

    endAttempt(message) {
        if (this.submitted || !this.currentTest) return;
        this.stopTimer();
        this.submitted = true;
        this.submittedMessage = message;
        this.removeSavedAttempt();
        this.renderExamScreen();
    }

    findGroupForQuestion(questionNumber) {
        for (const passage of this.currentTest.passages) {
            const group = passage.groups.find(item => item.items.some(question => question.number === questionNumber));
            if (group) return group;
        }
        return null;
    }

    getTest(testId) {
        return app.readingTestsData?.find(test => test.id === testId) || null;
    }

    countQuestions(test) {
        return test.passages.reduce((sum, passage) =>
            sum + passage.groups.reduce((groupSum, group) => groupSum + group.items.length, 0), 0);
    }

    parseWordLimit(limit) {
        if (typeof limit !== 'string') return null;
        const match = limit.match(/\b(ONE|TWO|THREE|FOUR)\b|(\d+)/i);
        if (!match) return null;
        const words = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4 };
        return match[1] ? words[match[1].toUpperCase()] : Number(match[2]);
    }

    countWords(text) {
        return typeof text === 'string' ? (text.match(/\S+/g) || []).length : 0;
    }

    escape(value) {
        return String(value ?? '').replace(/[&<>"']/g, char => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[char]);
    }

    escapeAttr(value) {
        return this.escape(value);
    }
}

window.readingTestModule = new ReadingTestModule();
