window.TOPIC_COLORS = Object.freeze({
    'Education': '#FFD166',
    'Technology': '#9EDFFF',
    'Environment': '#8DE0A1',
    'Health': '#FFAAA8',
    'Society': '#E2B8FF',
    'Economy': '#FFBE7D',
    'Government & Law': '#B2C7FF',
    'Media & Advertising': '#FFB5D9',
    'Work & Careers': '#B8E8D0',
    'Science & Research': '#9FE8E2',
    'Urban Life & Transport': '#C5D97C',
    'History & Culture': '#FFD6A0',
    'Academic Verbs': '#A7E8C3',
    'Academic Adjectives': '#C8B8FF',
    'Academic Nouns': '#FFE08A',
    'Linking Words': '#A9D9FF',
    'Trends & Data': '#FFB7A2'
});

class IELTSApp {
    constructor() {
        this.currentTab = 'vocabulary';
        this.userData = this.defaultUserData();
        this.vocabularyData = [];
        this.readingData = [];
        this.readingTestsData = null;
        this.readingTestsError = null;
        this.dataLoaded = false;
        this.init();
    }

    async init() {
        this.loadUserData();
        this.setDataStatus('Loading vocabulary and reading data…', 'loading');
        await this.loadData();
        if (!this.dataLoaded) return;
        this.setupEventListeners();
        this.updateUI();
        document.getElementById('vocabCount').textContent = this.vocabularyData.length;
        document.getElementById('passageCount').textContent = this.readingData.length;
        window.vocabularyModule.init();
    }

    async loadData() {
        try {
            const [vocabResponse, readingResponse] = await Promise.all([
                fetch('data/vocabulary.json'),
                fetch('data/reading.json')
            ]);
            if (!vocabResponse.ok || !readingResponse.ok) {
                throw new Error(`Data request failed (vocabulary: ${vocabResponse.status}, reading: ${readingResponse.status})`);
            }
            const [vocabulary, reading] = await Promise.all([vocabResponse.json(), readingResponse.json()]);
            if (!Array.isArray(vocabulary) || !Array.isArray(reading)) {
                throw new Error('Vocabulary and reading data must both be JSON arrays.');
            }
            this.vocabularyData = vocabulary;
            this.readingData = reading;
            this.reconcileProgress();
            this.dataLoaded = true;
            this.setDataStatus('', 'ready');
        } catch (error) {
            console.error('Unable to load IELTS study data:', error);
            this.setDataStatus('Study data could not be loaded. Please refresh or check your connection.', 'error');
        }
    }

    async loadReadingTests() {
        if (this.readingTestsData !== null) return;
        try {
            const response = await fetch('data/reading-tests.json');
            if (!response.ok) {
                throw new Error(`Failed to load reading tests: ${response.status}`);
            }
            const data = await response.json();
            if (!Array.isArray(data)) {
                throw new Error('Reading tests data must be a JSON array.');
            }
            this.readingTestsData = data;
        } catch (error) {
            console.error('Unable to load reading tests:', error);
            this.readingTestsError = error;
            this.readingTestsData = [];
        }
    }

