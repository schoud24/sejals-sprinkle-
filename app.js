// Sejal's Sprinkle - Main App Logic with Firebase

// ============ GLOBAL STATE ============
let guestName = '';
let isMom = false;
const urlParams = new URLSearchParams(window.location.search);
isMom = urlParams.get('mom') === 'true';

// ============ UTILITIES ============
function shuffle(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

// ============ FIREBASE HELPERS ============
function saveToFirebase(path, data) {
    return db.ref(path).push(data);
}

function setInFirebase(path, data) {
    return db.ref(path).set(data);
}

async function getFromFirebase(path) {
    const snapshot = await db.ref(path).once('value');
    return snapshot.val();
}

// ============ WELCOME & MENU ============
function enterName() {
    const nameInput = document.getElementById('guest-name');
    guestName = nameInput.value.trim();

    if (!guestName) {
        nameInput.style.borderColor = '#E84A7F';
        nameInput.placeholder = 'Please enter your name!';
        return;
    }

    document.getElementById('player-greeting').textContent = `Hi, ${guestName}!`;
    showScreen('menu-screen');
}

function showGameMenu() {
    showScreen('menu-screen');
}

function startGame(gameType) {
    if (gameType === 'nursery') {
        initNurseryGame();
    } else if (gameType === 'price') {
        initPriceGame();
    } else if (gameType === 'nyc') {
        initNYCGame();
    }
}

// ============ NURSERY GAME ============
let nurseryRound = 0;
let nurseryRounds = [];
let nurseryPicks = {};

function initNurseryGame() {
    nurseryRound = 0;
    nurseryPicks = {};

    const shuffled = shuffle(NURSERY_IMAGES);
    nurseryRounds = [];
    for (let i = 0; i < shuffled.length - 3; i += 4) {
        nurseryRounds.push([shuffled[i], shuffled[i+1], shuffled[i+2], shuffled[i+3]]);
    }

    showScreen('nursery-game-screen');
    renderNurseryRound();
}

function renderNurseryRound() {
    const progress = (nurseryRound / nurseryRounds.length) * 100;
    document.getElementById('nursery-progress').style.width = `${progress}%`;
    document.getElementById('nursery-counter').textContent = `${nurseryRound + 1} of ${nurseryRounds.length}`;

    if (nurseryRound >= nurseryRounds.length) {
        finishNurseryGame();
        return;
    }

    const options = nurseryRounds[nurseryRound];
    document.getElementById('nursery-options').innerHTML = options.map(img => `
        <div class="card" onclick="pickNursery(${img.id})">
            <img src="${img.src}" alt="Nursery option" />
        </div>
    `).join('');
}

function pickNursery(imageId) {
    nurseryPicks[nurseryRound] = imageId;

    const cards = document.querySelectorAll('#nursery-options .card');
    cards.forEach(card => {
        const imgSrc = card.querySelector('img').src;
        const selected = NURSERY_IMAGES.find(i => i.id === imageId);
        if (imgSrc.includes(selected.src)) {
            card.classList.add('selected');
        }
    });

    setTimeout(() => {
        nurseryRound++;
        renderNurseryRound();
    }, 400);
}

async function finishNurseryGame() {
    const submission = {
        name: guestName,
        picks: nurseryPicks,
        timestamp: new Date().toISOString()
    };

    if (isMom) {
        await setInFirebase('nursery/mom', submission);
    } else {
        await saveToFirebase('nursery/guests', submission);
    }

    showNurseryResults();
}

async function showNurseryResults() {
    const momData = await getFromFirebase('nursery/mom');

    if (isMom) {
        document.getElementById('results-title').textContent = "Thanks, Sejal!";
        document.getElementById('results-subtitle').textContent = "Your nursery picks are saved!";
        document.getElementById('results-content').innerHTML = `
            <div class="stat-card">
                <div class="stat-number">${nurseryRounds.length}</div>
                <div class="stat-label">rounds completed</div>
            </div>
        `;
    } else if (momData) {
        const momWinners = new Set(Object.values(momData.picks));
        let matches = 0;
        Object.values(nurseryPicks).forEach(id => {
            if (momWinners.has(id)) matches++;
        });
        const percentage = Math.round((matches / nurseryRounds.length) * 100);

        document.getElementById('results-title').textContent = "Nice picks!";
        document.getElementById('results-subtitle').textContent = "Nursery Style results:";
        document.getElementById('results-content').innerHTML = `
            <div class="score-circle">
                <div class="score-number">${percentage}%</div>
                <div class="score-label">Match</div>
            </div>
            <p class="score-detail">${matches} of ${nurseryRounds.length} same as Sejal</p>
        `;
    } else {
        document.getElementById('results-title').textContent = "Picks saved!";
        document.getElementById('results-subtitle').textContent = "Waiting for Sejal to make her picks...";
        document.getElementById('results-content').innerHTML = '';
    }

    showScreen('results-screen');
}

// ============ PRICE GAME ============
let priceRound = 0;
let priceItems = [];
let priceGuesses = {};

function initPriceGame() {
    priceRound = 0;
    priceGuesses = {};
    priceItems = shuffle([...LUXURY_ITEMS]);

    showScreen('price-game-screen');
    renderPriceRound();
}

function renderPriceRound() {
    const progress = (priceRound / priceItems.length) * 100;
    document.getElementById('price-progress').style.width = `${progress}%`;
    document.getElementById('price-counter').textContent = `${priceRound + 1} of ${priceItems.length}`;

    if (priceRound >= priceItems.length) {
        finishPriceGame();
        return;
    }

    const item = priceItems[priceRound];
    const imgEl = document.getElementById('price-image');
    if (item.image) {
        imgEl.src = item.image;
        imgEl.style.display = 'block';
        document.getElementById('price-placeholder').style.display = 'none';
    } else {
        imgEl.style.display = 'none';
        document.getElementById('price-placeholder').style.display = 'flex';
        document.getElementById('price-placeholder').textContent = item.brand;
    }
    document.getElementById('price-item-name').textContent = item.name;
    document.getElementById('price-item-brand').textContent = item.brand;
    document.getElementById('price-guess').value = '';
    document.getElementById('price-guess').focus();
}

function submitPriceGuess() {
    const guess = parseInt(document.getElementById('price-guess').value);
    if (isNaN(guess) || guess <= 0) {
        document.getElementById('price-guess').style.borderColor = '#E84A7F';
        return;
    }

    const item = priceItems[priceRound];
    priceGuesses[item.id] = {
        guess: guess,
        actual: item.price,
        diff: Math.abs(guess - item.price)
    };

    priceRound++;
    renderPriceRound();
}

async function finishPriceGame() {
    let totalDiff = 0;
    Object.values(priceGuesses).forEach(g => {
        totalDiff += g.diff;
    });

    const avgDiff = Math.round(totalDiff / priceItems.length);

    const submission = {
        name: guestName,
        guesses: priceGuesses,
        totalDiff: totalDiff,
        avgDiff: avgDiff,
        timestamp: new Date().toISOString()
    };

    await saveToFirebase('price/guests', submission);
    showPriceResults(avgDiff);
}

function showPriceResults(avgDiff) {
    document.getElementById('results-title').textContent = "Price Game Complete!";
    document.getElementById('results-subtitle').textContent = "Here's how you did:";

    let resultsHTML = `
        <div class="stat-card">
            <div class="stat-number">$${avgDiff}</div>
            <div class="stat-label">average off per item</div>
        </div>
        <div class="price-results">
    `;

    priceItems.forEach(item => {
        const g = priceGuesses[item.id];
        const overUnder = g.guess > g.actual ? 'over' : (g.guess < g.actual ? 'under' : 'exact');
        resultsHTML += `
            <div class="price-result-row">
                <span class="item-name">${item.name}</span>
                <span class="your-guess">$${g.guess}</span>
                <span class="actual-price ${overUnder}">$${g.actual}</span>
            </div>
        `;
    });

    resultsHTML += '</div>';
    document.getElementById('results-content').innerHTML = resultsHTML;

    showScreen('results-screen');
}

// ============ NYC TRIVIA GAME ============
let nycRound = 0;
let nycQuestions = [];
let nycAnswers = {};

function initNYCGame() {
    nycRound = 0;
    nycAnswers = {};
    nycQuestions = shuffle([...NYC_QUESTIONS]);

    showScreen('nyc-game-screen');
    renderNYCRound();
}

function renderNYCRound() {
    const progress = (nycRound / nycQuestions.length) * 100;
    document.getElementById('nyc-progress').style.width = `${progress}%`;
    document.getElementById('nyc-counter').textContent = `${nycRound + 1} of ${nycQuestions.length}`;

    if (nycRound >= nycQuestions.length) {
        finishNYCGame();
        return;
    }

    const q = nycQuestions[nycRound];
    document.getElementById('nyc-question').textContent = q.question;

    document.getElementById('nyc-options').innerHTML = q.options.map((opt, idx) => `
        <button class="trivia-option" onclick="answerNYC(${idx})">${opt}</button>
    `).join('');
}

function answerNYC(optionIndex) {
    const q = nycQuestions[nycRound];
    const correct = optionIndex === q.correct;

    nycAnswers[q.id] = {
        selected: optionIndex,
        correct: correct
    };

    const buttons = document.querySelectorAll('.trivia-option');
    buttons.forEach((btn, idx) => {
        btn.disabled = true;
        if (idx === q.correct) {
            btn.classList.add('correct');
        } else if (idx === optionIndex && !correct) {
            btn.classList.add('wrong');
        }
    });

    setTimeout(() => {
        nycRound++;
        renderNYCRound();
    }, 1000);
}

async function finishNYCGame() {
    let correctCount = 0;
    Object.values(nycAnswers).forEach(a => {
        if (a.correct) correctCount++;
    });

    const percentage = Math.round((correctCount / nycQuestions.length) * 100);

    const submission = {
        name: guestName,
        answers: nycAnswers,
        score: correctCount,
        total: nycQuestions.length,
        percentage: percentage,
        timestamp: new Date().toISOString()
    };

    await saveToFirebase('nyc/guests', submission);
    showNYCResults(correctCount, percentage);
}

function showNYCResults(correctCount, percentage) {
    document.getElementById('results-title').textContent = "NYC Trivia Complete!";
    document.getElementById('results-subtitle').textContent = "Here's how you did:";
    document.getElementById('results-content').innerHTML = `
        <div class="score-circle">
            <div class="score-number">${correctCount}/${nycQuestions.length}</div>
            <div class="score-label">Correct</div>
        </div>
        <p class="score-detail">${percentage}% accuracy</p>
    `;

    showScreen('results-screen');
}

// ============ LEADERBOARDS ============
async function showAllScores() {
    // Nursery
    const momData = await getFromFirebase('nursery/mom');
    const nurseryGuestsData = await getFromFirebase('nursery/guests');
    const nurseryGuests = nurseryGuestsData ? Object.values(nurseryGuestsData) : [];

    if (momData && nurseryGuests.length > 0) {
        const momWinners = new Set(Object.values(momData.picks));
        const scores = nurseryGuests.map(guest => {
            let matches = 0;
            Object.values(guest.picks).forEach(id => {
                if (momWinners.has(id)) matches++;
            });
            const total = Object.keys(guest.picks).length;
            return { name: guest.name, score: Math.round((matches/total)*100), label: '%' };
        }).sort((a,b) => b.score - a.score);
        renderLeaderboard('nursery-leaderboard', scores);
    } else {
        document.getElementById('nursery-leaderboard').innerHTML = '<p class="no-scores">No scores yet</p>';
    }

    // Price
    const priceGuestsData = await getFromFirebase('price/guests');
    const priceGuests = priceGuestsData ? Object.values(priceGuestsData) : [];

    if (priceGuests.length > 0) {
        const scores = priceGuests.map(g => ({
            name: g.name,
            score: g.avgDiff,
            label: ' avg off'
        })).sort((a,b) => a.score - b.score);
        renderLeaderboard('price-leaderboard', scores, true);
    } else {
        document.getElementById('price-leaderboard').innerHTML = '<p class="no-scores">No scores yet</p>';
    }

    // NYC
    const nycGuestsData = await getFromFirebase('nyc/guests');
    const nycGuests = nycGuestsData ? Object.values(nycGuestsData) : [];

    if (nycGuests.length > 0) {
        const scores = nycGuests.map(g => ({
            name: g.name,
            score: g.percentage,
            label: '%'
        })).sort((a,b) => b.score - a.score);
        renderLeaderboard('nyc-leaderboard', scores);
    } else {
        document.getElementById('nyc-leaderboard').innerHTML = '<p class="no-scores">No scores yet</p>';
    }

    showScreen('scores-screen');
}

function renderLeaderboard(elementId, scores, isDollar = false) {
    const medals = ['1st', '2nd', '3rd'];
    document.getElementById(elementId).innerHTML = scores.slice(0, 10).map((s, i) => `
        <div class="leaderboard-row ${i < 3 ? 'top-three' : ''}">
            <span class="rank">${i < 3 ? medals[i] : (i + 1)}</span>
            <span class="name">${s.name}</span>
            <span class="score">${isDollar ? '$' : ''}${s.score}${s.label}</span>
        </div>
    `).join('');
}

// ============ INIT ============
document.addEventListener('DOMContentLoaded', () => {
    if (isMom) {
        document.querySelector('#welcome-screen h1').textContent = "Sejal's Turn!";
    }
});

// Reset all games (for testing) - call from console: resetAllGames()
async function resetAllGames() {
    await db.ref('/').remove();
    location.reload();
}
