import './style.css';
import { vocabulary, phrases, verbs, quizzes, WORD_DICTIONARY } from './data.js';
import { playSuccess, playError, playCardFlip, toggleAmbient } from './audio.js';
import { XP_LEVELS, BADGES, getLevelInfo, makeHoverableSentence as makeHoverableSentenceUtil, checkDailyReset as checkDailyResetUtil, verifyStreak as verifyStreakUtil, generateQuizSession } from './utils.js';

// --- APPLICATION STATE ---
let state = {
  xp: 0,
  streak: 0,
  lastStudyDate: null,
  dailyXp: 0,
  reviewsCount: 0,
  totalQuizzes: 0,
  correctQuizAnswers: 0,
  historyLog: [],
  theme: 'dark',
  unlockedBadges: [],
  masteredVocab: []
};

// --- LOCAL STORAGE UTILS ---
function saveState() {
  localStorage.setItem('tokyo_portuguese_state', JSON.stringify(state));
}

function loadState() {
  const data = localStorage.getItem('tokyo_portuguese_state');
  if (data) {
    try {
      state = { ...state, ...JSON.parse(data) };
      // Verify date change for daily goals
      checkDailyReset();
      // Verify streak integrity
      verifyStreak();
    } catch (e) {
      console.error('Failed to parse localStorage state', e);
    }
  } else {
    // Brand new user setup
    state.historyLog.push({
      timestamp: new Date().toISOString(),
      event: 'Conta criada. Bem-vindo a Tóquio!',
      xpEarned: 0
    });
    saveState();
  }
}

function checkDailyReset() {
  const result = checkDailyResetUtil(state);
  if (result.dailyXp !== state.dailyXp) {
    state.dailyXp = result.dailyXp;
  }
}

function verifyStreak() {
  const result = verifyStreakUtil(state);
  if (result.streak !== state.streak) {
    state.streak = result.streak;
    saveState();
  }
}

function addXp(amount) {
  if (amount <= 0) return;
  state.xp += amount;
  state.dailyXp += amount;
  
  // Update last study date
  const today = new Date();
  state.lastStudyDate = today.toISOString();
  
  // Streak validation
  const currentDailyXp = state.dailyXp;
  // If user hits daily goal of 50 XP today, increment streak if they haven't already
  if (currentDailyXp >= 50 && currentDailyXp - amount < 50) {
    state.streak += 1;
    logActivity('Meta diária de 50 XP alcançada! 🔥', 10);
    state.xp += 10; // 10 bonus XP
  }

  // Check achievements
  checkBadges();
  
  saveState();
  updateUIStats();
  drawActivityHeatmap();
}

function logActivity(event, xpEarned) {
  state.historyLog.unshift({
    timestamp: new Date().toISOString(),
    event: event,
    xpEarned: xpEarned
  });
  // Keep logs at max 30 entries
  if (state.historyLog.length > 30) {
    state.historyLog.pop();
  }
  saveState();
  renderHistoryLogs();
}

