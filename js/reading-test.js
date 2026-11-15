class ReadingTestModule {
    constructor() {
        this.initialized = false;
        this.currentTest = null;
        this.currentPassageIndex = 0;
        this.answers = {};
        this.flags = new Set();
        this.notes = { 0: '', 1: '', 2: '' };
        this.highlights = {};
        this.startTime = null;
        this.timeRemaining = 3600; // 60 minutes in seconds
        this.timerInterval = null;
        this.attemptKey = 'ieltsReadingAttempt:v1';
    }

    async init() {
        this.container = document.getElementById('readingFTView');
        if (!this.container || this.initialized) return;

        await app.loadReadingTests();
        if (!app.readingTestsData || app.readingTestsData.length === 0) {
            this.container.innerHTML = '<div class="empty-state"><h2>No full tests available yet.</h2></div>';
            return;
        }

        this.checkForResume();
        this.initialized = true;
    }

    checkForResume() {
        try {
            const saved = localStorage.getItem(this.attemptKey);
            if (!saved) {
                this.renderTestList();
                return;
            }
            const attempt = JSON.parse(saved);
            if (!attempt || !attempt.testId || !attempt.timestamp) {
                this.renderTestList();
                return;
            }
            // Show resume banner
            this.renderResumeBanner(attempt);
        } catch (error) {
            console.error('Failed to check for saved attempt:', error);
            this.renderTestList();
        }
    }

    renderResumeBanner(attempt) {
        const test = app.readingTestsData.find(t => t.id === attempt.testId);
        if (!test) {
            localStorage.removeItem(this.attemptKey);
            this.renderTestList();
            return;
        }
        const elapsed = Math.floor((Date.now() - attempt.timestamp) / 1000);
        const remaining = Math.max(0, attempt.timeRemaining || 3600);
        const mins = Math.floor(remaining / 60);

        this.container.innerHTML = `
            <div class="ft-resume-banner">
                <p>You have an unfinished attempt for <strong>${this.escape(test.title)}</strong> with ${mins} minutes remaining.</p>
                <div class="ft-resume-actions">
                    <button type="button" class="ft-resume-btn" data-resume>Resume Test</button>
                    <button type="button" class="ft-fresh-btn" data-fresh>Start Fresh</button>
                </div>
            </div>
        `;
        this.renderTestList();

        this.container.querySelector('[data-resume]').addEventListener('click', () => this.resumeTest(attempt));
        this.container.querySelector('[data-fresh]').addEventListener('click', () => {
            localStorage.removeItem(this.attemptKey);
            this.renderTestList();
        });
    }

    renderTestList() {
        const resumeBanner = this.container.querySelector('.ft-resume-banner');
        const testsHTML = app.readingTestsData.map(test => {
            const questionCount = test.passages.reduce((sum, p) => sum + p.questions.length, 0);
            return `
                <div class="ft-test-card" data-start-test="${this.escapeAttr(test.id)}">
                    <div class="ft-test-header">
                        <h2 class="ft-test-title">${this.escape(test.title)}</h2>
                    </div>
                    <div class="ft-test-meta">
                        <span>📄 ${test.passages.length} passages</span>
                        <span>📝 ${questionCount} questions</span>
                        <span>⏱ 60 min</span>
                    </div>
                </div>
            `;
        }).join('');

        if (resumeBanner) {
            this.container.querySelector('.ft-test-list')?.remove();
            this.container.insertAdjacentHTML('beforeend', `<div class="ft-test-list">${testsHTML}</div>`);
        } else {
            this.container.innerHTML = `<div class="ft-test-list">${testsHTML}</div>`;
        }

        this.container.querySelectorAll('[data-start-test]').forEach(card => {
            card.addEventListener('click', () => this.startTest(card.dataset.startTest));
        });
    }

    startTest(testId) {
        const test = app.readingTestsData.find(t => t.id === testId);
        if (!test) return;

        localStorage.removeItem(this.attemptKey);
        this.currentTest = test;
        this.currentPassageIndex = 0;
        this.answers = {};
        this.flags = new Set();
        this.notes = { 0: '', 1: '', 2: '' };
        this.highlights = {};
        this.startTime = Date.now();
        this.timeRemaining = 3600;

        this.renderExamScreen();
        this.startTimer();
        this.autosave();
    }

    resumeTest(attempt) {
        const test = app.readingTestsData.find(t => t.id === attempt.testId);
        if (!test) {
            localStorage.removeItem(this.attemptKey);
            this.renderTestList();
            return;
        }

        this.currentTest = test;
        this.currentPassageIndex = attempt.passageIndex || 0;
        this.answers = attempt.answers || {};
        this.flags = new Set(attempt.flags || []);
        this.notes = attempt.notes || { 0: '', 1: '', 2: '' };
        this.highlights = attempt.highlights || {};
        this.startTime = attempt.timestamp;
        this.timeRemaining = Math.max(0, attempt.timeRemaining || 3600);

        this.renderExamScreen();
        this.startTimer();
    }

    renderExamScreen() {
        const isMobile = window.innerWidth <= 650;

        this.container.innerHTML = `
            <div class="ft-exam-screen">
                <div class="ft-top-bar">
                    <div class="ft-timer" data-timer>60:00</div>
                    <div class="ft-passage-tabs">
                        ${this.currentTest.passages.map((p, i) => `
                            <button type="button" class="ft-passage-tab ${i === 0 ? 'active' : ''}" data-passage="${i}">
                                Passage ${i + 1}
                            </button>
                        `).join('')}
                    </div>
                    <button type="button" class="ft-submit-btn" data-submit>Submit Test</button>
                </div>
                ${isMobile ? this.renderMobileView() : this.renderDesktopView()}
            </div>
        `;

        this.bindExamEvents();
        this.updateTimer();
    }

    renderDesktopView() {
        return `
            <div class="ft-split-view">
                <div class="ft-passage-pane">
                    ${this.renderPassage()}
                    ${this.renderNotes()}
                </div>
                <div class="ft-questions-pane">
                    ${this.renderQuestions()}
                    ${this.renderNavigator()}
                </div>
            </div>
        `;
    }

    renderMobileView() {
        return `
            <div class="ft-mobile-tabs">
                <div class="ft-mobile-tab-btns">
                    <button type="button" class="ft-mobile-tab-btn active" data-mobile-tab="passage">Passage</button>
                    <button type="button" class="ft-mobile-tab-btn" data-mobile-tab="questions">Questions</button>
                </div>
                <div class="ft-mobile-pane active" data-mobile-pane="passage">
                    ${this.renderPassage()}
                    ${this.renderNotes()}
                </div>
                <div class="ft-mobile-pane" data-mobile-pane="questions">
                    ${this.renderQuestions()}
                    ${this.renderNavigator()}
                </div>
            </div>
        `;
    }

    renderPassage() {
        const passage = this.currentTest.passages[this.currentPassageIndex];
        const passageHighlights = this.highlights[this.currentPassageIndex] || [];

        return `
            <div class="ft-passage-content" data-passage-content>
                <h2>${this.escape(passage.title)}</h2>
                <div class="ft-passage-text">
                    ${passage.paragraphs.map(para => {
                        let text = this.escape(para.text);
                        // Apply highlights
                        passageHighlights.forEach(hl => {
                            if (hl.paragraph === para.label) {
                                const escapedHighlight = this.escape(hl.text);
                                text = text.replace(escapedHighlight, `<mark data-highlight="${this.escapeAttr(hl.text)}">${escapedHighlight}</mark>`);
                            }
                        });
                        return `<p><strong>${this.escape(para.label)}.</strong> ${text}</p>`;
                    }).join('')}
                </div>
            </div>
        `;
    }

    renderNotes() {
        const note = this.notes[this.currentPassageIndex] || '';
        return `
            <div class="ft-notes">
                <h3>NOTES</h3>
                <textarea
                    data-notes="${this.currentPassageIndex}"
                    placeholder="Your notes for this passage..."
                >${this.escape(note)}</textarea>
            </div>
        `;
    }

    renderQuestions() {
        const passage = this.currentTest.passages[this.currentPassageIndex];
        return passage.groups.map(group => this.renderQuestionGroup(group)).join('');
    }

    renderQuestionGroup(group) {
        const renderer = this.getGroupRenderer(group.type);
        if (!renderer) return '';
        return renderer.call(this, group);
    }

    getGroupRenderer(type) {
        const renderers = {
            'trueFalseNotGiven': this.renderTrueFalseNotGiven,
            'matchingHeadings': this.renderMatchingHeadings,
            'matchingInformation': this.renderMatchingInformation,
            'sentenceCompletion': this.renderSentenceCompletion,
            'summaryCompletion': this.renderSummaryCompletion,
            'multipleChoice': this.renderMultipleChoice,
            'shortAnswer': this.renderShortAnswer
        };
        return renderers[type];
    }

    renderTrueFalseNotGiven(group) {
        return `
            <div class="ft-question-group">
                <div class="ft-group-instructions">
                    <h3>Questions ${group.range[0]}–${group.range[1]}</h3>
                    <p>${this.escape(group.instructions)}</p>
                </div>
                ${group.items.map(item => `
                    <div class="ft-question-item">
                        <div class="ft-question-header">
                            <span class="ft-question-number">${item.number}</span>
                            <button type="button" class="ft-flag-btn ${this.flags.has(item.number) ? 'flagged' : ''}" data-flag="${item.number}">
                                ${this.flags.has(item.number) ? '🚩 Flagged' : 'Flag'}
                            </button>
                        </div>
                        <p class="ft-question-text">${this.escape(item.text)}</p>
                        <div class="ft-tfng-options">
                            <button type="button" class="ft-tfng-btn ${this.answers[item.number] === 'TRUE' ? 'selected' : ''}" data-answer="${item.number}" data-value="TRUE">TRUE</button>
                            <button type="button" class="ft-tfng-btn ${this.answers[item.number] === 'FALSE' ? 'selected' : ''}" data-answer="${item.number}" data-value="FALSE">FALSE</button>
                            <button type="button" class="ft-tfng-btn ${this.answers[item.number] === 'NOT GIVEN' ? 'selected' : ''}" data-answer="${item.number}" data-value="NOT GIVEN">NOT GIVEN</button>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    renderMatchingHeadings(group) {
        return `
            <div class="ft-question-group">
                <div class="ft-group-instructions">
                    <h3>Questions ${group.range[0]}–${group.range[1]}</h3>
                    <p>${this.escape(group.instructions)}</p>
                    <p style="margin-top:12px;"><strong>List of Headings:</strong></p>
                    <ul style="margin:8px 0;padding-left:24px;">
                        ${group.headings.map(h => `<li><strong>${this.escape(h.number)}</strong> ${this.escape(h.text)}</li>`).join('')}
                    </ul>
                </div>
                ${group.items.map(item => {
                    const usedCount = Object.values(this.answers).filter(v => v === item.answer).length;
                    const showWarning = usedCount > 1;
                    return `
                        <div class="ft-question-item">
                            <div class="ft-question-header">
                                <span class="ft-question-number">${item.number}</span>
                                <button type="button" class="ft-flag-btn ${this.flags.has(item.number) ? 'flagged' : ''}" data-flag="${item.number}">
                                    ${this.flags.has(item.number) ? '🚩 Flagged' : 'Flag'}
                                </button>
                            </div>
                            <p class="ft-question-text">Paragraph ${this.escape(item.paragraph)}</p>
                            <select class="ft-select" data-answer="${item.number}">
                                <option value="">— Select a heading —</option>
                                ${group.headings.map(h => `
                                    <option value="${this.escapeAttr(h.number)}" ${this.answers[item.number] === h.number ? 'selected' : ''}>
                                        ${this.escape(h.number)}. ${this.escape(h.text)}
                                    </option>
                                `).join('')}
                            </select>
                            ${showWarning && this.answers[item.number] ? `<p style="color:var(--wrong);font-size:13px;font-weight:600;margin-top:6px;">⚠ This heading has been used multiple times</p>` : ''}
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    renderMatchingInformation(group) {
        const passage = this.currentTest.passages[this.currentPassageIndex];
        const letters = [...new Set(passage.paragraphs.map(p => p.label))];

        return `
            <div class="ft-question-group">
                <div class="ft-group-instructions">
                    <h3>Questions ${group.range[0]}–${group.range[1]}</h3>
                    <p>${this.escape(group.instructions)}</p>
                </div>
                ${group.items.map(item => `
                    <div class="ft-question-item">
                        <div class="ft-question-header">
                            <span class="ft-question-number">${item.number}</span>
                            <button type="button" class="ft-flag-btn ${this.flags.has(item.number) ? 'flagged' : ''}" data-flag="${item.number}">
                                ${this.flags.has(item.number) ? '🚩 Flagged' : 'Flag'}
                            </button>
                        </div>
                        <p class="ft-question-text">${this.escape(item.text)}</p>
                        <select class="ft-select" data-answer="${item.number}">
                            <option value="">— Select a paragraph —</option>
                            ${letters.map(letter => `
                                <option value="${this.escapeAttr(letter)}" ${this.answers[item.number] === letter ? 'selected' : ''}>
                                    ${this.escape(letter)}
                                </option>
                            `).join('')}
                        </select>
                    </div>
                `).join('')}
            </div>
        `;
    }

    renderSentenceCompletion(group) {
        const wordLimit = this.parseWordLimit(group.wordLimit);

        return `
            <div class="ft-question-group">
                <div class="ft-group-instructions">
                    <h3>Questions ${group.range[0]}–${group.range[1]}</h3>
                    <p>${this.escape(group.instructions)}</p>
                </div>
                ${group.items.map(item => {
                    const answer = this.answers[item.number] || '';
                    const wordCount = this.countWords(answer);
                    const overLimit = wordLimit && wordCount > wordLimit;

                    return `
                        <div class="ft-question-item">
                            <div class="ft-question-header">
                                <span class="ft-question-number">${item.number}</span>
                                <button type="button" class="ft-flag-btn ${this.flags.has(item.number) ? 'flagged' : ''}" data-flag="${item.number}">
                                    ${this.flags.has(item.number) ? '🚩 Flagged' : 'Flag'}
                                </button>
                            </div>
                            <p class="ft-question-text">${this.escape(item.text)}</p>
                            <input
                                type="text"
                                class="ft-text-input"
                                data-answer="${item.number}"
                                value="${this.escapeAttr(answer)}"
                                placeholder="Your answer..."
                            />
                            <p class="ft-word-count ${overLimit ? 'over-limit' : ''}">
                                ${wordCount} ${wordCount === 1 ? 'word' : 'words'}${wordLimit ? ` / ${wordLimit} max` : ''}
                            </p>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    renderSummaryCompletion(group) {
        const wordLimit = this.parseWordLimit(group.wordLimit);
        let summaryHTML = this.escape(group.text);

        // Replace [[n]] markers with inline inputs
        group.items.forEach(item => {
            const answer = this.answers[item.number] || '';
            const wordCount = this.countWords(answer);
            const overLimit = wordLimit && wordCount > wordLimit;
            const inputHTML = `<input
                type="text"
                class="ft-summary-input ${overLimit ? 'over-limit' : ''}"
                data-answer="${item.number}"
                value="${this.escapeAttr(answer)}"
                style="border-color:${overLimit ? 'var(--wrong)' : 'var(--ink)'};"
            />`;
            summaryHTML = summaryHTML.replace(`[[${item.number}]]`, inputHTML);
        });

        return `
            <div class="ft-question-group">
                <div class="ft-group-instructions">
                    <h3>Questions ${group.range[0]}–${group.range[1]}</h3>
                    <p>${this.escape(group.instructions)}</p>
                    ${group.summaryTitle ? `<p style="margin-top:10px;"><strong>${this.escape(group.summaryTitle)}</strong></p>` : ''}
                </div>
                <div class="ft-question-item">
                    <div class="ft-summary-text">${summaryHTML}</div>
                </div>
            </div>
        `;
    }

    renderMultipleChoice(group) {
        return `
            <div class="ft-question-group">
                <div class="ft-group-instructions">
                    <h3>Questions ${group.range[0]}–${group.range[1]}</h3>
                    <p>${this.escape(group.instructions)}</p>
                </div>
                ${group.items.map(item => `
                    <div class="ft-question-item">
                        <div class="ft-question-header">
                            <span class="ft-question-number">${item.number}</span>
                            <button type="button" class="ft-flag-btn ${this.flags.has(item.number) ? 'flagged' : ''}" data-flag="${item.number}">
                                ${this.flags.has(item.number) ? '🚩 Flagged' : 'Flag'}
                            </button>
                        </div>
                        <p class="ft-question-text">${this.escape(item.text)}</p>
                        <div class="ft-mc-options">
                            ${['A', 'B', 'C', 'D'].map(letter => `
                                <label class="ft-mc-option ${this.answers[item.number] === letter ? 'selected' : ''}" data-mc="${item.number}" data-value="${letter}">
                                    <div class="ft-mc-radio"></div>
                                    <div class="ft-mc-label"><strong>${letter}.</strong> ${this.escape(item.options[letter])}</div>
                                </label>
                            `).join('')}
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    renderShortAnswer(group) {
        const wordLimit = this.parseWordLimit(group.wordLimit);

        return `
            <div class="ft-question-group">
                <div class="ft-group-instructions">
                    <h3>Questions ${group.range[0]}–${group.range[1]}</h3>
                    <p>${this.escape(group.instructions)}</p>
                </div>
                ${group.items.map(item => {
                    const answer = this.answers[item.number] || '';
                    const wordCount = this.countWords(answer);
                    const overLimit = wordLimit && wordCount > wordLimit;

                    return `
                        <div class="ft-question-item">
                            <div class="ft-question-header">
                                <span class="ft-question-number">${item.number}</span>
                                <button type="button" class="ft-flag-btn ${this.flags.has(item.number) ? 'flagged' : ''}" data-flag="${item.number}">
                                    ${this.flags.has(item.number) ? '🚩 Flagged' : 'Flag'}
                                </button>
                            </div>
                            <p class="ft-question-text">${this.escape(item.text)}</p>
                            <input
                                type="text"
                                class="ft-text-input"
                                data-answer="${item.number}"
                                value="${this.escapeAttr(answer)}"
                                placeholder="Your answer..."
                            />
                            <p class="ft-word-count ${overLimit ? 'over-limit' : ''}">
                                ${wordCount} ${wordCount === 1 ? 'word' : 'words'}${wordLimit ? ` / ${wordLimit} max` : ''}
                            </p>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    renderNavigator() {
        const passages = this.currentTest.passages.map((passage, idx) => {
            const questions = [];
            passage.groups.forEach(group => {
                group.items.forEach(item => questions.push(item.number));
            });
            return { index: idx, title: `Passage ${idx + 1}`, questions };
        });

        return `
            <div class="ft-navigator">
                <h3>QUESTION NAVIGATOR</h3>
                ${passages.map(p => `
                    <div class="ft-nav-passage">
                        <div class="ft-nav-passage-title">${p.title} (Q${p.questions[0]}–${p.questions[p.questions.length - 1]})</div>
                        <div class="ft-nav-grid">
                            ${p.questions.map(qNum => {
                                const answered = this.answers[qNum] !== undefined && this.answers[qNum] !== '';
                                const flagged = this.flags.has(qNum);
                                return `<button type="button" class="ft-nav-btn ${answered ? 'answered' : ''} ${flagged ? 'flagged' : ''}" data-jump="${qNum}">${qNum}</button>`;
                            }).join('')}
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    bindExamEvents() {
        // Passage tabs
        this.container.querySelectorAll('[data-passage]').forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.dataset.passage, 10);
                this.switchPassage(idx);
            });
        });

        // Mobile tabs
        this.container.querySelectorAll('[data-mobile-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.dataset.mobileTab;
                this.container.querySelectorAll('.ft-mobile-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
                this.container.querySelectorAll('.ft-mobile-pane').forEach(pane => {
                    pane.classList.toggle('active', pane.dataset.mobilePane === tab);
                });
            });
        });

        // TFNG buttons
        this.container.querySelectorAll('.ft-tfng-btn[data-answer]').forEach(btn => {
            btn.addEventListener('click', () => {
                const qNum = parseInt(btn.dataset.answer, 10);
                const value = btn.dataset.value;
                this.answers[qNum] = value;
                this.refreshQuestionButtons(qNum);
                this.refreshNavigator();
                this.autosave();
            });
        });

        // MC options
        this.container.querySelectorAll('.ft-mc-option[data-mc]').forEach(label => {
            label.addEventListener('click', () => {
                const qNum = parseInt(label.dataset.mc, 10);
                const value = label.dataset.value;
                this.answers[qNum] = value;
                this.refreshQuestionButtons(qNum);
                this.refreshNavigator();
                this.autosave();
            });
        });

        // Text inputs and selects
        this.container.querySelectorAll('[data-answer]').forEach(input => {
            input.addEventListener('input', () => {
                const qNum = parseInt(input.dataset.answer, 10);
                this.answers[qNum] = input.value;
                this.refreshNavigator();
                this.autosave();

                // Update word count display for text inputs
                if (input.classList.contains('ft-text-input')) {
                    const wordCount = this.countWords(input.value);
                    const counter = input.nextElementSibling;
                    if (counter && counter.classList.contains('ft-word-count')) {
                        const wordLimit = this.parseWordLimitFromCounter(counter.textContent);
                        const overLimit = wordLimit && wordCount > wordLimit;
                        counter.classList.toggle('over-limit', overLimit);
                        counter.textContent = `${wordCount} ${wordCount === 1 ? 'word' : 'words'}${wordLimit ? ` / ${wordLimit} max` : ''}`;
                    }
                }

                // Update over-limit styling for summary inputs
                if (input.classList.contains('ft-summary-input')) {
                    const wordCount = this.countWords(input.value);
                    const group = this.findGroupForQuestion(qNum);
                    if (group && group.wordLimit) {
                        const wordLimit = this.parseWordLimit(group.wordLimit);
                        const overLimit = wordLimit && wordCount > wordLimit;
                        input.style.borderColor = overLimit ? 'var(--wrong)' : 'var(--ink)';
                    }
                }
            });
        });

        // Flag buttons
        this.container.querySelectorAll('[data-flag]').forEach(btn => {
            btn.addEventListener('click', () => {
                const qNum = parseInt(btn.dataset.flag, 10);
                if (this.flags.has(qNum)) {
                    this.flags.delete(qNum);
                } else {
                    this.flags.add(qNum);
                }
                btn.classList.toggle('flagged', this.flags.has(qNum));
                btn.textContent = this.flags.has(qNum) ? '🚩 Flagged' : 'Flag';
                this.refreshNavigator();
                this.autosave();
            });
        });

        // Navigator jump
        this.container.querySelectorAll('[data-jump]').forEach(btn => {
            btn.addEventListener('click', () => {
                const qNum = parseInt(btn.dataset.jump, 10);
                this.jumpToQuestion(qNum);
            });
        });

        // Notes
        this.container.querySelectorAll('[data-notes]').forEach(textarea => {
            textarea.addEventListener('input', () => {
                const idx = parseInt(textarea.dataset.notes, 10);
                this.notes[idx] = textarea.value;
                this.autosave();
            });
        });

        // Highlighting
        this.container.querySelector('.ft-passage-text')?.addEventListener('mouseup', (e) => {
            this.offerHighlight(e);
        });

        // Submit
        this.container.querySelector('[data-submit]')?.addEventListener('click', () => {
            this.submitTest();
        });
    }

    switchPassage(idx) {
        if (idx < 0 || idx >= this.currentTest.passages.length) return;
        this.currentPassageIndex = idx;

        // Update tab UI
        this.container.querySelectorAll('.ft-passage-tab').forEach((tab, i) => {
            tab.classList.toggle('active', i === idx);
        });

        // Re-render passage and questions
        const passagePane = this.container.querySelector('.ft-passage-pane');
        const questionsPane = this.container.querySelector('.ft-questions-pane');
        const mobilePassagePane = this.container.querySelector('[data-mobile-pane="passage"]');
        const mobileQuestionsPane = this.container.querySelector('[data-mobile-pane="questions"]');

        if (passagePane) {
            passagePane.innerHTML = this.renderPassage() + this.renderNotes();
        }
        if (questionsPane) {
            const navigator = this.container.querySelector('.ft-navigator');
            questionsPane.innerHTML = this.renderQuestions();
            if (navigator) questionsPane.appendChild(navigator);
        }
        if (mobilePassagePane) {
            mobilePassagePane.innerHTML = this.renderPassage() + this.renderNotes();
        }
        if (mobileQuestionsPane) {
            const navigator = this.container.querySelector('.ft-navigator');
            mobileQuestionsPane.innerHTML = this.renderQuestions();
            if (navigator) mobileQuestionsPane.appendChild(navigator);
        }

        this.bindExamEvents();
        this.autosave();
    }

    jumpToQuestion(qNum) {
        // Find which passage this question belongs to
        let targetPassage = 0;
        for (let i = 0; i < this.currentTest.passages.length; i++) {
            const passage = this.currentTest.passages[i];
            let found = false;
            for (const group of passage.groups) {
                if (group.items.some(item => item.number === qNum)) {
                    targetPassage = i;
                    found = true;
                    break;
                }
            }
            if (found) break;
        }

        // Switch passage if needed
        if (targetPassage !== this.currentPassageIndex) {
            this.switchPassage(targetPassage);
        }

        // Switch to Questions tab on mobile
        const questionsTab = this.container.querySelector('[data-mobile-tab="questions"]');
        if (questionsTab) {
            questionsTab.click();
        }

        // Scroll to question
        setTimeout(() => {
            const questionEl = this.container.querySelector(`[data-answer="${qNum}"]`)?.closest('.ft-question-item');
            if (questionEl) {
                questionEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 100);
    }

    refreshQuestionButtons(qNum) {
        // Refresh TFNG buttons
        this.container.querySelectorAll(`.ft-tfng-btn[data-answer="${qNum}"]`).forEach(btn => {
            btn.classList.toggle('selected', this.answers[qNum] === btn.dataset.value);
        });

        // Refresh MC options
        this.container.querySelectorAll(`.ft-mc-option[data-mc="${qNum}"]`).forEach(label => {
            label.classList.toggle('selected', this.answers[qNum] === label.dataset.value);
        });
    }

    refreshNavigator() {
        const navBtns = this.container.querySelectorAll('.ft-nav-btn[data-jump]');
        navBtns.forEach(btn => {
            const qNum = parseInt(btn.dataset.jump, 10);
            const answered = this.answers[qNum] !== undefined && this.answers[qNum] !== '';
            const flagged = this.flags.has(qNum);
            btn.className = `ft-nav-btn ${answered ? 'answered' : ''} ${flagged ? 'flagged' : ''}`;
        });
    }

    offerHighlight(event) {
        const selection = window.getSelection();
        if (!selection || selection.isCollapsed || selection.toString().trim().length === 0) {
            this.removeHighlightButton();
            return;
        }

        const range = selection.getRangeAt(0);
        const passageText = this.container.querySelector('.ft-passage-text');
        if (!passageText || !passageText.contains(range.commonAncestorContainer)) {
            this.removeHighlightButton();
            return;
        }

        // Position highlight button
        this.removeHighlightButton();
        const rect = range.getBoundingClientRect();
        const btn = document.createElement('button');
        btn.className = 'ft-highlight-btn';
        btn.textContent = '✨ Highlight';
        btn.style.left = `${rect.left + window.scrollX}px`;
        btn.style.top = `${rect.bottom + window.scrollY + 5}px`;
        btn.addEventListener('click', () => this.addHighlight(selection.toString()));
        document.body.appendChild(btn);
    }

    removeHighlightButton() {
        document.querySelectorAll('.ft-highlight-btn').forEach(btn => btn.remove());
    }

    addHighlight(text) {
        const idx = this.currentPassageIndex;
        if (!this.highlights[idx]) this.highlights[idx] = [];

        // Find which paragraph it's in (simplified)
        const passage = this.currentTest.passages[idx];
        const para = passage.paragraphs.find(p => p.text.includes(text));
        if (para) {
            this.highlights[idx].push({ paragraph: para.label, text });
            this.switchPassage(idx); // Re-render to show highlight
            this.autosave();
        }

        this.removeHighlightButton();
        window.getSelection()?.removeAllRanges();
    }

    startTimer() {
        this.stopTimer();
        this.timerInterval = setInterval(() => {
            this.timeRemaining = Math.max(0, this.timeRemaining - 1);
            this.updateTimer();
            this.autosave();

            if (this.timeRemaining === 0) {
                this.stopTimer();
                this.autoSubmitTest();
            }
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    updateTimer() {
        const timerEl = this.container.querySelector('[data-timer]');
        if (!timerEl) return;

        const mins = Math.floor(this.timeRemaining / 60);
        const secs = this.timeRemaining % 60;
        timerEl.textContent = `${mins}:${String(secs).padStart(2, '0')}`;

        timerEl.classList.remove('warning', 'danger');
        if (this.timeRemaining <= 300) timerEl.classList.add('danger');
        else if (this.timeRemaining <= 600) timerEl.classList.add('warning');
    }

    autosave() {
        try {
            const attempt = {
                testId: this.currentTest.id,
                passageIndex: this.currentPassageIndex,
                answers: this.answers,
                flags: Array.from(this.flags),
                notes: this.notes,
                highlights: this.highlights,
                timeRemaining: this.timeRemaining,
                timestamp: this.startTime
            };
            localStorage.setItem(this.attemptKey, JSON.stringify(attempt));
        } catch (error) {
            console.error('Failed to autosave:', error);
        }
    }

    submitTest() {
        const totalQuestions = this.currentTest.passages.reduce((sum, p) => {
            return sum + p.groups.reduce((gSum, g) => gSum + g.items.length, 0);
        }, 0);
        const answeredCount = Object.keys(this.answers).filter(k => this.answers[k] !== '').length;

        if (answeredCount < totalQuestions) {
            const confirmed = confirm(`You have only answered ${answeredCount} out of ${totalQuestions} questions. Are you sure you want to submit?`);
            if (!confirmed) return;
        }

        this.stopTimer();
        localStorage.removeItem(this.attemptKey);

        alert(`Test submitted!\n\nYou answered ${answeredCount} out of ${totalQuestions} questions.\n\nScoring will be added in Phase 4.`);

        // Return to test list
        this.renderTestList();
    }

    autoSubmitTest() {
        this.stopTimer();
        localStorage.removeItem(this.attemptKey);

        const totalQuestions = this.currentTest.passages.reduce((sum, p) => {
            return sum + p.groups.reduce((gSum, g) => gSum + g.items.length, 0);
        }, 0);
        const answeredCount = Object.keys(this.answers).filter(k => this.answers[k] !== '').length;

        alert(`⏰ Time's up! Your test has been automatically submitted.\n\nYou answered ${answeredCount} out of ${totalQuestions} questions.`);

        this.renderTestList();
    }

    findGroupForQuestion(qNum) {
        for (const passage of this.currentTest.passages) {
            for (const group of passage.groups) {
                if (group.items.some(item => item.number === qNum)) {
                    return group;
                }
            }
        }
        return null;
    }

    parseWordLimit(limitStr) {
        if (!limitStr) return null;
        const match = limitStr.match(/(\d+)/);
        return match ? parseInt(match[1], 10) : null;
    }

    parseWordLimitFromCounter(counterText) {
        const match = counterText.match(/\/\s*(\d+)\s*max/);
        return match ? parseInt(match[1], 10) : null;
    }

    countWords(text) {
        if (!text || typeof text !== 'string') return 0;
        return text.trim().split(/\s+/).filter(word => word.length > 0).length;
    }

    escape(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    escapeAttr(str) {
        if (!str) return '';
        return String(str).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
}

window.readingTestModule = new ReadingTestModule();
