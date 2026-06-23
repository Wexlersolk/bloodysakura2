import { describe, test, expect } from 'vitest';
import { XP_LEVELS, BADGES, getLevelInfo, makeHoverableSentence, checkDailyReset, verifyStreak, generateQuizSession } from '../src/utils.js';

describe('Utility and Business Logic Tests', () => {

  describe('getLevelInfo', () => {
    test('Calculates level 1 correctly', () => {
      const lvl = getLevelInfo(0);
      expect(lvl.level).toBe(1);
      expect(lvl.title).toBe('Novato');
      expect(getLevelInfo(50).level).toBe(1);
      expect(getLevelInfo(99).level).toBe(1);
    });

    test('Calculates level 2 correctly', () => {
      const lvl = getLevelInfo(100);
      expect(lvl.level).toBe(2);
      expect(lvl.title).toBe('Iniciante');
      expect(getLevelInfo(250).level).toBe(2);
      expect(getLevelInfo(299).level).toBe(2);
    });

    test('Calculates level 3 correctly', () => {
      const lvl = getLevelInfo(300);
      expect(lvl.level).toBe(3);
      expect(lvl.title).toBe('Viajante');
      expect(getLevelInfo(500).level).toBe(3);
      expect(getLevelInfo(599).level).toBe(3);
    });

    test('Calculates level 4 correctly', () => {
      const lvl = getLevelInfo(600);
      expect(lvl.level).toBe(4);
      expect(lvl.title).toBe('Conversador');
      expect(getLevelInfo(850).level).toBe(4);
      expect(getLevelInfo(999).level).toBe(4);
    });

    test('Calculates level 5 correctly', () => {
      const lvl = getLevelInfo(1000);
      expect(lvl.level).toBe(5);
      expect(lvl.title).toBe('Mestre Tokyo');
      expect(getLevelInfo(5000).level).toBe(5);
    });
  });

  describe('makeHoverableSentence', () => {
    const mockDict = {
      'olá': 'hello',
      'pão': 'bread',
      'água': 'water',
      'como': 'how'
    };

    test('Returns empty string for null or empty input', () => {
      expect(makeHoverableSentence('')).toBe('');
      expect(makeHoverableSentence(null)).toBe('');
    });

    test('Wraps matching words in span with tooltip', () => {
      const result = makeHoverableSentence('Olá, pão e água.', mockDict);
      expect(result).toContain('<span class="hover-word" data-tooltip="hello">Olá</span>');
      expect(result).toContain('<span class="hover-word" data-tooltip="bread">pão</span>');
      expect(result).toContain('<span class="hover-word" data-tooltip="water">água</span>');
      expect(result).not.toContain('data-tooltip="e"');
    });

    test('Ignores words that are not in the dictionary', () => {
      const result = makeHoverableSentence('Um carro grande.', mockDict);
      expect(result).toBe('Um carro grande.');
    });

    test('Handles case insensitivity and punctuation removal', () => {
      const result = makeHoverableSentence('PÃO!', mockDict);
      expect(result).toContain('<span class="hover-word" data-tooltip="bread">PÃO</span>!');
    });
  });

  describe('checkDailyReset', () => {
    test('Resets dailyXp to 0 if lastStudyDate was yesterday', () => {
      const state = {
        xp: 150,
        dailyXp: 30,
        lastStudyDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
      };
      const today = new Date();
      const updated = checkDailyReset(state, today);
      expect(updated.dailyXp).toBe(0);
    });

    test('Keeps dailyXp if lastStudyDate is today', () => {
      const today = new Date();
      const state = {
        xp: 150,
        dailyXp: 30,
        lastStudyDate: today.toISOString()
      };
      const updated = checkDailyReset(state, today);
      expect(updated.dailyXp).toBe(30);
    });

    test('Does not throw if lastStudyDate is null', () => {
      const state = { xp: 0, dailyXp: 0, lastStudyDate: null };
      expect(() => checkDailyReset(state)).not.toThrow();
    });
  });

  describe('verifyStreak', () => {
    test('Keeps streak if lastStudyDate was yesterday', () => {
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const state = {
        streak: 5,
        lastStudyDate: yesterday.toISOString()
      };
      const today = new Date();
      const updated = verifyStreak(state, today);
      expect(updated.streak).toBe(5);
    });

    test('Resets streak to 0 if lastStudyDate was 3 days ago', () => {
      const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
      const state = {
        streak: 5,
        lastStudyDate: threeDaysAgo.toISOString()
      };
      const today = new Date();
      const updated = verifyStreak(state, today);
      expect(updated.streak).toBe(0);
    });

    test('Keeps streak if lastStudyDate was today', () => {
      const today = new Date();
      const state = {
        streak: 5,
        lastStudyDate: today.toISOString()
      };
      const updated = verifyStreak(state, today);
      expect(updated.streak).toBe(5);
    });
  });

  describe('generateQuizSession', () => {
    const mockPool = [
      { id: 'q1', difficulty: 'B1' },
      { id: 'q2', difficulty: 'A2' },
      { id: 'q3', difficulty: 'A1' },
      { id: 'q4', difficulty: 'B2' },
      { id: 'q5', difficulty: 'A1' },
      { id: 'q6', difficulty: 'A2' },
      { id: 'q7', difficulty: 'B1' },
      { id: 'q8', difficulty: 'A1' },
      { id: 'q9', difficulty: 'A2' },
      { id: 'q10', difficulty: 'B1' },
      { id: 'q11', difficulty: 'A1' },
      { id: 'q12', difficulty: 'A2' },
      { id: 'q13', difficulty: 'B2' },
      { id: 'q14', difficulty: 'A1' }
    ];

    test('Generates correct amount of questions', () => {
      const session = generateQuizSession(mockPool, 12);
      expect(session.length).toBe(12);
    });

    test('Sorts questions from easy to hard (A1 -> A2 -> B1 -> B2)', () => {
      const session = generateQuizSession(mockPool, 10);
      const diffRanks = session.map(q => {
        if (q.difficulty === 'A1') return 1;
        if (q.difficulty === 'A2') return 2;
        if (q.difficulty === 'B1') return 3;
        if (q.difficulty === 'B2') return 4;
        return 0;
      });

      // Assert that ranks are non-decreasing
      for (let i = 0; i < diffRanks.length - 1; i++) {
        expect(diffRanks[i]).toBeLessThanOrEqual(diffRanks[i + 1]);
      }
    });
  });

});