function showToast(title, desc) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <span style="font-size: 1.5rem;">🏆</span>
    <div style="display: flex; flex-direction: column; gap: 0.15rem;">
      <span style="font-weight: 700; color: var(--bg);">${title}</span>
      <span style="font-size: 0.8rem; opacity: 0.9; color: var(--bg); font-weight: 400;">${desc}</span>
    </div>
  `;

  container.appendChild(toast);

  // Remove element after animation finishes
  setTimeout(() => {
    toast.remove();
  }, 3600);
}

function makeHoverableSentence(sentence) {
  return makeHoverableSentenceUtil(sentence, WORD_DICTIONARY);
}

function checkBadges() {
  const currentLevel = getLevelInfo(state.xp);
  
  if (state.xp >= 10 && !state.unlockedBadges.includes('b1')) {
    unlockBadge('b1');
  }
  if (state.reviewsCount >= 15 && !state.unlockedBadges.includes('b2')) {
    unlockBadge('b2');
  }
  if (state.xp >= 500 && !state.unlockedBadges.includes('b5')) {
    unlockBadge('b5');
  }
  if (currentLevel.level >= 3 && !state.unlockedBadges.includes('b4')) {
    unlockBadge('b4');
  }
}


function unlockBadge(id) {
  state.unlockedBadges.push(id);
  const badge = BADGES.find(b => b.id === id);
  if (badge) {
    logActivity(`Desbloqueou Conquista: ${badge.name} ${badge.icon}`, 25);
    state.xp += 25; // 25 XP reward for achievement
    // Show a sleek toast
    setTimeout(() => {
      showToast(`CONQUISTA DESBLOQUEADA!`, `${badge.name} (${badge.desc}) +25 XP`);
    }, 100);
  }
  saveState();
  renderBadges();
}

// --- DOM ELEMENTS REFERENCE ---
const viewDashboard = document.getElementById('view-dashboard');
const viewCards = document.getElementById('view-cards');
const viewQuiz = document.getElementById('view-quiz');
const viewConjugation = document.getElementById('view-conjugation');
const viewProgress = document.getElementById('view-progress');

const viewsMap = {
  dashboard: viewDashboard,
  cards: viewCards,
  quiz: viewQuiz,
  conjugation: viewConjugation,
  progress: viewProgress
};

const pageTitle = document.getElementById('page-title');
const pageSubtitle = document.getElementById('page-subtitle');
const userStreakEl = document.getElementById('user-streak');
const userXpEl = document.getElementById('user-xp');
const userLevelTitleEl = document.getElementById('user-level-title');
const userLevelBadgeEl = document.getElementById('user-level-badge');

// --- THEME MANAGEMENT ---
const themeToggle = document.getElementById('theme-toggle');

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  state.theme = theme;
  themeToggle.textContent = theme === 'dark' ? 'SYSTEM // LIGHT MODE' : 'SYSTEM // NIGHT MODE';
  saveState();
}

themeToggle.addEventListener('click', () => {
  const newTheme = state.theme === 'dark' ? 'light' : 'dark';
  applyTheme(newTheme);
});

// --- SIDEBAR NAVIGATION ---
const navItems = document.querySelectorAll('.nav-item');
navItems.forEach(item => {
  item.addEventListener('click', (e) => {
    const targetView = item.getAttribute('data-view');
    switchView(targetView);
  });
});

let viewHistory = [];
function switchView(viewName, isBack = false) {
  if (!isBack && currentActiveView !== viewName) {
    viewHistory.push(currentActiveView);
  }
  currentActiveView = viewName;
  // Update nav active classes
  navItems.forEach(nav => {
    if (nav.getAttribute('data-view') === viewName) {
      nav.classList.add('active');
    } else {
      nav.classList.remove('active');
    }
  });

  // Toggle View Elements
  Object.keys(viewsMap).forEach(key => {
    if (key === viewName) {
      viewsMap[key].classList.add('active');
    } else {
      viewsMap[key].classList.remove('active');
    }
  });

  // Page Header Updates
  if (viewName === 'dashboard') {
    pageTitle.textContent = 'Painel de Controle';
    pageSubtitle.textContent = 'BEM-VINDO, APRENDIZ // STATUS: ONLINE';
    drawActivityHeatmap();
    updateDailyGoalWidget();
    loadRandomTip();
  } else if (viewName === 'cards') {
    pageTitle.textContent = 'Cartões Vocabulares';
    pageSubtitle.textContent = 'PRÁTICA ESPAÇADA // REPETIÇÃO INTELIGENTE';
    initFlashcards();
  } else if (viewName === 'quiz') {
    pageTitle.textContent = 'Desafios Diários';
    pageSubtitle.textContent = 'MINI-QUIZ // VERIFIQUE SUA PRECISÃO';
    startNewQuizSession();
  } else if (viewName === 'conjugation') {
    pageTitle.textContent = 'Matriz de Verbos';
    pageSubtitle.textContent = 'TEMPOS VERBAIS // REGULARES E IRREGULARES';
    renderVerbs();
    initVerbTrainingGame();
  } else if (viewName === 'progress') {
    pageTitle.textContent = 'Seu Desenvolvimento';
    pageSubtitle.textContent = 'MÉTRICAS E CONQUISTAS // ANÁLISE COMPLETA';
    updateProgressView();
  }
}

// --- AMBIENT SOUND CONTROLLER ---
const ambientToggle = document.getElementById('ambient-toggle');
const dashAmbientToggle = document.getElementById('dash-ambient-toggle');
const ambientStatusText = document.getElementById('ambient-status-text');

function handleAmbientToggle() {
  toggleAmbient(
    () => {
      // playing
      ambientToggle.classList.add('playing');
      dashAmbientToggle.classList.add('playing');
      dashAmbientToggle.textContent = 'Silenciar Foco';
      ambientStatusText.textContent = 'AMBIENT ENGINE: ATIVO // LOFI FLOW';
    },
    () => {
      // stopped
      ambientToggle.classList.remove('playing');
      dashAmbientToggle.classList.remove('playing');
      dashAmbientToggle.textContent = 'Ativar Foco';
      ambientStatusText.textContent = 'AMBIENT ENGINE: DESATIVADO';
    }
  );
}

ambientToggle.addEventListener('click', handleAmbientToggle);
dashAmbientToggle.addEventListener('click', handleAmbientToggle);

// --- STATIC TIP GENERATOR ---
const TIPS = [
  "No português europeu, costuma-se usar o gerúndio com 'a + infinitivo' (estou a falar), enquanto no brasileiro usa-se o gerúndio direto (estou falando).",
  "A pronúncia do 's' ao final de palavras em Lisboa soa frequentemente como 'sh' (ex: 'Estação' soa um pouco como 'esh-tah-sah-oong').",
  "A palavra 'Giro' em Portugal significa bonito ou interessante, enquanto no Brasil as pessoas usam 'Legal' ou 'Bonito'.",
  "O verbo 'Ter' é comumente utilizado no Brasil com sentido de 'Existir' (Ex: 'Tem muita gente aqui'). Em Portugal, prefere-se o clássico verbo 'Haver' ('Há muita gente aqui').",
  "Nasalização: o som do 'ão' (como em pão) é produzido forçando o ar a sair pelo nariz e pela boca simultaneamente. Dica: finja que está com o nariz entupido!",
  "A palavra 'Comboio' em Portugal é usada para trens. Já no Brasil, a palavra usada é 'Trem'. Ambos levam você para destinos incríveis!"
];

function loadRandomTip() {
  const tipText = document.getElementById('tip-text');
  const randomIndex = Math.floor(Math.random() * TIPS.length);
  tipText.textContent = `"${TIPS[randomIndex]}"`;
}

// --- HEATMAP ACTIVITY GRID GENERATION ---
function drawActivityHeatmap() {
  const grid = document.getElementById('heatmap-grid');
  grid.innerHTML = '';
  
  // Render a grid of 168 cells (24 columns x 7 rows) representing approximately 6 months of logging.
  // We'll map columns to weeks and rows to days.
  const today = new Date();
  
  // Collect XP earned on each calendar date from history logs
  const activityMap = {};
  state.historyLog.forEach(log => {
    const dateStr = new Date(log.timestamp).toDateString();
    activityMap[dateStr] = (activityMap[dateStr] || 0) + log.xpEarned;
  });

  const cellsCount = 168; // 24 weeks * 7 days
  const startDate = new Date();
  startDate.setDate(today.getDate() - cellsCount + 1);

  for (let i = 0; i < cellsCount; i++) {
    const currentCellDate = new Date(startDate);
    currentCellDate.setDate(startDate.getDate() + i);
    const dateKey = currentCellDate.toDateString();
    
    const xpVal = activityMap[dateKey] || 0;
    const cell = document.createElement('div');
    cell.className = 'activity-cell';
    cell.setAttribute('title', `${currentCellDate.toLocaleDateString()}: ${xpVal} XP`);

    // Styling cell colors based on activity magnitude
    if (xpVal > 0) {
      if (xpVal >= 50) {
        cell.classList.add('active'); // complete white glow
      } else {
        cell.classList.add('active-cyan'); // partial neon glow
      }
    }
    
    grid.appendChild(cell);
  }
}

// --- PROGRESS GOAL WIDGET ---
function updateDailyGoalWidget() {
  const circle = document.getElementById('goal-circle');
  const percentText = document.getElementById('goal-percentage');
  const statsText = document.getElementById('goal-stats');
  
  const dailyTarget = 50; // 50 XP daily target
  const currentProgress = Math.min(state.dailyXp, dailyTarget);
  const percentage = Math.round((currentProgress / dailyTarget) * 100);
  
  // Calculate SVG dashoffset (2 * PI * r = 251.2)
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (currentProgress / dailyTarget) * circumference;
  
  circle.style.strokeDashoffset = offset;
  percentText.textContent = `${percentage}%`;
  statsText.textContent = `${state.dailyXp} / ${dailyTarget} XP`;
}

// --- UPDATE HEADER USER STATS ---
function updateUIStats() {
  userStreakEl.textContent = state.streak;
  userXpEl.textContent = state.xp;
  
  const lvlInfo = getLevelInfo(state.xp);
  userLevelTitleEl.textContent = `Nível ${lvlInfo.level}`;
  userLevelBadgeEl.textContent = `${lvlInfo.badge} ${lvlInfo.title}`;
}

// --- FLASHCARDS LOGIC ---
let activeCardDeck = [];
let currentCardIndex = 0;
let isFlipped = false;
let currentDeckCategory = 'All';

const flashcardWrapper = document.getElementById('flashcard-wrapper');
const cardBtnAgain = document.getElementById('card-btn-again');
const cardBtnCorrect = document.getElementById('card-btn-correct');
const speakBtn = document.getElementById('btn-speak-audio');

function initFlashcards() {
  // Calculate counts for categories
  document.getElementById('count-all').textContent = vocabulary.length;
  document.getElementById('count-greetings').textContent = vocabulary.filter(v => v.category === 'Greetings').length;
  document.getElementById('count-food').textContent = vocabulary.filter(v => v.category === 'Food & Cafe').length;
  document.getElementById('count-travel').textContent = vocabulary.filter(v => v.category === 'Travel & City').length;
  document.getElementById('count-slang').textContent = vocabulary.filter(v => v.category === 'Slang & Culture').length;

  // Always show decks grid, hide active study arena on entering section
  document.getElementById('deck-selection-grid').style.display = 'grid';
  document.getElementById('deck-study-arena').style.display = 'none';
}

// Topic decks selection handler
const deckSelectCards = document.querySelectorAll('.deck-select-card');
deckSelectCards.forEach(cardEl => {
  cardEl.addEventListener('click', () => {
    const category = cardEl.getAttribute('data-category');
    startDeckStudy(category);
  });
});

// Back button handler
document.getElementById('btn-back-to-decks').addEventListener('click', () => {
  document.getElementById('deck-selection-grid').style.display = 'grid';
  document.getElementById('deck-study-arena').style.display = 'none';
  initFlashcards();
});

function startDeckStudy(category) {
  currentDeckCategory = category;
  filterDeck(category);
  renderCurrentCard();
  
  document.getElementById('deck-selection-grid').style.display = 'none';
  document.getElementById('deck-study-arena').style.display = 'flex';
}

function filterDeck(cat) {
  if (cat === 'All') {
    activeCardDeck = [...vocabulary];
  } else {
    activeCardDeck = vocabulary.filter(v => v.category === cat);
  }
  // Shuffle cards
  activeCardDeck.sort(() => Math.random() - 0.5);
  currentCardIndex = 0;
  isFlipped = false;
  flashcardWrapper.classList.remove('flipped');
}

function renderCurrentCard() {
  if (activeCardDeck.length === 0) {
    document.getElementById('card-portuguese-text').textContent = 'Fim do Deck';
    document.getElementById('card-pronunciation-text').textContent = '---';
    document.getElementById('card-english-text').textContent = 'No cards available';
    document.getElementById('card-example-text').textContent = '';
    document.getElementById('card-example-translation-text').textContent = '';
    return;
  }
  
  const card = activeCardDeck[currentCardIndex];
  
  // Front face
  document.getElementById('card-front-category').textContent = `[${card.category.toUpperCase()}]`;
  document.getElementById('card-front-difficulty').textContent = `NÍVEL: ${card.difficulty}`;
  document.getElementById('card-portuguese-text').innerHTML = makeHoverableSentence(card.portuguese);
  document.getElementById('card-pronunciation-text').textContent = `Pronúncia: /${card.pronunciation}/`;
  
  // Back face
  document.getElementById('card-back-category').textContent = `[${card.category.toUpperCase()}]`;
  document.getElementById('card-english-text').textContent = card.english;
  document.getElementById('card-example-text').innerHTML = makeHoverableSentence(card.example);
  document.getElementById('card-example-translation-text').textContent = card.exampleTranslation;
}

// Flipping Card click
flashcardWrapper.addEventListener('click', () => {
  isFlipped = !isFlipped;
  playCardFlip();
  if (isFlipped) {
    flashcardWrapper.classList.add('flipped');
  } else {
    flashcardWrapper.classList.remove('flipped');
  }
});

// Flashcard buttons
cardBtnAgain.addEventListener('click', (e) => {
  e.stopPropagation(); // prevent double flips
  if (activeCardDeck.length === 0) return;
  
  playCardFlip();
  // Move current card to the back of the deck to repeat it
  const currentCard = activeCardDeck.splice(currentCardIndex, 1)[0];
  activeCardDeck.push(currentCard);
  
  isFlipped = false;
  flashcardWrapper.classList.remove('flipped');
  setTimeout(renderCurrentCard, 200);
});

cardBtnCorrect.addEventListener('click', (e) => {
  e.stopPropagation();
  if (activeCardDeck.length === 0) return;
  
  playSuccess();
  const card = activeCardDeck[currentCardIndex];
  state.reviewsCount += 1;
  
  // Mark as reviewed
  if (!state.masteredVocab.includes(card.id)) {
    state.masteredVocab.push(card.id);
  }
  
  // Flashcard reviews yield 0 XP as requested
  logActivity(`Revisou cartão: "${card.portuguese}"`, 0);

  // Remove card from active rotation this deck session
  activeCardDeck.splice(currentCardIndex, 1);
  if (currentCardIndex >= activeCardDeck.length) {
    currentCardIndex = 0;
  }
  
  isFlipped = false;
  flashcardWrapper.classList.remove('flipped');
  setTimeout(renderCurrentCard, 200);
});

// Text-to-speech speaker button
speakBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (activeCardDeck.length === 0) return;
  
  const card = activeCardDeck[currentCardIndex];
  const utterance = new SpeechSynthesisUtterance(card.portuguese);
  
  // Find Portuguese voice options
  const voices = speechSynthesis.getVoices();
  const ptVoice = voices.find(voice => voice.lang.startsWith('pt'));
  if (ptVoice) {
    utterance.voice = ptVoice;
  }
  
  speechSynthesis.speak(utterance);
});

// Load voices once loaded in browser
if (typeof speechSynthesis !== 'undefined' && speechSynthesis.onvoiceschanged !== undefined) {
  speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices();
}

// --- QUIZ GAME ENGINE ---
let quizQuestions = [];
let quizCurrentIndex = 0;
let quizStreak = 0;
let quizCorrectCount = 0;

let quizSelectedValue = null;
let quizSelectedButton = null;
let quizIsSubmitted = false;
let currentActiveView = 'dashboard';

const quizQuestionNumEl = document.getElementById('quiz-question-number');
const quizStreakCountEl = document.getElementById('quiz-streak-count');
const quizProgressFill = document.getElementById('quiz-progress-fill');
const quizQuestionText = document.getElementById('quiz-question-text');
const quizOptionsBox = document.getElementById('quiz-options-box');
const quizInputBox = document.getElementById('quiz-input-box');
const quizTypedAnswer = document.getElementById('quiz-typed-answer');
const quizExplanation = document.getElementById('quiz-explanation');
const quizExplanationText = document.getElementById('quiz-explanation-text');
const quizResultMessage = document.getElementById('quiz-result-message');
const quizNextBtn = document.getElementById('quiz-next-btn');

function startNewQuizSession() {
  // Grab a pool of 12 quizzes starting from easy to hard
  quizQuestions = generateQuizSession(quizzes, 12);
  quizCurrentIndex = 0;
  quizCorrectCount = 0;
  quizStreak = 0;
  quizSelectedValue = null;
  quizSelectedButton = null;
  quizIsSubmitted = false;
  quizResultMessage.textContent = '';
  renderQuizQuestion();
}

function renderQuizQuestion() {
  quizResultMessage.textContent = '';
  quizExplanation.classList.remove('visible');
  quizTypedAnswer.value = '';
  quizTypedAnswer.classList.remove('correct', 'incorrect');
  quizSelectedValue = null;
  quizSelectedButton = null;
  quizIsSubmitted = false;
  
  if (quizCurrentIndex >= quizQuestions.length) {
    showQuizSummary();
    return;
  }
  
  const progressPercent = (quizCurrentIndex / quizQuestions.length) * 100;
  quizProgressFill.style.width = `${progressPercent}%`;
  
  quizQuestionNumEl.textContent = `QUESTÃO ${quizCurrentIndex + 1} DE ${quizQuestions.length}`;
  quizStreakCountEl.textContent = `ACERTOS CONSECUTIVOS: 🔥 ${quizStreak}`;
  
  const q = quizQuestions[quizCurrentIndex];
  quizQuestionText.innerHTML = makeHoverableSentence(q.question);
  document.getElementById('quiz-meta-difficulty').textContent = `[${q.difficulty} DIFFICULTY]`;
  
  if (q.type === 'multiple') {
    quizOptionsBox.style.display = 'flex';
    quizInputBox.style.display = 'none';
    quizNextBtn.textContent = 'Verificar Resposta';
    quizNextBtn.disabled = true;
    quizNextBtn.style.display = 'block';
    
    quizOptionsBox.innerHTML = '';
    const keyLabels = ['a', 'b', 'c', 'd'];
    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.className = 'quiz-opt-btn';
      btn.innerHTML = `<span class="kbd-badge">${keyLabels[idx]}</span> ${opt} <span>→</span>`;
      btn.addEventListener('click', () => selectQuizOption(opt, btn));
      quizOptionsBox.appendChild(btn);
    });
  } else {
    // Input-based quiz
    quizOptionsBox.style.display = 'none';
    quizInputBox.style.display = 'block';
    quizNextBtn.textContent = 'Verificar Resposta';
    quizNextBtn.disabled = true;
    quizNextBtn.style.display = 'block';
    
    // Enable the input element
    quizTypedAnswer.disabled = false;
    
    // Check keyup listener for Enter validation
    quizTypedAnswer.oninput = () => {
      quizNextBtn.disabled = (quizTypedAnswer.value.trim() === '');
    };
    
    quizTypedAnswer.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
      }
    };
    
    // Auto-focus the input box for immediate keyboard response
    setTimeout(() => {
      quizTypedAnswer.focus();
    }, 50);
  }
}

function selectQuizOption(val, btn) {
  if (quizIsSubmitted) return;
  
  // Clear other selections
  const buttons = quizOptionsBox.querySelectorAll('.quiz-opt-btn');
  buttons.forEach(b => b.classList.remove('selected'));
  
  btn.classList.add('selected');
  quizSelectedValue = val;
  quizSelectedButton = btn;
  
  // Enable Verify Answer button
  quizNextBtn.disabled = false;
  playCardFlip();
}

function checkQuizAnswer(userAns, buttonClicked) {
  const q = quizQuestions[quizCurrentIndex];
  quizIsSubmitted = true;
  
  // Disable option buttons or input after submitting
  const optionButtons = quizOptionsBox.querySelectorAll('.quiz-opt-btn');
  optionButtons.forEach(btn => {
    btn.disabled = true;
    btn.classList.remove('selected');
  });
  quizTypedAnswer.disabled = true;
  
  const cleanAnswer = q.answer.toLowerCase().trim();
  const cleanUserAns = userAns.toLowerCase().trim();
  
  let isCorrect = false;
  if (q.type === 'multiple') {
    isCorrect = (cleanUserAns === cleanAnswer);
  } else {
    isCorrect = (cleanUserAns === cleanAnswer);
  }
  
  if (isCorrect) {
    playSuccess();
    quizCorrectCount++;
    quizStreak++;
    state.correctQuizAnswers++;
    quizResultMessage.innerHTML = '<span style="color: var(--accent-success);">CORRETO! +10 XP</span>';
    
    if (buttonClicked) {
      buttonClicked.classList.add('correct');
    } else {
      quizTypedAnswer.classList.add('correct');
    }
    
    addXp(10);
  } else {
    playError();
    quizStreak = 0;
    quizResultMessage.innerHTML = `<span style="color: var(--accent-error);">INCORRETO. Resposta: "${q.answer}"</span>`;
    
    if (buttonClicked) {
      buttonClicked.classList.add('incorrect');
      // Highlight correct option too
      optionButtons.forEach(btn => {
        if (btn.textContent.toLowerCase().includes(cleanAnswer)) {
          btn.classList.add('correct');
        }
      });
    } else {
      quizTypedAnswer.classList.add('incorrect');
    }
  }
  
  // Render explanation block
  quizExplanationText.textContent = q.explanation;
  quizExplanation.classList.add('visible');
  
  // Show Next button
  quizNextBtn.disabled = false;
  quizNextBtn.textContent = 'Próxima Questão';
  
  state.totalQuizzes++;
  saveState();
}

quizNextBtn.addEventListener('click', () => {
  if (quizCurrentIndex >= quizQuestions.length) {
    // Redirect back to dashboard instead of restarting directly
    switchView('dashboard');
  } else if (!quizIsSubmitted) {
    // Verify answer
    const q = quizQuestions[quizCurrentIndex];
    if (q.type === 'multiple') {
      if (quizSelectedValue !== null) {
        checkQuizAnswer(quizSelectedValue, quizSelectedButton);
      }
    } else {
      checkQuizAnswer(quizTypedAnswer.value.trim(), null);
    }
  } else {
    // Load next question
    quizTypedAnswer.disabled = false;
    quizCurrentIndex++;
    renderQuizQuestion();
  }
});

function showQuizSummary() {
  quizProgressFill.style.width = '100%';
  quizQuestionNumEl.textContent = 'QUIZ TERMINADO';
  quizStreakCountEl.textContent = `PONTUAÇÃO FINAL: ${quizCorrectCount}/5`;
  quizIsSubmitted = true;
  
  const xpReward = quizCorrectCount * 5;
  addXp(xpReward);
  
  quizQuestionText.textContent = 'Desafio Concluído!';
  quizOptionsBox.style.display = 'none';
  quizInputBox.style.display = 'none';
  quizExplanation.classList.remove('visible');
  
  let summaryText = `Você completou a rodada de exercícios!<br>
                    <strong>Acertos:</strong> ${quizCorrectCount} de 5<br>
                    <strong>Bônus Recebido:</strong> +${xpReward} XP<br><br>`;
  
  if (quizCorrectCount === 5) {
    summaryText += '✨ INCRÍVEL! Desempenho perfeito de 100% de precisão!';
  } else if (quizCorrectCount >= 3) {
    summaryText += '👍 Bom trabalho! Continue praticando para masterizar o vocabulário.';
  } else {
    summaryText += '📚 Estude mais alguns cartões de vocabulário e tente novamente.';
  }
  
  quizResultMessage.innerHTML = `<div style="line-height: 1.6; font-size:1.05rem;">${summaryText}</div>`;
  
  // Show exit button
  quizNextBtn.style.display = 'block';
  quizNextBtn.disabled = false;
  quizNextBtn.textContent = 'Voltar ao Painel';
  
  logActivity(`Completou Desafio de Quiz (${quizCorrectCount}/5 acertos)`, xpReward);
}

// Trigger start quiz from dashboard banner
document.getElementById('dash-start-quiz').addEventListener('click', () => {
  switchView('quiz');
});

// --- VERB MATRIX & CONJUGATION PRACTICE ---
let activeVerbTense = 'present';
let verbSearchQuery = '';

const verbSearchInput = document.getElementById('verb-search');
const verbTenseTabs = document.querySelectorAll('.verb-tab');
const verbsContainer = document.getElementById('verbs-render-container');

verbSearchInput.addEventListener('input', (e) => {
  verbSearchQuery = e.target.value.toLowerCase().trim();
  renderVerbs();
});

verbTenseTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    verbTenseTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    activeVerbTense = tab.getAttribute('data-tense');
    renderVerbs();
  });
});

function renderVerbs() {
  verbsContainer.innerHTML = '';
  
  const filteredVerbs = verbs.filter(v => 
    v.verb.toLowerCase().includes(verbSearchQuery) || 
    v.meaning.toLowerCase().includes(verbSearchQuery)
  );

  if (filteredVerbs.length === 0) {
    verbsContainer.innerHTML = `<div style="color: var(--text-dim); text-align: center; font-size: 1rem; padding: 2rem;">Nenhum verbo corresponde à busca "${verbSearchQuery}"</div>`;
    return;
  }

  filteredVerbs.forEach(v => {
    const card = document.createElement('div');
    card.className = 'verb-matrix-card';
    
    card.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: baseline;">
        <h3 style="font-size: 1.75rem; font-weight: 700; letter-spacing: -0.02em;">${v.verb} <span style="font-size: 1rem; font-weight: 400; color: var(--text-dim); font-family: var(--font-mono);">${v.meaning}</span></h3>
        <span style="font-family: var(--font-mono); font-size: 0.7rem; color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.08em;">INDICATIVO // ${activeVerbTense.toUpperCase()}</span>
      </div>
      <div class="verb-matrix-grid">
        <div class="conjugation-cell">
          <span class="subject">Eu</span>
          <span class="form">${makeHoverableSentence(v.conjugations[activeVerbTense].eu)}</span>
        </div>
        <div class="conjugation-cell">
          <span class="subject">Tu</span>
          <span class="form">${makeHoverableSentence(v.conjugations[activeVerbTense].tu)}</span>
        </div>
        <div class="conjugation-cell">
          <span class="subject">Ele/Ela</span>
          <span class="form">${makeHoverableSentence(v.conjugations[activeVerbTense].ele)}</span>
        </div>
        <div class="conjugation-cell">
          <span class="subject">Nós</span>
          <span class="form">${makeHoverableSentence(v.conjugations[activeVerbTense].nos)}</span>
        </div>
        <div class="conjugation-cell">
          <span class="subject">Eles/Elas</span>
          <span class="form">${makeHoverableSentence(v.conjugations[activeVerbTense].eles)}</span>
        </div>
      </div>
    `;
    verbsContainer.appendChild(card);
  });
}

