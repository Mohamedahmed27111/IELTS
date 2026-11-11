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
            <div class="vocab-toolbar control-panel">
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
                <div class="topic-filter"><span class="eyebrow">TOPICS · SELECT ANY</span><div id="topicChips" class="topic-chip-list"></div></div>
            </div>
            <div class="vocab-mode-row">
                <div class="segmented mode-segment" role="group" aria-label="Vocabulary study mode">
                    <button type="button" data-mode="browse" aria-pressed="true">Browse</button>
                    <button type="button" data-mode="flashcards" aria-pressed="false">Flashcards</button>
                    <button type="button" data-mode="quiz" aria-pressed="false">Quiz</button>
                </div>
                <p class="word-count" id="filteredCount" aria-live="polite"></p>
            </div>
            <div id="vocabView"></div>
            <p class="keyboard-hint" id="vocabKeyboardHint"></p>
        `;
        const topics = [...new Set(app.vocabularyData.map(item => item.topic))];
        const chips = this.container.querySelector('#topicChips');
        topics.forEach(topic => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'filter-chip';
            button.textContent = topic;
            button.dataset.topic = topic;
            button.setAttribute('aria-pressed', 'false');
            button.style.setProperty('--chip-color', window.TOPIC_COLORS[topic]);
            button.addEventListener('click', () => {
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
            this.search = event.target.value.trim().toLocaleLowerCase();
            this.filterWords();
            this.render();
        });
        this.container.querySelectorAll('[data-level]').forEach(button => button.addEventListener('click', () => {
            this.level = button.dataset.level;
            this.container.querySelectorAll('[data-level]').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
            this.filterWords();
            this.render();
        }));
        this.container.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => {
            const nextMode = button.dataset.mode;
            if (nextMode === 'quiz' && this.mode !== 'quiz') this.startQuiz();
            else this.mode = nextMode;
            this.container.querySelectorAll('[data-mode]').forEach(option => option.setAttribute('aria-pressed', String(option.dataset.mode === this.mode)));
            this.render();
        }));
        this.container.addEventListener('click', event => this.handleClick(event));
        document.addEventListener('keydown', event => this.handleKeyboard(event));
    }

    filterWords() {
        this.browsePage = 1;
        this.flippedBrowseCards.clear();
        this.words = app.vocabularyData.filter(word =>
            (this.level === 'both' || word.level === this.level) &&
            (!this.topics.size || this.topics.has(word.topic)) &&
            (!this.search || [word.word, word.definition, word.arabicTranslation, word.topic].some(value => value.toLocaleLowerCase().includes(this.search)))
        );
        this.index = Math.min(this.index, Math.max(0, this.words.length - 1));
        this.container.querySelector('#filteredCount').textContent = `${this.words.length} ${this.words.length === 1 ? 'word' : 'words'}`;
        document.getElementById('vocabCount').textContent = app.vocabularyData.length;
    }

    render() {
        const view = this.container.querySelector('#vocabView');
        if (!this.words.length) {
            view.innerHTML = '<div class="empty-state"><h2>No words match those filters.</h2><p>Try clearing a topic or changing your search.</p></div>';
            this.container.querySelector('#vocabKeyboardHint').textContent = '';
            return;
        }
        if (this.mode === 'browse') this.renderBrowse(view);
        else if (this.mode === 'flashcards') this.renderFlashcard(view);
        else this.renderQuiz(view);
        this.container.querySelector('#vocabKeyboardHint').textContent =
            this.mode === 'flashcards' ? 'SPACE flip · ←/→ move · K know it · L still learning' :
            this.mode === 'quiz' && this.quiz.length ? 'Press 1–4 to choose an answer' : '';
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
            <article class="word-card brutal-card ${flipped ? 'flipped' : ''} ${app.userData.vocabularyLearned.includes(word.id) ? 'is-known' : ''}" data-card-id="${this.escapeAttr(word.id)}" tabindex="0" role="button" aria-label="Flip card for '${escapedWord}'" aria-pressed="${flipped}" style="--card-turn:${index % 2 ? '1deg' : '-1deg'}">
                <div class="word-card-inner">
                <div class="word-card-face word-card-front" aria-hidden="${flipped}" ${flipped ? 'inert' : ''}>
                    <span class="chip" style="--chip-color:${this.color(word.topic)}">${this.escape(word.topic)}</span>
                    <span class="tag">${this.escape(word.level)}</span>
                    <h2>${this.escape(word.word)}</h2>
                    <p class="ipa">${this.escape(word.pronunciation)}</p>
                    <button class="icon-button speak-button" type="button" data-speak="${this.escapeAttr(word.id)}" aria-label="Hear ${this.escapeAttr(word.word)} pronounced">🔊</button>
                    <p class="card-flip-hint">tap to flip</p>
                </div>
                <div class="word-card-face word-card-back" aria-hidden="${!flipped}" ${flipped ? '' : 'inert'}>
                    <p class="eyebrow">MEANING</p><p>${this.escape(word.definition)}</p>
                    <p class="arabic" lang="ar" dir="rtl">${this.escape(word.arabicTranslation)}</p>
                    <p class="example">${this.highlightExample(word.example, word.word)}</p>
                    <button class="icon-button speak-button" type="button" data-speak="${this.escapeAttr(word.id)}" aria-label="Hear ${this.escapeAttr(word.word)} pronounced">🔊</button>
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
                        <h2>${this.escape(word.word)}</h2><p class="ipa">${this.escape(word.pronunciation)}</p>
                        <button class="icon-button speak-button" type="button" data-speak="${this.escapeAttr(word.id)}" aria-label="Hear ${this.escapeAttr(word.word)} pronounced">🔊</button>
                        <p class="card-flip-hint">tap to flip</p>
                    </div>
                    <div class="focus-card-face focus-card-answer" aria-hidden="${!this.flipped}" ${this.flipped ? '' : 'inert'}>
                        <p class="eyebrow">DEFINITION</p><p class="focus-definition">${this.escape(word.definition)}</p>
                        <p class="arabic" lang="ar" dir="rtl">${this.escape(word.arabicTranslation)}</p>
                        <p class="example">${this.highlightExample(word.example, word.word)}</p>
                        <button class="icon-button speak-button" type="button" data-speak="${this.escapeAttr(word.id)}" aria-label="Hear ${this.escapeAttr(word.word)} pronounced">🔊</button>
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

    startQuiz() {
        this.mode = 'quiz';
        const pool = [...this.words].sort(() => Math.random() - .5);
        this.quiz = pool.slice(0, Math.min(10, pool.length));
        this.quizIndex = 0;
        this.quizScore = 0;
        this.missed = [];
        this.quizAnswered = false;
        this.quizOptionsForCurrent = null;
        this.quizCorrect = false;
    }

    renderQuiz(view) {
        if (!this.quiz.length) {
            view.innerHTML = '<div class="empty-state"><h2>No words to quiz yet.</h2><p>Adjust your filters and try again.</p></div>';
            return;
        }
        if (this.quizIndex >= this.quiz.length) {
            view.innerHTML = `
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
            <section class="quiz-card brutal-card">
                <div class="quiz-topline"><span class="eyebrow">ARABIC MEANING</span><span class="mono-counter">${this.quizIndex + 1} / ${this.quiz.length}</span></div>
                <h2>${this.escape(word.word)}</h2><p class="ipa">${this.escape(word.pronunciation)}</p>
                <div class="quiz-answer-grid">${answers.map((option, index) => `<button type="button" class="quiz-answer ${this.quizAnswered && option.id === word.id ? 'correct' : ''} ${this.quizAnswered && option.id !== word.id && index === this.selectedQuizIndex ? 'incorrect' : ''}" data-answer="${index}" ${this.quizAnswered ? 'disabled' : ''}><kbd>${index + 1}</kbd><span lang="ar" dir="rtl" class="arabic">${this.escape(option.arabicTranslation)}</span></button>`).join('')}</div>
                <p id="quizNotice" class="notice" aria-live="polite" ${this.quizAnswered ? '' : 'hidden'}>${this.quizAnswered ? (this.quizCorrect ? 'Correct — nicely done!' : `Not quite. The meaning is ${this.escape(word.arabicTranslation)}.`) : ''}</p>
                ${this.quizAnswered ? '<button class="action-button primary" type="button" data-quiz="next">Next word →</button>' : ''}
            </section>`;
    }

    quizOptions(word) {
        const sameTopic = app.vocabularyData.filter(item => item.topic === word.topic && item.id !== word.id && item.arabicTranslation !== word.arabicTranslation);
        const any = app.vocabularyData.filter(item => item.id !== word.id && item.arabicTranslation !== word.arabicTranslation);
        const distractors = [...sameTopic.sort(() => Math.random() - .5), ...any.sort(() => Math.random() - .5)];
        const unique = [];
        for (const option of distractors) {
            if (!unique.some(item => item.arabicTranslation === option.arabicTranslation)) unique.push(option);
            if (unique.length === 3) break;
        }
        return [word, ...unique].sort(() => Math.random() - .5);
    }

    handleClick(event) {
        const target = event.target.closest('button, a');
        if (target) {
            if (target.dataset.speak) this.speak(target.dataset.speak);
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
        const card = event.target.closest('.word-card, .focus-card');
        if (card && event.target === card && (event.key === 'Enter' || event.code === 'Space')) {
            event.preventDefault();
            this.toggleCard(card);
            return;
        }
        if (event.target.matches('input, textarea, select, [contenteditable="true"]')) return;
        const interactiveTarget = event.target.closest('button, a');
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
