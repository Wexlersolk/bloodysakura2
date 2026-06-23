export const XP_LEVELS = [
  { level: 1, minXp: 0, title: 'Novato', badge: '🔰' },
  { level: 2, minXp: 100, title: 'Iniciante', badge: '🗼' },
  { level: 3, minXp: 300, title: 'Viajante', badge: '🚊' },
  { level: 4, minXp: 600, title: 'Conversador', badge: '🎏' },
  { level: 5, minXp: 1000, title: 'Mestre Tokyo', badge: '🥋' }
];

export const BADGES = [
  { id: 'b1', name: 'Primeiro Passo', desc: 'Ganhou seus primeiros 10 XP', icon: '🐾' },
  { id: 'b2', name: 'Mestre dos Cartões', desc: 'Revisou 15 cartões de vocabulário', icon: '🗂️' },
  { id: 'b3', name: 'Mente Rápida', desc: 'Acertou 3 questões seguidas no Quiz', icon: '⚡' },
  { id: 'b4', name: 'Cidadão de Sintra', desc: 'Alcançou o Nível 3 (Viajante)', icon: '🏰' },
  { id: 'b5', name: 'Chuva de XP', desc: 'Acumulou 500 XP totais', icon: '🌧️' }
];

export function getLevelInfo(xp) {
  let active = XP_LEVELS[0];
  for (let i = 0; i < XP_LEVELS.length; i++) {
    if (xp >= XP_LEVELS[i].minXp) {
      active = XP_LEVELS[i];
    }
  }
  return active;
}

export function makeHoverableSentence(sentence, wordDictionary = {}) {
  if (!sentence) return '';
  // Split on spaces and preserve them
  const tokens = sentence.split(/(\s+)/);
  
  return tokens.map(token => {
    if (/^\s+$/.test(token)) {
      return token;
    }
    
    // Separate words and punctuation
    const parts = token.split(/([a-zA-ZáàâãéèêíóòôõúùûçñÁÀÂÃÉÈÊÍÓÒÔÕÚÙÛÇÑ\-\']+)/);
    return parts.map(part => {
      if (/^[a-zA-ZáàâãéèêíóòôõúùûçñÁÀÂÃÉÈÊÍÓÒÔÕÚÙÛÇÑ\-\']+$/.test(part)) {
        const cleanWord = part.toLowerCase().replace(/[\-\']/g, '');
        const translation = wordDictionary[part.toLowerCase()] || wordDictionary[cleanWord] || '';
        
        if (translation) {
          return `<span class="hover-word" data-tooltip="${translation}">${part}</span>`;
        }
        return part;
      }
      return part;
    }).join('');
  }).join('');
}

export function checkDailyReset(state, today = new Date()) {
  const updatedState = { ...state };
  if (updatedState.lastStudyDate) {
    const todayStr = today.toDateString();
    const lastDateStr = new Date(updatedState.lastStudyDate).toDateString();
    if (todayStr !== lastDateStr) {
      updatedState.dailyXp = 0; // reset daily target progress
    }
  }
  return updatedState;
}

export function verifyStreak(state, today = new Date()) {
  const updatedState = { ...state };
  if (!updatedState.lastStudyDate) return updatedState;
  
  const lastStudy = new Date(updatedState.lastStudyDate);
  
  // Calculate difference in days
  const diffTime = Math.abs(today - lastStudy);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  // If more than 1 day has passed without study (i.e. diffDays > 2), streak resets
  if (diffDays > 2) {
    updatedState.streak = 0;
  }
  return updatedState;
}

export function generateQuizSession(quizzesPool, targetCount = 12) {
  const difficulties = ['A1', 'A2', 'B1', 'B2'];
  const countPerDifficulty = { A1: 4, A2: 4, B1: 3, B2: 1 };
  
  let selected = [];
  
  // Group all available quizzes by difficulty
  const grouped = {};
  difficulties.forEach(diff => {
    grouped[diff] = quizzesPool.filter(q => q.difficulty === diff).sort(() => Math.random() - 0.5);
  });
  
  // Select the requested number from each tier
  difficulties.forEach(diff => {
    const needed = countPerDifficulty[diff];
    const items = grouped[diff].slice(0, needed);
    selected = selected.concat(items);
  });
  
  // If we don't have exactly targetCount, fill up from leftovers
  if (selected.length < targetCount) {
    const selectedIds = new Set(selected.map(q => q.id));
    const remaining = quizzesPool.filter(q => !selectedIds.has(q.id)).sort(() => Math.random() - 0.5);
    selected = selected.concat(remaining.slice(0, targetCount - selected.length));
  }
  
  // Ensure they are sorted by difficulty: A1 < A2 < B1 < B2
  const diffRank = { A1: 0, A2: 1, B1: 2, B2: 3 };
  selected.sort((a, b) => diffRank[a.difficulty] - diffRank[b.difficulty]);
  
  return selected.slice(0, targetCount);
}