// --- VERB PRACTICE GAME ---
let trainingVerb = null;
let trainingTense = 'present';
const subjectsList = ['eu', 'tu', 'ele', 'nos', 'eles'];
const subjectsLabels = { eu: 'Eu', tu: 'Tu', ele: 'Ele/Ela', nos: 'Nós', eles: 'Eles/Elas' };

const trainingVerbName = document.getElementById('training-verb-name');
const verbInputsContainer = document.getElementById('verb-inputs-container');
const btnVerbCheck = document.getElementById('btn-verb-training-check');
const btnVerbReset = document.getElementById('btn-verb-training-reset');
const trainingFeedback = document.getElementById('training-feedback');

function initVerbTrainingGame() {
  // Choose random verb & tense
  const randVerb = verbs[Math.floor(Math.random() * verbs.length)];
  const tenses = ['present', 'preterite', 'future'];
  const randTense = tenses[Math.floor(Math.random() * tenses.length)];
  
  trainingVerb = randVerb;
  trainingTense = randTense;
  
  const tensePt = randTense === 'present' ? 'PRESENTE' : randTense === 'preterite' ? 'PASSADO' : 'FUTURO';
  trainingVerbName.textContent = `VERBO: ${randVerb.verb.toUpperCase()} (${tensePt})`;
  
  verbInputsContainer.innerHTML = '';
  trainingFeedback.textContent = '';
  
  subjectsList.forEach(sub => {
    const row = document.createElement('div');
    row.className = 'verb-training-row';
    row.innerHTML = `
      <span class="subject-lbl">${subjectsLabels[sub]}</span>
      <input type="text" class="verb-training-input" data-sub="${sub}" placeholder="Digite a conjugação..." autocomplete="off">
    `;
    verbInputsContainer.appendChild(row);
  });
}

