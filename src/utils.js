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
