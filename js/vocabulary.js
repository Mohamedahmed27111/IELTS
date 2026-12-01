const PAGE_SIZE = 24;

class VocabularyModule {
    constructor() {
        this.initialized = false;
        this.mode = 'browse';
        this.level = 'both';
        this.topics = new Set();
        this.search = '';
        this.words = [];
        this.browsePage = 1;
        this.flippedBrowseCards = new Set();
        this.index = 0;
        this.flipped = false;
        this.quiz = [];
        this.quizIndex = 0;
        this.quizScore = 0;
        this.missed = [];
        this.quizAnswered = false;
        this.quizOptionsForCurrent = null;
        this.quizCorrect = false;
        this.quizType = 'choose';
        this.quizStarted = false;
        this.searchFilterEditConfirmed = false;
        this.spellingQuiz = [];
        this.spellingIndex = 0;
        this.spellingScore = 0;
        this.spellingMissed = [];
        this.spellingHintsUsed = 0;
        this.spellingAnswered = false;
        this.spellingCorrect = false;
        this.spellingTyped = '';
        this.copyResetTimers = new WeakMap();
    }

    clearFilters() {
        this.search = '';
        this.level = 'both';
        this.topics.clear();
        this.container.querySelector('#vocabSearch').value = '';
        this.container.querySelectorAll('[data-level]').forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.level === 'both'));
        });
        this.container.querySelectorAll('[data-topic]').forEach(button => button.setAttribute('aria-pressed', 'false'));
        this.filterWords();
        this.render();
    }

    fitWordTitles(root) {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) return;
        root.querySelectorAll('.word-title').forEach(title => {
            if (/\s/.test(title.textContent.trim())) return;
            const style = window.getComputedStyle(title);
            const fontSize = Number.parseFloat(style.fontSize);
            const spacing = Number.parseFloat(style.letterSpacing) || 0;
            context.font = style.font;
            const measured = context.measureText(title.textContent).width + spacing * Math.max(0, title.textContent.length - 1);
            if (title.clientWidth && measured > title.clientWidth) {
                title.style.fontSize = `${Math.max(18, fontSize * title.clientWidth / measured)}px`;
            }
        });
    }

    init() {
        this.container = document.getElementById('vocabContent');
        if (!this.container) return;
        if (!this.initialized) {
            this.renderShell();
            this.bindEvents();
            this.initialized = true;
        }
        this.filterWords();
        this.render();
    }

    renderShell() {
        this.container.innerHTML = `
            <details class="vocab-toolbar control-panel" id="vocabFilters">
                <summary class="vocab-filter-toggle"><span>Filters</span><span class="filter-summary" id="vocabFilterSummary"></span></summary>
                <div class="vocab-filter-content">
                    <label class="search-wrap"><span class="eyebrow">FIND A WORD</span>
                        <input class="field" id="vocabSearch" type="search" placeholder="Search words, definitions..." autocomplete="off">
                    </label>
                    <div class="level-picker">
                        <span class="eyebrow">LEVEL</span>
                        <div class="segmented" role="group" aria-label="Vocabulary level">
                            <button type="button" data-level="both" aria-pressed="true">Both</button>
                            <button type="button" data-level="intermediate" aria-pressed="false">Intermediate</button>
                            <button type="button" data-level="advanced" aria-pressed="false">Advanced</button>
                        </div>
                    </div>
                    <div class="topic-filter">
                        <div class="topic-group"><span class="eyebrow">TOPICS</span><div id="topicChips" class="topic-chip-list"></div></div>
                        <details class="topic-group academic-topic-group">
                            <summary class="eyebrow">ACADEMIC <span>(5 categories)</span></summary>
                            <div id="academicTopicChips" class="topic-chip-list"></div>
                        </details>
                    </div>
                </div>
            </details>
            <div class="vocab-mode-row">
                <div class="segmented mode-segment" role="group" aria-label="Vocabulary study mode">
                    <button type="button" data-mode="browse" aria-pressed="true">Browse</button>
                    <button type="button" data-mode="flashcards" aria-pressed="false">Flashcards</button>
                    <button type="button" data-mode="quiz" aria-pressed="false">Quiz</button>
                </div>
                <p class="word-count" id="filteredCount" aria-live="polite"></p>
            </div>
            <div id="vocabView"></div>
            <p id="copyAnnouncement" class="sr-only" aria-live="polite" aria-atomic="true"></p>
            <p class="keyboard-hint" id="vocabKeyboardHint"></p>
        `;
        const topics = [...new Set(app.vocabularyData.map(item => item.topic))];
        const academicTopics = new Set(['Academic Verbs', 'Academic Adjectives', 'Academic Nouns', 'Linking Words', 'Trends & Data']);
        topics.forEach(topic => {
            const chips = this.container.querySelector(academicTopics.has(topic) ? '#academicTopicChips' : '#topicChips');
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'filter-chip';
            button.textContent = topic;
            button.dataset.topic = topic;
            button.setAttribute('aria-pressed', 'false');
            button.style.setProperty('--chip-color', window.TOPIC_COLORS[topic]);
            button.addEventListener('click', () => {
                if (!this.confirmQuizFilterChange()) return;
                if (this.topics.has(topic)) this.topics.delete(topic);
                else this.topics.add(topic);
                button.setAttribute('aria-pressed', String(this.topics.has(topic)));
                this.filterWords();
                this.render();
            });
            chips.appendChild(button);
        });
    }

    bindEvents() {
        this.container.querySelector('#vocabSearch').addEventListener('input', event => {
            const value = event.target.value.trim().toLocaleLowerCase();
            if (value === this.search) return;
            if (this.mode === 'quiz' && this.isQuizInProgress() && !this.searchFilterEditConfirmed) {
                if (!window.confirm('Changing filters will start a fresh quiz. Continue?')) {
                    event.target.value = this.search;
                    return;
                }
                this.searchFilterEditConfirmed = true;
            }
            this.search = value;
            this.filterWords();
            this.render();
        });
        this.container.querySelector('#vocabSearch').addEventListener('change', () => {
            this.searchFilterEditConfirmed = false;
        });
        this.container.querySelectorAll('[data-level]').forEach(button => button.addEventListener('click', () => {
            if (button.dataset.level === this.level || !this.confirmQuizFilterChange()) return;
            this.level = button.dataset.level;
            this.container.querySelectorAll('[data-level]').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
            this.filterWords();
            this.render();
        }));
        this.container.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => {
            const nextMode = button.dataset.mode;
            if (nextMode === 'quiz' && this.mode !== 'quiz') this.startQuiz();
            else if (nextMode !== 'quiz') this.mode = nextMode;
            if (this.mode !== 'browse') this.container.querySelector('#vocabFilters').open = false;
            this.container.querySelectorAll('[data-mode]').forEach(option => option.setAttribute('aria-pressed', String(option.dataset.mode === this.mode)));
            this.render();
        }));
        this.container.addEventListener('click', event => this.handleClick(event));
        this.container.addEventListener('submit', event => {
            if (!event.target.matches('.spelling-form')) return;
            event.preventDefault();
            this.checkSpelling();
        });
        document.addEventListener('keydown', event => this.handleKeyboard(event));
    }

    confirmQuizFilterChange() {
        return this.mode !== 'quiz' || !this.isQuizInProgress() || window.confirm('Changing filters will start a fresh quiz. Continue?');
    }

    isQuizInProgress() {
        return this.quizType === 'spell'
            ? this.spellingIndex < this.spellingQuiz.length
            : this.quizIndex < this.quiz.length;
    }

    filterWords() {
        this.browsePage = 1;
        this.flippedBrowseCards.clear();
        const filterSummary = this.container.querySelector('#vocabFilterSummary');
        if (filterSummary) {
            const filters = [
                this.level === 'both' ? 'Both levels' : `${this.level[0].toUpperCase()}${this.level.slice(1)}`,
                this.topics.size ? [...this.topics].join(', ') : 'All topics'
            ];
            if (this.search) filters.push(`Search: ${this.search}`);
            filterSummary.textContent = filters.join(' · ');
        }
        this.words = app.vocabularyData.filter(word =>
            (this.level === 'both' || word.level === this.level) &&
            (!this.topics.size || this.topics.has(word.topic)) &&
            (!this.search || [word.word, word.definition, word.arabicTranslation, word.topic].some(value => value.toLocaleLowerCase().includes(this.search)))
        );
        this.index = Math.min(this.index, Math.max(0, this.words.length - 1));
        this.container.querySelector('#filteredCount').textContent = `${this.words.length} ${this.words.length === 1 ? 'word' : 'words'}`;
        document.getElementById('vocabCount').textContent = app.vocabularyData.length;
        if (this.mode === 'quiz' && this.quizStarted) this.startQuiz(this.quizType);
    }

    render() {
        const view = this.container.querySelector('#vocabView');
        const focused = this.mode !== 'browse';
        document.getElementById('vocabulary').classList.toggle('vocab-focused', focused);
        document.querySelector('.app-shell').classList.toggle('vocab-focused', focused);
        if (!this.words.length && this.mode !== 'quiz') {
            view.innerHTML = '<div class="empty-state"><h2>No words match those filters.</h2><p>Try clearing a topic or changing your search.</p><button class="action-button primary" type="button" data-clear-filters>Clear filters</button></div>';
            this.container.querySelector('#vocabKeyboardHint').textContent = '';
            return;
        }
        if (this.mode === 'browse') this.renderBrowse(view);
        else if (this.mode === 'flashcards') this.renderFlashcard(view);
        else this.renderQuiz(view);
        this.fitWordTitles(view);
        this.container.querySelector('#vocabKeyboardHint').textContent =
            this.mode === 'flashcards' ? 'SPACE flip · ←/→ move · K know it · L still learning' :
            this.mode === 'quiz' && this.quizType === 'choose' && this.words.length >= 4 &&
            this.quiz.length && this.quizIndex < this.quiz.length && !this.quizAnswered
                ? 'Press 1–4 to choose an answer' : '';
    }

    renderBrowse(view) {
        const pageCount = Math.ceil(this.words.length / PAGE_SIZE);
        this.browsePage = Math.min(this.browsePage, Math.max(1, pageCount));
        const start = (this.browsePage - 1) * PAGE_SIZE;
        const pageWords = this.words.slice(start, start + PAGE_SIZE);
        const end = Math.min(start + pageWords.length, this.words.length);
        view.innerHTML = `<div class="bento-grid vocab-grid" id="vocabBrowseGrid" tabindex="-1">${pageWords.map((word, index) => {
            const flipped = this.flippedBrowseCards.has(String(word.id));
            const escapedWord = this.escapeAttr(word.word);
            return `
            <article class="word-card brutal-card ${flipped ? 'flipped' : ''} ${app.userData.vocabularyLearned.some(id => String(id) === String(word.id)) ? 'is-known' : ''}" data-card-id="${this.escapeAttr(word.id)}" tabindex="0" role="button" aria-label="Flip card for '${escapedWord}'" aria-pressed="${flipped}" style="--card-turn:${index % 2 ? '1deg' : '-1deg'}">
                <div class="word-card-inner">
                <div class="word-card-face word-card-front" aria-hidden="${flipped}" ${flipped ? 'inert' : ''}>
                    <span class="chip" style="--chip-color:${this.color(word.topic)}">${this.escape(word.topic)}</span>
                    <span class="tag">${this.escape(word.level)}</span>
                    ${app.userData.vocabularyLearned.some(id => String(id) === String(word.id)) ? '<span class="known-badge" aria-label="Known word">✓ Known</span>' : ''}
                    <h2 class="word-title">${this.escape(word.word)}</h2>
                    <p class="ipa">${this.escape(word.pronunciation)}</p>
                    <div class="card-actions">
                        <button class="icon-button speak-button" type="button" data-speak="${this.escapeAttr(word.id)}" aria-label="Hear ${this.escapeAttr(word.word)} pronounced">🔊</button>
                        ${this.copyButton(word.word)}
                    </div>
                    <p class="card-flip-hint">tap to flip</p>
                </div>
                <div class="word-card-face word-card-back" aria-hidden="${!flipped}" ${flipped ? '' : 'inert'}>
                    <p class="eyebrow">MEANING</p><p>${this.escape(word.definition)}</p>
                    <p class="arabic" lang="ar" dir="rtl">${this.escape(word.arabicTranslation)}</p>
                    <p class="example">${this.highlightExample(word.example, word.word)}</p>
                    <div class="card-actions">
                        <button class="icon-button speak-button" type="button" data-speak="${this.escapeAttr(word.id)}" aria-label="Hear ${this.escapeAttr(word.word)} pronounced">🔊</button>
                        ${this.copyButton(word.word)}
                    </div>
                    <button class="known-toggle" type="button" data-known="${this.escapeAttr(word.id)}">${this.isKnown(word.id) ? '✓ Known' : 'Mark known'}</button>
                    <p class="card-flip-hint">tap to flip back</p>
                </div>
                </div>
            </article>
        `}).join('')}</div>${pageCount > 1 ? this.renderPagination(pageCount, start + 1, end) : ''}`;
    }

    renderPagination(pageCount, firstWord, lastWord) {
        const pageItems = this.paginationItems(pageCount);
        const pageButtons = pageItems.map(item => item === 'ellipsis'
            ? '<span class="pagination-ellipsis" aria-hidden="true">…</span>'
            : `<button class="pagination-page" type="button" data-page="${item}" aria-label="Page ${item}"${item === this.browsePage ? ' aria-current="page"' : ''}>${item}</button>`
        ).join('');
        return `
            <nav class="vocab-pagination" aria-label="Vocabulary pages">
                <button class="pagination-prev" type="button" data-page="${this.browsePage - 1}" ${this.browsePage === 1 ? 'disabled' : ''}>Prev</button>
                <span class="pagination-pages">${pageButtons}</span>
                <button class="pagination-next" type="button" data-page="${this.browsePage + 1}" ${this.browsePage === pageCount ? 'disabled' : ''}>Next</button>
                <span class="pagination-desktop-label" aria-live="polite">Showing ${firstWord}–${lastWord} of ${this.words.length} words</span>
                <span class="pagination-mobile-label" aria-live="polite">Page ${this.browsePage} of ${pageCount}</span>
            </nav>`;
    }

    paginationItems(pageCount) {
        if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
        const pages = new Set([1, pageCount]);
        for (let page = Math.max(2, this.browsePage - 2); page <= Math.min(pageCount - 1, this.browsePage + 2); page++) {
            pages.add(page);
        }
        const items = [];
        let previous = 0;
        [...pages].sort((a, b) => a - b).forEach(page => {
            if (page - previous === 2) items.push(previous + 1);
            else if (page - previous > 2) items.push('ellipsis');
            items.push(page);
            previous = page;
        });
        return items;
    }

    setBrowsePage(page) {
        const pageCount = Math.ceil(this.words.length / PAGE_SIZE);
        if (!Number.isInteger(page) || page < 1 || page > pageCount || page === this.browsePage) return;
        this.browsePage = page;
        this.flippedBrowseCards.clear();
        this.render();
        const grid = this.container.querySelector('#vocabBrowseGrid');
        grid?.focus({ preventScroll: true });
        grid?.scrollIntoView({
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
            block: 'start'
        });
    }

    renderFlashcard(view) {
        const word = this.words[this.index];
        view.innerHTML = `
            <div class="flash-focus">
                <article class="focus-card ${this.flipped ? 'flipped' : ''}" style="--card-turn:-.6deg" tabindex="0" role="button" aria-label="Flip card for '${this.escapeAttr(word.word)}'" aria-pressed="${this.flipped}" data-focus-card>
                    <div class="focus-card-face focus-card-front" aria-hidden="${this.flipped}" ${this.flipped ? 'inert' : ''}>
                        <div class="focus-card-meta"><span class="chip" style="--chip-color:${this.color(word.topic)}">${this.escape(word.topic)}</span><span class="tag">${this.escape(word.level)}</span></div>
                        <h2 class="word-title">${this.escape(word.word)}</h2><p class="ipa">${this.escape(word.pronunciation)}</p>
                        <div class="card-actions">
                            <button class="icon-button speak-button" type="button" data-speak="${this.escapeAttr(word.id)}" aria-label="Hear ${this.escapeAttr(word.word)} pronounced">🔊</button>
                            ${this.copyButton(word.word)}
                        </div>
                        <p class="card-flip-hint">tap to flip</p>
                    </div>
                    <div class="focus-card-face focus-card-answer" aria-hidden="${!this.flipped}" ${this.flipped ? '' : 'inert'}>
                        <p class="eyebrow">DEFINITION</p><p class="focus-definition">${this.escape(word.definition)}</p>
                        <p class="arabic" lang="ar" dir="rtl">${this.escape(word.arabicTranslation)}</p>
                        <p class="example">${this.highlightExample(word.example, word.word)}</p>
                        <div class="card-actions">
                            <button class="icon-button speak-button" type="button" data-speak="${this.escapeAttr(word.id)}" aria-label="Hear ${this.escapeAttr(word.word)} pronounced">🔊</button>
                            ${this.copyButton(word.word)}
                        </div>
                        <p class="card-flip-hint">tap to flip back</p>
                    </div>
                </article>
                <div class="flash-controls">
                    <button class="action-button" type="button" data-flash="prev" aria-label="Previous word">← Previous</button>
                    <span class="mono-counter">${this.index + 1} / ${this.words.length}</span>
                    <button class="action-button" type="button" data-flash="next" aria-label="Next word">Next →</button>
                </div>
                <div class="known-controls">
                    <button class="action-button know-button" type="button" data-know="true">✓ I know it <kbd>K</kbd></button>
                    <button class="action-button learning-button" type="button" data-know="false">Still learning <kbd>L</kbd></button>
                    <label class="shuffle-toggle"><input type="checkbox" id="shuffleWords"> Shuffle</label>
                </div>
            </div>`;
    }

    startQuizType(type, selectedWords = this.words) {
        this.mode = 'quiz';
        this.quizType = type;
        const pool = this.shuffle([...selectedWords]);
        this.quizStarted = true;
        if (type === 'spell') {
            this.spellingQuiz = pool.slice(0, Math.min(10, pool.length));
            this.spellingIndex = 0;
            this.spellingScore = 0;
            this.spellingMissed = [];
            this.spellingHintsUsed = 0;
            this.spellingAnswered = false;
            this.spellingCorrect = false;
            this.spellingTyped = '';
            return;
        }
        this.quiz = pool.slice(0, Math.min(10, pool.length));
        this.quizIndex = 0;
        this.quizScore = 0;
        this.missed = [];
        this.quizAnswered = false;
        this.quizOptionsForCurrent = null;
        this.quizCorrect = false;
    }

    startQuiz(type = this.quizType, selectedWords = this.words) {
        this.startQuizType(type, selectedWords);
    }

    renderQuiz(view) {
        const scope = this.quizScope();
        const tabs = `
            <div class="quiz-mode-control">
                <div class="segmented" role="group" aria-label="Quiz type">
                    <button type="button" data-quiz-type="choose" aria-pressed="${this.quizType === 'choose'}" ${this.words.length < 4 ? 'disabled' : ''}>Choose meaning</button>
                    <button type="button" data-quiz-type="spell" aria-pressed="${this.quizType === 'spell'}">Spell it</button>
                </div>
                <p class="quiz-scope" aria-live="polite">${this.escape(scope)}</p>
                ${this.words.length < 4 ? `<p class="notice quiz-availability" role="status">Choose meaning is disabled: it needs at least 4 words; this filtered pool has ${this.words.length}.</p>` : ''}
            </div>`;
        if (this.quizType === 'spell') {
            this.renderSpellingQuiz(view, tabs);
            return;
        }
        if (this.words.length < 4) {
            view.innerHTML = `${tabs}<div class="empty-state"><h2>Choose meaning is unavailable.</h2><p>Adjust your filters or continue with Spell it.</p></div>`;
            return;
        }
        if (!this.quiz.length) {
            view.innerHTML = `${tabs}<div class="empty-state"><h2>${this.words.length < 4 ? 'Choose meaning needs at least 4 words.' : 'No words to quiz yet.'}</h2><p>Adjust your filters and try again, or choose Spell it.</p></div>`;
            return;
        }
        if (this.quizIndex >= this.quiz.length) {
            view.innerHTML = `
                ${tabs}
                <section class="quiz-result brutal-card">
                    <span class="stamp">${this.quizScore === this.quiz.length ? 'Perfect!' : 'Quiz complete'}</span>
                    <h2>${this.quizScore} / ${this.quiz.length}</h2><p>Correct answers</p>
                    ${this.missed.length ? `<h3>Words to revisit</h3><ul>${this.missed.map(word => `<li><strong>${this.escape(word.word)}</strong> — <span lang="ar" dir="rtl" class="arabic">${this.escape(word.arabicTranslation)}</span></li>`).join('')}</ul>` : '<p>All clear. You got every answer right.</p>'}
                    <button class="action-button primary" type="button" data-quiz="again">Try another 10</button>
                </section>`;
            return;
        }
        const word = this.quiz[this.quizIndex];
        if (!this.quizOptionsForCurrent) this.quizOptionsForCurrent = this.quizOptions(word);
        const answers = this.quizOptionsForCurrent;
        view.innerHTML = `
            ${tabs}
            <section class="quiz-card brutal-card">
                <div class="quiz-topline"><span class="eyebrow">ARABIC MEANING</span><span class="mono-counter">${this.quizIndex + 1} / ${this.quiz.length}</span></div>
                <h2 class="word-title">${this.escape(word.word)}</h2><p class="ipa">${this.escape(word.pronunciation)}</p>
                <div class="quiz-answer-grid">${answers.map((option, index) => `<button type="button" class="quiz-answer ${this.quizAnswered && option.id === word.id ? 'correct' : ''} ${this.quizAnswered && option.id !== word.id && index === this.selectedQuizIndex ? 'incorrect' : ''}" data-answer="${index}" ${this.quizAnswered ? 'disabled' : ''}><kbd>${index + 1}</kbd><span lang="ar" dir="rtl" class="arabic">${this.escape(option.arabicTranslation)}</span></button>`).join('')}</div>
                <p id="quizNotice" class="notice" aria-live="polite" ${this.quizAnswered ? '' : 'hidden'}>${this.quizAnswered ? (this.quizCorrect ? 'Correct — nicely done!' : `Not quite. The meaning is ${this.escape(word.arabicTranslation)}.`) : ''}</p>
                ${this.quizAnswered ? '<button class="action-button primary" type="button" data-quiz="next">Next word →</button>' : ''}
            </section>`;
    }

    quizOptions(word) {
        const sameTopic = this.words.filter(item => item.topic === word.topic && item.id !== word.id && item.arabicTranslation !== word.arabicTranslation);
        const any = this.words.filter(item => item.id !== word.id && item.arabicTranslation !== word.arabicTranslation);
        const distractors = [...sameTopic.sort(() => Math.random() - .5), ...any.sort(() => Math.random() - .5)];
        const unique = [];
        for (const option of distractors) {
            if (!unique.some(item => item.arabicTranslation === option.arabicTranslation)) unique.push(option);
            if (unique.length === 3) break;
        }
        return [word, ...unique].sort(() => Math.random() - .5);
    }

    quizScope() {
        const topics = [...this.topics];
        const parts = [
            topics.length ? topics.join(', ') : 'All topics',
            this.level === 'both' ? '' : this.level,
            this.search ? `Search: ${this.search}` : ''
        ].filter(Boolean);
        return `Quiz scope: ${parts.join(' · ')} · ${this.words.length} ${this.words.length === 1 ? 'word' : 'words'}`;
    }

    renderSpellingQuiz(view, tabs) {
        const questions = this.spellingQuiz;
        if (!questions.length) {
            view.innerHTML = `${tabs}<div class="empty-state"><h2>No words to spell yet.</h2><p>Adjust your filters and try again.</p></div>`;
            return;
        }
        if (this.spellingIndex >= questions.length) {
            view.innerHTML = `
                ${tabs}
                <section class="quiz-result spelling-result brutal-card">
                    <span class="stamp">${this.spellingScore === questions.length ? 'Perfect!' : 'Quiz complete'}</span>
                    <h2>${this.spellingScore} / ${questions.length}</h2><p>Correct spellings</p>
                    ${this.spellingMissed.length ? `<h3>Words to revisit</h3><ul>${this.spellingMissed.map(item => `<li><strong>${this.escape(item.word.word)}</strong> — you typed <code>${this.escape(item.typed || '(skipped)')}</code>; ${item.hintsUsed} hint${item.hintsUsed === 1 ? '' : 's'} used</li>`).join('')}</ul><button class="action-button" type="button" data-spelling="retry">Retry missed words only</button>` : '<p>All clear. You spelled every word correctly.</p>'}
                    <button class="action-button primary" type="button" data-spelling="new">New quiz</button>
                </section>`;
            return;
        }
        const word = questions[this.spellingIndex];
        const isAnswered = this.spellingAnswered;
        const feedback = isAnswered ? this.renderSpellingFeedback(word) : '';
        view.innerHTML = `
            ${tabs}
            <section class="quiz-card spelling-card brutal-card">
                <div class="quiz-topline"><span class="eyebrow">SPELL THE WORD</span><span class="mono-counter">${this.spellingIndex + 1} / ${questions.length} · Score ${this.spellingScore}</span></div>
                <div class="spelling-definition-card">
                    <div class="spelling-word-meta"><span class="chip" style="--chip-color:${this.color(word.topic)}">${this.escape(word.topic)}</span><span class="tag">${this.escape(word.level)}</span></div>
                    <p>${this.escape(this.maskDefinition(word.definition, word.word))}</p>
                </div>
                ${!isAnswered ? `<div class="spelling-hints">
                    <button class="hint-button" type="button" data-spelling="hint-pattern" ${this.spellingHintsUsed >= 1 ? 'disabled' : ''}>Hint 1 · Letter pattern</button>
                    <button class="hint-button" type="button" data-spelling="hint-arabic" ${this.spellingHintsUsed >= 2 ? 'disabled' : ''}>Hint 2 · Arabic</button>
                </div>
                <div id="spellingHint" class="spelling-hint-content" aria-live="polite">${this.renderSpellingHints(word)}</div>
                <form class="spelling-form">
                    <label class="spelling-input-label" for="spellingAnswer">Type the word</label>
                    <input class="field spelling-input" id="spellingAnswer" name="spellingAnswer" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" autofocus>
                    <button class="action-button primary" type="submit">Check</button>
                    <button class="action-button spelling-skip" type="button" data-spelling="skip">Show answer / Skip</button>
                </form>` : feedback}
                ${isAnswered ? '<button class="action-button primary spelling-next" type="button" data-spelling="next">Next</button>' : ''}
            </section>`;
        if (!isAnswered) {
            const input = view.querySelector('#spellingAnswer');
            input?.focus({ preventScroll: true });
            input?.scrollIntoView({
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                block: 'center'
            });
        }
    }

    renderSpellingHints(word) {
        const parts = [];
        if (this.spellingHintsUsed >= 1) {
            const pattern = word.word.split(/([ -])/).map(part => part === ' '
                ? '   '
                : part === '-' ? ' - ' : [...part].map((character, index) => index === 0 ? this.escape(character) : '_').join(' ')
            ).join('');
            const count = word.word.replace(/[^a-z]/gi, '').length;
            parts.push(`<p class="letter-pattern"><span>${pattern}</span> <small>(${count} letters)</small></p>`);
        }
        if (this.spellingHintsUsed >= 2) {
            parts.push(`<p class="arabic spelling-arabic-hint" lang="ar" dir="rtl">${this.escape(word.arabicTranslation)}</p>`);
        }
        return parts.join('');
    }

    renderSpellingFeedback(word) {
        const correct = this.spellingCorrect;
        const answerDetail = `<div class="spelling-answer-detail"><p class="ipa">${this.escape(word.pronunciation)}</p>
            <button class="icon-button speak-button" type="button" data-speak="${this.escapeAttr(word.id)}" aria-label="Hear ${this.escapeAttr(word.word)} pronounced">🔊</button>
            ${this.copyButton(word.word)}
        </div>`;
        const result = correct ? '<span class="stamp spelling-stamp correct-stamp">Correct</span>' :
            '<span class="stamp spelling-stamp wrong-stamp">Not quite</span>';
        const spellingDiff = `<div class="spelling-diff" aria-label="Spelling comparison">
            <p><strong>Your answer</strong><code>${this.diffMarkup(this.spellingTyped, word.word, 'typed')}</code></p>
            <p><strong>Correct spelling</strong><code>${this.diffMarkup(word.word, this.spellingTyped, 'correct')}</code></p>
        </div>`;
        return `<div class="spelling-feedback" aria-live="polite" role="status">
            ${result}
            ${correct ? answerDetail : `<details class="spelling-review"><summary>Review spelling and example</summary>
                ${spellingDiff}
                ${answerDetail}
                <p class="example">${this.highlightExample(word.example, word.word)}</p>
            </details>`}
        </div>`;
    }

    maskDefinition(definition, word) {
        const target = String(word);
        const candidates = new Set([target]);
        if (target.includes(' ')) candidates.add(target.split(/\s+/).pop());
        if (target.includes('-')) candidates.add(target.replace(/-/g, ''));
        const stems = [...candidates].flatMap(candidate => {
            if (!/^[a-z]+$/i.test(candidate)) return [];
            return Array.from({ length: Math.max(0, candidate.length - 4) }, (_, index) =>
                candidate.slice(0, candidate.length - index) + '\\w*'
            );
        });
        stems.forEach(stem => candidates.add(stem));
        const pattern = [...candidates].sort((a, b) => b.length - a.length)
            .map(value => value.includes('\\w*') ? value : value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
            .join('|');
        return pattern ? String(definition).replace(new RegExp(`\\b(?:${pattern})\\b`, 'gi'), '_____') : String(definition);
    }

    normalizeSpelling(value) {
        return String(value).trim().toLocaleLowerCase().replace(/-/g, ' ').replace(/\s+/g, ' ');
    }

    checkSpelling() {
        if (this.spellingAnswered || !this.spellingQuiz[this.spellingIndex]) return;
        const input = this.container.querySelector('#spellingAnswer');
        this.spellingTyped = input.value;
        this.answerSpelling(this.normalizeSpelling(this.spellingTyped) === this.normalizeSpelling(this.spellingQuiz[this.spellingIndex].word));
    }

    answerSpelling(correct) {
        const word = this.spellingQuiz[this.spellingIndex];
        if (!word || this.spellingAnswered) return;
        this.spellingCorrect = correct;
        this.spellingAnswered = true;
        if (correct) this.spellingScore++;
        else this.spellingMissed.push({ word, typed: this.spellingTyped, hintsUsed: this.spellingHintsUsed });
        this.render();
    }

    diffMarkup(first, second, side) {
        const left = [...this.normalizeSpelling(first)];
        const right = [...this.normalizeSpelling(second)];
        const rows = Array.from({ length: left.length + 1 }, () => Array(right.length + 1).fill(0));
        for (let i = left.length; i >= 0; i--) {
            for (let j = right.length; j >= 0; j--) {
                if (i === left.length) rows[i][j] = right.length - j;
                else if (j === right.length) rows[i][j] = left.length - i;
                else if (left[i] === right[j]) rows[i][j] = rows[i + 1][j + 1];
                else rows[i][j] = 1 + Math.min(rows[i + 1][j + 1], rows[i + 1][j], rows[i][j + 1]);
            }
        }
        const output = [];
        let i = 0;
        let j = 0;
        while (i < left.length || j < right.length) {
            if (i < left.length && j < right.length && left[i] === right[j]) {
                output.push(this.escape(left[i]));
                i++;
                j++;
            } else if (i < left.length && j < right.length && rows[i][j] === 1 + rows[i + 1][j + 1]) {
                output.push(`<span class="diff-wrong">${this.escape(left[i])}</span>`);
                i++;
                j++;
            } else if (i < left.length && rows[i][j] === 1 + rows[i + 1][j]) {
                output.push(`<span class="${side === 'typed' ? 'diff-extra' : 'diff-missing'}">${this.escape(left[i])}</span>`);
                i++;
            } else {
                output.push(`<span class="${side === 'typed' ? 'diff-missing' : 'diff-extra'}" aria-label="missing letter">_</span>`);
                j++;
            }
        }
        return output.join('');
    }

    shuffle(items) {
        for (let index = items.length - 1; index > 0; index--) {
            const swap = Math.floor(Math.random() * (index + 1));
            [items[index], items[swap]] = [items[swap], items[index]];
        }
        return items;
    }

    handleClick(event) {
        const target = event.target.closest('button, a');
        if (target) {
            if (target.dataset.clearFilters !== undefined) this.clearFilters();
            else if (target.dataset.speak) this.speak(target.dataset.speak);
            else if (target.dataset.copyWord !== undefined) this.copyWord(target, target.dataset.copyWord);
            else if (target.dataset.quizType === 'spell') {
                this.startQuiz('spell');
                this.render();
            } else if (target.dataset.quizType === 'choose' && this.words.length >= 4) {
                this.startQuiz('choose');
                this.render();
            } else if (target.dataset.spelling === 'hint-pattern' && this.spellingHintsUsed < 1) {
                this.spellingHintsUsed = 1;
                this.container.querySelector('#spellingHint').innerHTML = this.renderSpellingHints(this.spellingQuiz[this.spellingIndex]);
                target.disabled = true;
            } else if (target.dataset.spelling === 'hint-arabic' && this.spellingHintsUsed < 2) {
                this.spellingHintsUsed = 2;
                this.container.querySelector('#spellingHint').innerHTML = this.renderSpellingHints(this.spellingQuiz[this.spellingIndex]);
                this.container.querySelector('[data-spelling="hint-pattern"]').disabled = true;
                target.disabled = true;
            } else if (target.dataset.spelling === 'skip') {
                this.spellingTyped = '';
                this.answerSpelling(false);
            } else if (target.dataset.spelling === 'next') {
                this.spellingIndex++;
                this.spellingHintsUsed = 0;
                this.spellingAnswered = false;
                this.spellingCorrect = false;
                this.spellingTyped = '';
                this.render();
            } else if (target.dataset.spelling === 'retry') {
                const missedWords = this.spellingMissed.map(item => item.word);
                this.startQuiz('spell', missedWords);
                this.render();
            } else if (target.dataset.spelling === 'new') {
                this.startQuiz('spell');
                this.render();
            }
            else if (target.dataset.known) {
                this.markKnown(target.dataset.known, !this.isKnown(target.dataset.known));
            } else if (target.dataset.flash) {
                this.move(target.dataset.flash === 'next' ? 1 : -1);
            } else if (target.dataset.know) {
                this.markKnown(this.words[this.index].id, target.dataset.know === 'true');
                this.move(1);
            } else if (target.dataset.answer !== undefined) {
                this.answerQuiz(Number(target.dataset.answer));
            } else if (target.dataset.quiz === 'next') {
                this.quizIndex++;
                this.quizAnswered = false;
                this.quizOptionsForCurrent = null;
                this.render();
            } else if (target.dataset.quiz === 'again') {
                this.startQuiz();
                this.render();
            } else if (target.dataset.page) {
                this.setBrowsePage(Number(target.dataset.page));
            }
            return;
        }

        const card = event.target.closest('.word-card, .focus-card');
        if (card) this.toggleCard(card);
    }

    answerQuiz(selectedIndex) {
        if (this.quizAnswered) return;
        const current = this.quiz[this.quizIndex];
        const options = this.quizOptionsForCurrent;
        const correct = options?.[selectedIndex]?.id === current.id;
        if (correct) this.quizScore++;
        else this.missed.push(current);
        this.quizAnswered = true;
        this.quizCorrect = correct;
        this.selectedQuizIndex = selectedIndex;
        this.render();
    }

    move(offset) {
        const restoreFocus = this.mode === 'flashcards' && Boolean(document.activeElement.closest('.focus-card'));
        const shuffle = this.container.querySelector('#shuffleWords')?.checked;
        if (shuffle && offset > 0) this.index = Math.floor(Math.random() * this.words.length);
        else this.index = (this.index + offset + this.words.length) % this.words.length;
        this.flipped = false;
        this.render();
        if (restoreFocus) this.container.querySelector('.focus-card')?.focus({ preventScroll: true });
    }

    markKnown(id, known) {
        const word = app.vocabularyData.find(item => String(item.id) === String(id));
        if (!word) return;
        const focusCard = document.activeElement.closest('.focus-card');
        const browseCard = document.activeElement.closest('.word-card');
        if (known) app.markVocabularyLearned(word.id);
        else {
            app.userData.vocabularyLearned = app.userData.vocabularyLearned.filter(wordId => String(wordId) !== String(word.id));
            app.saveUserData();
        }
        this.render();
        if (focusCard) this.container.querySelector('.focus-card')?.focus({ preventScroll: true });
        else if (browseCard) {
            [...this.container.querySelectorAll('.word-card')].find(card => card.dataset.cardId === browseCard.dataset.cardId)
                ?.focus({ preventScroll: true });
        }
        app.updateUI();
    }

    handleKeyboard(event) {
        if (!document.getElementById('vocabulary')?.classList.contains('active')) return;
        if (this.mode === 'quiz' && this.quizType === 'spell' && event.key === 'Enter') {
            if (event.target.closest('.spelling-form') && !this.spellingAnswered) {
                event.preventDefault();
                this.checkSpelling();
            } else if (this.spellingAnswered && !event.target.matches('button')) {
                event.preventDefault();
                this.advanceSpelling();
            }
            return;
        }
        const card = event.target.closest('.word-card, .focus-card');
        if (card && event.target === card && (event.key === 'Enter' || event.code === 'Space')) {
            event.preventDefault();
            this.toggleCard(card);
            return;
        }

        if (event.target.matches('input, textarea, select, [contenteditable="true"]')) return;
        const interactiveTarget = event.target.closest('button, a');
        if (interactiveTarget?.matches('[data-copy-word]')) return;
        if (interactiveTarget && (event.key === 'Enter' || event.code === 'Space')) return;
        if (this.mode === 'quiz' && !this.quizAnswered && /^[1-4]$/.test(event.key)) {
            const option = this.container.querySelector(`[data-answer="${Number(event.key) - 1}"]`);
            if (option) this.answerQuiz(Number(event.key) - 1);
            return;
        }
        if (this.mode !== 'flashcards') return;
        if (event.code === 'Space') {
            event.preventDefault();
            const focusCard = this.container.querySelector('.focus-card');
            if (focusCard) this.toggleCard(focusCard);
        }
        else if (event.key === 'ArrowRight') this.move(1);
        else if (event.key === 'ArrowLeft') this.move(-1);
        else if (event.key.toLowerCase() === 'k') {
            this.markKnown(this.words[this.index].id, true);
            this.move(1);
        } else if (event.key.toLowerCase() === 'l') {
            this.markKnown(this.words[this.index].id, false);
            this.move(1);
        }
    }

    advanceSpelling() {
        this.spellingIndex++;
        this.spellingHintsUsed = 0;
        this.spellingAnswered = false;
        this.spellingCorrect = false;
        this.spellingTyped = '';
        this.render();
    }

    toggleCard(card) {
        const flipped = !card.classList.contains('flipped');
        this.setCardFlipState(card, flipped);
        if (card.classList.contains('word-card')) {
            this.flippedBrowseCards[flipped ? 'add' : 'delete'](card.dataset.cardId);
        } else {
            this.flipped = flipped;
        }
    }

    setCardFlipState(card, flipped) {
        card.classList.toggle('flipped', flipped);
        card.setAttribute('aria-pressed', String(flipped));
        const front = card.querySelector('.word-card-front, .focus-card-front');
        const back = card.querySelector('.word-card-back, .focus-card-answer');
        if (!front || !back) return;
        front.setAttribute('aria-hidden', String(flipped));
        front.inert = flipped;
        back.setAttribute('aria-hidden', String(!flipped));
        back.inert = !flipped;
    }

    speak(id) {
        const word = app.vocabularyData.find(item => String(item.id) === String(id));
        if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
            window.alert('Speech playback is not supported in this browser.');
            return;
        }
        const utterance = new SpeechSynthesisUtterance(word.word);
        utterance.lang = 'en-GB';
        utterance.rate = .85;
        window.speechSynthesis.speak(utterance);
    }

    copyButton(word) {
        const label = `Copy '${word}'`;
        return `<button class="icon-button copy-button" type="button" data-copy-word="${this.escapeAttr(word)}" aria-label="${this.escapeAttr(label)}">📋</button>`;
    }

    async copyWord(button, word) {
        try {
            if (navigator.clipboard?.writeText) {
                try {
                    await navigator.clipboard.writeText(word);
                } catch (clipboardError) {
                    try {
                        this.copyTextFallback(word);
                    } catch (fallbackError) {
                        console.error('Unable to copy vocabulary word:', { clipboardError, fallbackError });
                        this.announceCopy('Copy failed. Please copy the word manually.');
                        return;
                    }
                }
            } else {
                this.copyTextFallback(word);
            }
        } catch (error) {
            console.error('Unable to copy vocabulary word:', error);
            this.announceCopy('Copy failed. Please copy the word manually.');
            return;
        }

        const announcement = this.container.querySelector('#copyAnnouncement');
        if (announcement) {
            announcement.textContent = '';
            window.requestAnimationFrame(() => { announcement.textContent = `Copied ${word}`; });
        }
        const previousTimer = this.copyResetTimers.get(button);
        if (previousTimer) window.clearTimeout(previousTimer);
        button.textContent = 'Copied ✓';
        button.setAttribute('aria-label', 'Copied ✓');
        this.copyResetTimers.set(button, window.setTimeout(() => {
            if (!button.isConnected) return;
            button.textContent = '📋';
            button.setAttribute('aria-label', `Copy '${word}'`);
        }, 1500));
    }

    copyTextFallback(text) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.setAttribute('aria-hidden', 'true');
        textarea.tabIndex = -1;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        const activeElement = document.activeElement;
        let copied;
        try {
            textarea.select();
            copied = document.execCommand('copy');
        } finally {
            textarea.remove();
            if (activeElement?.isConnected) activeElement.focus({ preventScroll: true });
        }
        if (!copied) throw new Error('The browser refused to copy the selected word.');
    }

    announceCopy(message) {
        const announcement = this.container.querySelector('#copyAnnouncement');
        if (!announcement) return;
        announcement.textContent = '';
        window.requestAnimationFrame(() => { announcement.textContent = message; });
    }

    color(topic) { return window.TOPIC_COLORS[topic] || '#FFFFFF'; }
    isKnown(id) { return app.userData.vocabularyLearned.some(wordId => String(wordId) === String(id)); }
    escape(value) { return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]); }
    escapeAttr(value) { return this.escape(value); }
    highlightExample(example, word) {
        const escaped = this.escape(example);
        const text = String(example);
        const target = String(word);
        const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const exactPattern = new RegExp(`\\b(${escapeRegex(target)})\\b`, 'ig');
        if (exactPattern.test(text)) return escaped.replace(exactPattern, '<mark>$1</mark>');

        for (let length = target.length - 1; length >= 5; length--) {
            const stem = target.slice(0, length);
            const variantPattern = new RegExp(`\\b(${escapeRegex(stem)}\\w*)\\b`, 'ig');
            if (variantPattern.test(text)) return escaped.replace(variantPattern, '<mark>$1</mark>');
        }
        return escaped;
    }
}

window.vocabularyModule = new VocabularyModule();
