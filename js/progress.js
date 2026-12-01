class ProgressModule {
    constructor() {
        this.initialized = false;
    }

    init() {
        this.container = document.getElementById('progressContent');
        if (!this.container) return;
        if (!this.initialized) {
            this.container.addEventListener('click', event => {
                if (event.target.closest('[data-reset-progress]')) this.confirmReset();
            });
            this.initialized = true;
        }
        this.render();
    }

    render() {
        const knownIds = new Set(app.userData.vocabularyLearned.map(id => String(id)));
        const knownCount = app.vocabularyData.filter(word => knownIds.has(String(word.id))).length;
        const completedIds = new Set(app.userData.readingCompleted.map(id => String(id)));
        const topics = [...new Set(app.vocabularyData.map(word => word.topic))];
        const topicBars = topics.map(topic => {
            const words = app.vocabularyData.filter(word => word.topic === topic);
            const known = words.filter(word => knownIds.has(String(word.id))).length;
            const percent = words.length ? Math.round((known / words.length) * 100) : 0;
            return `<div class="topic-progress-row">
                <div class="topic-progress-label"><span class="chip" style="--chip-color:${this.color(topic)}">${this.escape(topic)}</span><span class="mono-counter">${known} / ${words.length}</span></div>
                <div class="topic-progress-track" role="progressbar" aria-label="${this.escapeAttr(topic)} words known" aria-valuemin="0" aria-valuemax="${words.length}" aria-valuenow="${known}"><span style="width:${percent}%;--bar-color:${this.color(topic)}"></span></div>
            </div>`;
        }).join('');
        const attemptedPassages = [];
        const unattemptedPassages = [];
        app.readingData.forEach(passage => {
            const best = app.userData.readingBestScores[String(passage.id)];
            const tile = `<article class="best-score-tile" style="--tile-color:${this.color(passage.topic)}">
                <span class="chip" style="--chip-color:${this.color(passage.topic)}">${this.escape(passage.topic)}</span>
                <h3>${this.escape(passage.title)}</h3>
                <p>${best ? `<strong>${best.score} / ${best.total}</strong> best score` : '<span class="unattempted">Not attempted</span>'}</p>
            </article>`;
            (best ? attemptedPassages : unattemptedPassages).push(tile);
        });

        this.container.innerHTML = `
            <div class="progress-summary bento-grid">
                <article class="progress-stat brutal-card stat-vocab"><span class="eyebrow">WORDS KNOWN</span><strong>${knownCount}<small> / ${app.vocabularyData.length}</small></strong></article>
                <article class="progress-stat brutal-card stat-streak"><span class="eyebrow">DAY STREAK</span><strong>${app.currentStreak()}<small> days 🔥</small></strong></article>
                <article class="progress-stat brutal-card stat-reading"><span class="eyebrow">PASSAGES COMPLETED</span><strong>${completedIds.size}<small> / ${app.readingData.length}</small></strong></article>
                <article class="progress-stat brutal-card stat-points"><span class="eyebrow">TOTAL POINTS</span><strong>${app.userData.score}</strong></article>
            </div>
            <section class="progress-panel">
                <div class="progress-section-heading"><div><p class="eyebrow">YOUR WORD BANK</p><h2>Vocabulary by topic</h2></div><span class="mono-counter">${knownCount} words known</span></div>
                <div class="topic-progress-grid">${topicBars}</div>
            </section>
            <section class="progress-panel">
                <div class="progress-section-heading"><div><p class="eyebrow">KEEP YOUR EDGE</p><h2>Best reading scores</h2></div></div>
                ${attemptedPassages.length ? `<div class="best-score-grid">${attemptedPassages.join('')}</div>` : '<p>No passages attempted yet.</p>'}
                ${unattemptedPassages.length ? `<details class="unattempted-passages"><summary>Not attempted (${unattemptedPassages.length})</summary><div class="best-score-grid">${unattemptedPassages.join('')}</div></details>` : ''}
            </section>
            <section class="reset-panel control-panel">
                <div><p class="eyebrow">START FRESH</p><h2>Reset all progress</h2><p>This clears known words, streak, scores, and saved passage results from this browser.</p></div>
                <button class="action-button reset-button" type="button" data-reset-progress>Reset progress</button>
            </section>
        `;
    }

    confirmReset() {
        if (window.confirm('Reset all IELTS progress saved in this browser? This cannot be undone.')) app.resetProgress();
    }

    color(topic) { return window.TOPIC_COLORS[topic] || '#FFFFFF'; }
    escape(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]); }
    escapeAttr(value) { return this.escape(value); }
}

window.progressModule = new ProgressModule();
