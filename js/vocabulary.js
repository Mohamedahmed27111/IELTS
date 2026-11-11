// ===== VOCABULARY.JS - Flashcard Module =====

class VocabularyModule {
    constructor() {
        this.currentIndex = 0;
        this.filteredWords = [];
        this.currentMode = 'study';
        this.isFlipped = false;
        this.selectedQuizOption = null;
    }

    init() {
        this.filterWords();
        this.displayCard();
        this.setupEventListeners();
    }

    filterWords() {
        let words = [...app.vocabularyData];

        // Filter by topic
        const topicFilter = document.getElementById('topicFilter').value;
        if (topicFilter) {
            words = words.filter(w => w.topic === topicFilter);
        }

        // Filter by level
        const levelFilter = document.getElementById('levelFilter').value;
        if (levelFilter) {
            words = words.filter(w => w.level === levelFilter);
        }

        this.filteredWords = words;
        document.getElementById('totalCards').textContent = this.filteredWords.length;
        this.currentIndex = 0;
    }

    setupEventListeners() {
        // Mode switching
        document.querySelectorAll('.vocab-mode-selector .mode-btn').forEach(btn => {
            btn.removeEventListener('click', this.handleModeSwitch);
            btn.addEventListener('click', (e) => this.handleModeSwitch.call(this, e));
        });

        // Flashcard flip
        const flashcard = document.getElementById('mainFlashcard');
        if (flashcard && !flashcard.hasListener) {
            flashcard.addEventListener('click', () => this.toggleFlip());
            flashcard.hasListener = true;
        }

        // Pronunciation button
        const pronBtn = document.getElementById('pronunciationBtn');
        if (pronBtn && !pronBtn.hasListener) {
            pronBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.speak();
            });
            pronBtn.hasListener = true;
        }

        // Navigation buttons
        document.getElementById('prevBtn').onclick = () => this.previousCard();
        document.getElementById('nextBtn').onclick = () => this.nextCard();

        // Filters
        document.getElementById('topicFilter').onchange = () => this.init();
        document.getElementById('levelFilter').onchange = () => this.init();

        // Quiz submit
        const quizBtn = document.getElementById('submitQuizBtn');
        if (quizBtn && !quizBtn.hasListener) {
            quizBtn.addEventListener('click', () => this.submitQuizAnswer());
            quizBtn.hasListener = true;
        }

        // Populate topic filter
        this.populateTopicFilter();
    }

    populateTopicFilter() {
        const topics = [...new Set(app.vocabularyData.map(w => w.topic))];
        const select = document.getElementById('topicFilter');

        const currentValue = select.value;
        select.innerHTML = '<option value="">All Topics</option>';

        topics.forEach(topic => {
            const option = document.createElement('option');
            option.value = topic;
            option.textContent = topic;
            select.appendChild(option);
        });

        select.value = currentValue;
    }

    handleModeSwitch(e) {
        const mode = e.currentTarget.dataset.mode;
        this.currentMode = mode;

        // Update button styles
        document.querySelectorAll('.vocab-mode-selector .mode-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        e.currentTarget.classList.add('active');

        // Show/hide sections
        document.getElementById('mainFlashcard').parentElement.classList.toggle('hidden', mode === 'quiz');
        document.querySelector('.card-controls').classList.toggle('hidden', mode === 'quiz');
        document.getElementById('quizMode').classList.toggle('hidden', mode !== 'quiz');

        if (mode === 'quiz') {
            this.generateQuizQuestion();
        } else {
            this.isFlipped = false;
            this.displayCard();
        }
    }

    displayCard() {
        if (this.filteredWords.length === 0) {
            document.getElementById('mainFlashcard').innerHTML = '<p style="text-align: center; color: #7F8C8D;">No words found</p>';
            return;
        }

        const word = this.filteredWords[this.currentIndex];
        document.getElementById('cardTopic').textContent = word.topic;
        document.getElementById('cardWord').textContent = word.word;
        document.getElementById('cardPronunciation').textContent = word.pronunciation;
        document.getElementById('cardDefinition').textContent = word.definition;
        document.getElementById('cardArabic').textContent = word.arabicTranslation;
        document.getElementById('cardExample').textContent = word.example;
        document.getElementById('currentCard').textContent = this.currentIndex + 1;

        const flashcard = document.getElementById('mainFlashcard');
        flashcard.classList.remove('flipped');
        this.isFlipped = false;

        // Mark as learned
        app.markVocabularyLearned(word.id);
    }

    toggleFlip() {
        const flashcard = document.getElementById('mainFlashcard');
        this.isFlipped = !this.isFlipped;
        flashcard.classList.toggle('flipped');
    }

    speak() {
        if ('speechSynthesis' in window) {
            const word = this.filteredWords[this.currentIndex].word;
            const utterance = new SpeechSynthesisUtterance(word);
            utterance.rate = 0.8;
            speechSynthesis.speak(utterance);
        }
    }

    nextCard() {
        this.currentIndex = (this.currentIndex + 1) % this.filteredWords.length;
        this.displayCard();
    }

    previousCard() {
        this.currentIndex = (this.currentIndex - 1 + this.filteredWords.length) % this.filteredWords.length;
        this.displayCard();
    }

    generateQuizQuestion() {
        if (this.filteredWords.length === 0) return;

        const word = this.filteredWords[this.currentIndex];
        document.getElementById('quizQuestion').textContent = `What does "${word.word}" mean?`;

        // Generate options
        const correctOption = word.definition;
        const wrongOptions = this.getWrongOptions(word.definition, 3);
        const options = [correctOption, ...wrongOptions].sort(() => Math.random() - 0.5);

        const container = document.getElementById('quizOptions');
        container.innerHTML = '';

        options.forEach((option, index) => {
            const div = document.createElement('div');
            div.className = 'quiz-option';
            div.textContent = option;
            div.onclick = () => this.selectQuizOption(index, option === correctOption);
            container.appendChild(div);
        });

        document.getElementById('quizFeedback').classList.add('hidden');
        this.selectedQuizOption = null;
    }

    getWrongOptions(correct, count) {
        const options = [];
        const words = this.filteredWords;

        while (options.length < count && words.length > 0) {
            const random = words[Math.floor(Math.random() * words.length)];
            if (random.definition !== correct && !options.includes(random.definition)) {
                options.push(random.definition);
            }
        }

        return options;
    }

    selectQuizOption(index, isCorrect) {
        const options = document.querySelectorAll('.quiz-option');
        options[index].classList.add(isCorrect ? 'correct' : 'incorrect');
        this.selectedQuizOption = isCorrect;

        // Disable other options
        options.forEach((opt, i) => {
            if (i !== index) opt.style.pointerEvents = 'none';
        });
    }

    submitQuizAnswer() {
        if (this.selectedQuizOption === null) return;

        const feedback = document.getElementById('quizFeedback');
        feedback.classList.remove('hidden', 'error');

        if (this.selectedQuizOption) {
            feedback.textContent = '✓ Correct! Great job!';
            app.addPoints(15);
        } else {
            feedback.classList.add('error');
            const word = this.filteredWords[this.currentIndex];
            feedback.innerHTML = `✗ Incorrect. The correct answer is: <strong>${word.definition}</strong>`;
        }

        // Move to next after delay
        setTimeout(() => {
            this.nextCard();
            if (this.currentMode === 'quiz') {
                this.generateQuizQuestion();
            }
        }, 2000);
    }
}

// Initialize vocabulary module
window.vocabularyModule = new VocabularyModule();