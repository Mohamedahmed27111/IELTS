// ===== APP.JS - Main Application Logic =====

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
    'History & Culture': '#FFD6A0'
});

class IELTSApp {
    constructor() {
        this.currentTab = 'vocabulary';
        this.userData = {
            score: 0,
            streak: 0,
            vocabularyLearned: [],
            readingCompleted: [],
            achievements: []
        };
        this.vocabularyData = [];
        this.readingData = [];
        this.init();
    }

    async init() {
        this.loadUserData();
        this.setDataStatus('Loading vocabulary and reading data…', 'loading');
        await this.loadData();
        if (!this.vocabularyData.length || !this.readingData.length) return;
        this.setupEventListeners();
        this.updateUI();
        document.getElementById('vocabCount').textContent = this.vocabularyData.length;
        document.getElementById('passageCount').textContent = this.readingData.length;
        window.vocabularyModule.init();
    }

    async loadData() {
        try {
            const [vocabRes, readingRes] = await Promise.all([
                fetch('data/vocabulary.json'),
                fetch('data/reading.json')
            ]);

            if (!vocabRes.ok || !readingRes.ok) {
                throw new Error(`Data request failed (vocabulary: ${vocabRes.status}, reading: ${readingRes.status})`);
            }

            this.vocabularyData = await vocabRes.json();
            this.readingData = await readingRes.json();
            if (!Array.isArray(this.vocabularyData) || !Array.isArray(this.readingData)) {
                throw new Error('Vocabulary and reading data must both be JSON arrays.');
            }
            this.setDataStatus('', 'ready');
        } catch (error) {
            console.error('Unable to load IELTS study data:', error);
            this.setDataStatus('Study data could not be loaded. Please refresh or check your connection.', 'error');
        }
    }

    setDataStatus(message, state) {
        const status = document.getElementById('appStatus');
        if (!status) return;
        status.textContent = message;
        status.dataset.state = state;
        status.hidden = !message;
    }

    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => this.switchTab(e.currentTarget.dataset.tab));
        });
    }

    switchTab(tabName) {
        // Hide all sections
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });

        // Remove active from all tabs
        // Show selected section
        const section = document.getElementById(tabName);
        if (!section) return;
        section.classList.add('active');
        document.querySelectorAll('.nav-tab').forEach(tab => {
            const active = tab.dataset.tab === tabName;
            tab.classList.toggle('active', active);
            tab.setAttribute('aria-current', active ? 'page' : 'false');
        });

        this.currentTab = tabName;
        if (tabName === 'vocabulary') window.vocabularyModule.onActivate?.();
        if (tabName === 'reading') {
            window.readingModule.init();
            window.readingModule.onActivate();
        }
    }

    loadUserData() {
        try {
            const saved = localStorage.getItem('ieltsUserData');
            if (saved) {
                this.userData = JSON.parse(saved);
            }
        } catch (error) {
            console.error('Unable to read saved IELTS progress:', error);
        }
    }

    saveUserData() {
        try {
            localStorage.setItem('ieltsUserData', JSON.stringify(this.userData));
        } catch (error) {
            console.error('Unable to save IELTS progress:', error);
        }
    }

    updateUI() {
        document.getElementById('streak').textContent = this.userData.streak;
        const progress = this.vocabularyData.length
            ? Math.round((this.userData.vocabularyLearned.length / this.vocabularyData.length) * 100)
            : 0;
        document.getElementById('progress').textContent = progress;
        document.getElementById('progressBar').style.width = `${progress}%`;
    }

    updateProgressSection() {
        // Vocabulary Progress
        const vocabPercent = (this.userData.vocabularyLearned.length / this.vocabularyData.length) * 100;
        document.getElementById('vocabProgressFill').style.width = vocabPercent + '%';
        document.getElementById('vocabProgressText').textContent =
            `${this.userData.vocabularyLearned.length} / ${this.vocabularyData.length} words learned`;

        // Reading Progress
        const readingPercent = (this.userData.readingCompleted.length / this.readingData.length) * 100;
        document.getElementById('readingProgressFill').style.width = readingPercent + '%';
        document.getElementById('readingProgressText').textContent =
            `${this.userData.readingCompleted.length} / ${this.readingData.length} passages completed`;

        // Total Score
        document.getElementById('totalScore').textContent = this.userData.score;

        // Achievements
        this.displayAchievements();
    }

    displayAchievements() {
        const achievements = [
            { id: 'first_word', name: 'First Step', icon: '🌱', condition: () => this.userData.vocabularyLearned.length >= 1 },
            { id: 'vocab_master', name: 'Vocab Master', icon: '📚', condition: () => this.userData.vocabularyLearned.length >= 50 },
            { id: 'reading_pro', name: 'Reading Pro', icon: '📖', condition: () => this.userData.readingCompleted.length >= 1 },
            { id: 'streak_7', name: '7-Day Streak', icon: '🔥', condition: () => this.userData.streak >= 7 },
            { id: 'perfect_score', name: 'Perfect Score', icon: '💯', condition: () => this.userData.score >= 1000 }
        ];

        const container = document.getElementById('achievementsList');
        container.innerHTML = '';

        achievements.forEach(achievement => {
            const unlocked = achievement.condition();
            const badge = document.createElement('div');
            badge.className = `achievement-badge ${unlocked ? '' : 'locked'}`;
            badge.title = achievement.name;
            badge.innerHTML = `
                <div class="achievement-icon">${achievement.icon}</div>
                <div class="achievement-name">${achievement.name}</div>
            `;
            container.appendChild(badge);
        });
    }

    addPoints(points) {
        this.userData.score += points;
        this.saveUserData();
        this.updateUI();
    }

    markVocabularyLearned(wordId) {
        if (!this.userData.vocabularyLearned.some(id => String(id) === String(wordId))) {
            this.userData.vocabularyLearned.push(wordId);
            this.userData.streak = Math.max(this.userData.streak + 1, this.userData.streak);
            this.addPoints(10);
        }
    }

    markReadingCompleted(passageId) {
        if (!this.userData.readingCompleted.includes(passageId)) {
            this.userData.readingCompleted.push(passageId);
            this.userData.streak = Math.max(this.userData.streak + 1, this.userData.streak);
            this.addPoints(25);
        }
    }
}

// Initialize app
const app = new IELTSApp();

// Expose vocabulary and reading data to modules
window.app = app;