btnVerbCheck.addEventListener('click', () => {
  if (!trainingVerb) return;
  
  const inputs = verbInputsContainer.querySelectorAll('.verb-training-input');
  let allCorrect = true;
  
  inputs.forEach(input => {
    const sub = input.getAttribute('data-sub');
    const userVal = input.value.trim().toLowerCase();
    const correctVal = trainingVerb.conjugations[trainingTense][sub].toLowerCase().trim();
    
    if (userVal === correctVal) {
      input.classList.remove('incorrect');
      input.classList.add('correct');
    } else {
      input.classList.remove('correct');
      input.classList.add('incorrect');
      allCorrect = false;
    }
  });

  if (allCorrect) {
    playSuccess();
    trainingFeedback.innerHTML = '<span style="color: var(--accent-success);">TUDO CORRETO! +15 XP</span>';
    addXp(15);
    logActivity(`Acertou conjugação de "${trainingVerb.verb}" (${trainingTense})`, 15);
    
    // Lock inputs
    inputs.forEach(i => i.disabled = true);
    
    // Change check button to Next Verb
    btnVerbCheck.textContent = 'Próximo Verbo';
    const newCheckBtn = btnVerbCheck.cloneNode(true);
    btnVerbCheck.parentNode.replaceChild(newCheckBtn, btnVerbCheck);
    
    newCheckBtn.addEventListener('click', () => {
      // restore normal check button
      newCheckBtn.textContent = 'Verificar Respostas';
      newCheckBtn.parentNode.replaceChild(btnVerbCheck, newCheckBtn);
      initVerbTrainingGame();
    });
  } else {
    playError();
    trainingFeedback.innerHTML = '<span style="color: var(--accent-error);">Algumas conjugações estão incorretas. Tente novamente!</span>';
  }
});