    setupEventListeners() {
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', event => this.switchTab(event.currentTarget.dataset.tab));
        });
    }

    switchTab(tabName) {
        const section = document.getElementById(tabName);
        if (!section) return;
        document.querySelectorAll('.content-section').forEach(item => item.classList.toggle('active', item === section));
        document.querySelectorAll('.nav-tab').forEach(tab => {
            const active = tab.dataset.tab === tabName;
            tab.classList.toggle('active', active);
            tab.setAttribute('aria-current', active ? 'page' : 'false');
        });
        this.currentTab = tabName;
        const practiceView = document.querySelector('#readingPracticeView');
        const activeTest = document.querySelector('.ft-exam-screen');
        const readingSessionActive = tabName === 'reading' && (
            (practiceView && !practiceView.hidden && window.readingModule.currentPassage && window.readingModule.mode === 'practice') ||
            (activeTest && window.readingTestModule.currentTest && window.readingModule.mode === 'fulltest')
        );
        document.querySelector('.app-shell').classList.toggle('reading-session-active', Boolean(readingSessionActive));
        document.querySelector('.app-shell').classList.toggle('vocab-focused', tabName === 'vocabulary' && window.vocabularyModule.mode !== 'browse');
        window.scrollTo({ top: 0, behavior: 'auto' });
        if (tabName === 'vocabulary') window.vocabularyModule.onActivate?.();
        if (tabName === 'reading') {
            window.readingModule.init();
            window.readingModule.onActivate();
        }
        if (tabName === 'progress') window.progressModule.init();
    }

    defaultUserData() {
        return {
            score: 0,
            streak: 0,
            vocabularyLearned: [],
            readingCompleted: [],
            readingBestScores: {},
            lastStudyDate: ''
        };
    }

    loadUserData() {
        try {
            const saved = window.localStorage.getItem('ieltsUserData');
            if (!saved) return;
            const data = JSON.parse(saved);
            if (!data || typeof data !== 'object' || Array.isArray(data)) {
                throw new Error('Saved progress must be an object.');
            }
            const defaults = this.defaultUserData();
            this.userData = {
                ...defaults,
                ...data,
                score: this.nonNegativeNumber(data.score),
                streak: this.nonNegativeNumber(data.streak),
                vocabularyLearned: this.stringOrNumberArray(data.vocabularyLearned),
                readingCompleted: this.stringOrNumberArray(data.readingCompleted),
                readingBestScores: data.readingBestScores && typeof data.readingBestScores === 'object' && !Array.isArray(data.readingBestScores)
                    ? data.readingBestScores
                    : {},
                lastStudyDate: typeof data.lastStudyDate === 'string' ? data.lastStudyDate : ''
            };
        } catch (error) {
            console.error('Unable to read saved IELTS progress; starting with safe defaults:', error);
            this.userData = this.defaultUserData();
        }
    }

    saveUserData() {
        try {
            window.localStorage.setItem('ieltsUserData', JSON.stringify(this.userData));
        } catch (error) {
            console.error('Unable to save IELTS progress:', error);
        }
    }

    updateUI() {
        const knownCount = this.userData.vocabularyLearned.length;
        const percent = this.vocabularyData.length ? Math.round((knownCount / this.vocabularyData.length) * 100) : 0;
        document.getElementById('streak').textContent = this.currentStreak();
        document.getElementById('progressPercent').textContent = percent;
        document.getElementById('progressBar').style.width = `${Math.min(100, percent)}%`;
        document.getElementById('totalScore').textContent = this.userData.score;
    }

    markVocabularyLearned(wordId) {
        if (!this.userData.vocabularyLearned.some(id => String(id) === String(wordId))) {
            this.userData.vocabularyLearned.push(wordId);
            this.userData.score += 10;
        }
        this.recordStudyDay();
        this.saveUserData();
        this.updateUI();
    }

    markReadingCompleted(passageId, score, total) {
        const wasCompleted = this.userData.readingCompleted.some(id => String(id) === String(passageId));
        if (!wasCompleted) {
            this.userData.readingCompleted.push(passageId);
            this.userData.score += 25;
        }
        this.recordStudyDay();
        const key = String(passageId);
        const nextScore = { score: this.nonNegativeNumber(score), total: this.nonNegativeNumber(total) };
        const previous = this.userData.readingBestScores[key];
        if (!previous || this.percentage(nextScore) > this.percentage(previous)) {
            this.userData.readingBestScores[key] = nextScore;
        }
        this.saveUserData();
        this.updateUI();
    }

    recordStudyDay() {
        const today = this.localDateString(new Date());
        if (this.userData.lastStudyDate === today) return;
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        this.userData.streak = this.userData.lastStudyDate === this.localDateString(yesterday)
            ? this.userData.streak + 1
            : 1;
        this.userData.lastStudyDate = today;
    }

    currentStreak() {
        if (!this.userData.lastStudyDate) return 0;
        const today = this.localDateString(new Date());
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        return [today, this.localDateString(yesterday)].includes(this.userData.lastStudyDate) ? this.userData.streak : 0;
    }

    resetProgress() {
        this.userData = this.defaultUserData();
        this.saveUserData();
        this.updateUI();
        window.progressModule.init();
    }

    setDataStatus(message, state) {
        const status = document.getElementById('appStatus');
        if (!status) return;
        status.textContent = message;
        status.dataset.state = state;
        status.hidden = !message;
    }

    localDateString(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    nonNegativeNumber(value) {
        const number = Number(value);
        return Number.isFinite(number) && number >= 0 ? number : 0;
    }

    stringOrNumberArray(value) {
        return Array.isArray(value)
            ? value.filter((item, index, list) => ['string', 'number'].includes(typeof item) &&
                list.findIndex(candidate => String(candidate) === String(item)) === index)
            : [];
    }

    reconcileProgress() {
        const vocabularyIds = new Set(this.vocabularyData.map(word => String(word.id)));
        const readingIds = new Set(this.readingData.map(passage => String(passage.id)));
        this.userData.vocabularyLearned = this.userData.vocabularyLearned.filter(id => vocabularyIds.has(String(id)));
        this.userData.readingCompleted = this.userData.readingCompleted.filter(id => readingIds.has(String(id)));
        this.userData.readingBestScores = Object.fromEntries(
            Object.entries(this.userData.readingBestScores)
                .filter(([id]) => readingIds.has(id))
                .map(([id, value]) => [id, {
                    score: Math.min(this.nonNegativeNumber(value?.score), this.nonNegativeNumber(value?.total)),
                    total: this.nonNegativeNumber(value?.total)
                }])
                .filter(([, value]) => value.total > 0)
        );
    }

    percentage(value) {
        return value.total ? value.score / value.total : 0;
    }
}

const app = new IELTSApp();
window.app = app;