btnVerbReset.addEventListener('click', () => {
  initVerbTrainingGame();
});

// --- PROGRESS ANALYTICS VIEW ---
function updateProgressView() {
  document.getElementById('stats-reviewed').textContent = state.masteredVocab.length;
  
  const quizAccuracy = state.totalQuizzes > 0 ? Math.round((state.correctQuizAnswers / state.totalQuizzes) * 100) : 0;
  document.getElementById('stats-accuracy').textContent = `${quizAccuracy}%`;
  
  // Simple streak metric: total times daily target achieved
  const streakAchievedCount = state.historyLog.filter(l => l.event.includes('Meta diária')).length;
  document.getElementById('stats-streak-record').textContent = streakAchievedCount;
  
  renderBadges();
  renderHistoryLogs();
}

function renderBadges() {
  const grid = document.getElementById('badge-grid');
  grid.innerHTML = '';
  
  BADGES.forEach(b => {
    const isUnlocked = state.unlockedBadges.includes(b.id);
    const card = document.createElement('div');
    card.className = `badge-card ${isUnlocked ? 'unlocked' : ''}`;
    card.innerHTML = `
      <div class="badge-icon">${b.icon}</div>
      <div class="badge-name">${b.name}</div>
      <div class="badge-desc">${b.desc}</div>
    `;
    grid.appendChild(card);
  });
}

function renderHistoryLogs() {
  const container = document.getElementById('progress-logs-container');
  container.innerHTML = '';
  
  if (state.historyLog.length === 0) {
    container.innerHTML = `<div style="text-align: center; color: var(--text-dim); font-size: 0.9rem; padding: 1rem 0;">Nenhuma atividade registrada ainda. Comece a praticar!</div>`;
    return;
  }
  
  state.historyLog.forEach(log => {
    const time = new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const date = new Date(log.timestamp).toLocaleDateString();
    
    const item = document.createElement('div');
    item.className = 'progress-item';
    item.innerHTML = `
      <div class="progress-item-left">
        <span class="progress-item-title">${log.event}</span>
        <span class="progress-item-meta">${date} às ${time}</span>
      </div>
      <span class="progress-item-right" style="color: ${log.xpEarned > 0 ? 'var(--accent-success)' : 'var(--text-dim)'}">
        ${log.xpEarned > 0 ? `+${log.xpEarned} XP` : '0 XP'}
      </span>
    `;
    container.appendChild(item);
  });
}

// --- INITIAL BUILD & TRIGGER ---
function init() {
  loadState();
  updateUIStats();
  applyTheme(state.theme);
  
  // Set view defaults
  switchView('dashboard');
}

// Global Keyboard Listener
window.addEventListener('keydown', (e) => {
  // Handle Backspace navigation
  if (e.key === 'Backspace') {
    // Ignore if typing inside input fields
    if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
      return;
    }
    e.preventDefault();
    
    // If inside flashcard study arena, go back to decks selection grid first
    if (currentActiveView === 'cards') {
      const studyArena = document.getElementById('deck-study-arena');
      if (studyArena && studyArena.style.display === 'flex') {
        document.getElementById('btn-back-to-decks').click();
        return;
      }
    }
    
    // Pop view history back
    if (viewHistory.length > 0) {
      const prev = viewHistory.pop();
      switchView(prev, true);
    }
    return;
  }

  // If on dashboard, pressing Enter starts a random quiz
  if (currentActiveView === 'dashboard') {
    if (e.key === 'Enter') {
      e.preventDefault();
      switchView('quiz');
    }
    return;
  }

  // Handle flashcard actions & category select shortcuts
  if (currentActiveView === 'cards') {
    const studyArena = document.getElementById('deck-study-arena');
    const selectionGrid = document.getElementById('deck-selection-grid');
    
    // If on decks select grid, click a-e to enter studies
    if (selectionGrid && selectionGrid.style.display !== 'none') {
      const key = e.key.toLowerCase();
      let selectedCategory = '';
      if (key === 'a') selectedCategory = 'Greetings';
      else if (key === 'b') selectedCategory = 'Food & Cafe';
      else if (key === 'c') selectedCategory = 'Travel & City';
      else if (key === 'd') selectedCategory = 'Slang & Culture';
      else if (key === 'e') selectedCategory = 'All';
      
      if (selectedCategory) {
        e.preventDefault();
        startDeckStudy(selectedCategory);
        return;
      }
    }
    
    // Handle flashcard reviews shortcuts when study view is open
    if (studyArena && studyArena.style.display === 'flex') {
      if (e.key === ' ') {
        e.preventDefault();
        flashcardWrapper.click();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        cardBtnCorrect.click();
      }
    }
    return;
  }

  if (currentActiveView !== 'quiz') return;
  
  const q = quizQuestions[quizCurrentIndex];
  if (!q) return;

  // Handle option keys (A-D or 1-4) in multiple choice
  if (q.type === 'multiple' && !quizIsSubmitted) {
    const key = e.key.toLowerCase();
    let optIdx = -1;
    if (key === 'a') optIdx = 0;
    else if (key === 'b') optIdx = 1;
    else if (key === 'c') optIdx = 2;
    else if (key === 'd') optIdx = 3;
    else if (key === '1') optIdx = 0;
    else if (key === '2') optIdx = 1;
    else if (key === '3') optIdx = 2;
    else if (key === '4') optIdx = 3;

    if (optIdx !== -1 && optIdx < q.options.length) {
      e.preventDefault();
      const optionButtons = quizOptionsBox.querySelectorAll('.quiz-opt-btn');
      if (optionButtons[optIdx]) {
        selectQuizOption(q.options[optIdx], optionButtons[optIdx]);
      }
    }
  }

  // Handle Enter key for verification & next transitions
  if (e.key === 'Enter') {
    e.preventDefault();
    if (quizIsSubmitted) {
      if (quizNextBtn.style.display !== 'none' && !quizNextBtn.disabled) {
        quizNextBtn.click();
      }
    } else {
      if (q.type === 'multiple') {
        if (quizSelectedValue !== null) {
          checkQuizAnswer(quizSelectedValue, quizSelectedButton);
        }
      } else {
        const typedText = quizTypedAnswer.value.trim();
        if (typedText !== '') {
          checkQuizAnswer(typedText, null);
        }
      }
    }
  }
});

// Run app init
init();
