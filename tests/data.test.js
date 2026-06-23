import { describe, test, expect } from 'vitest';
import { vocabulary, phrases, verbs, quizzes, WORD_DICTIONARY } from '../src/data.js';

describe('Portuguese Course Data Validation', () => {
  
  test('Vocabulary data properties and types', () => {
    expect(vocabulary).toBeInstanceOf(Array);
    expect(vocabulary.length).toBeGreaterThanOrEqual(100);

    vocabulary.forEach(item => {
      expect(item).toHaveProperty('id');
      expect(typeof item.id).toBe('string');

      expect(item).toHaveProperty('portuguese');
      expect(typeof item.portuguese).toBe('string');
      expect(item.portuguese.length).toBeGreaterThan(0);

      expect(item).toHaveProperty('english');
      expect(typeof item.english).toBe('string');
      expect(item.english.length).toBeGreaterThan(0);

      expect(item).toHaveProperty('category');
      expect(typeof item.category).toBe('string');

      expect(item).toHaveProperty('difficulty');
      expect(['A1', 'A2', 'B1', 'B2']).toContain(item.difficulty);

      expect(item).toHaveProperty('example');
      expect(typeof item.example).toBe('string');

      expect(item).toHaveProperty('exampleTranslation');
      expect(typeof item.exampleTranslation).toBe('string');

      expect(item).toHaveProperty('pronunciation');
      expect(typeof item.pronunciation).toBe('string');
    });
  });

  test('Vocabulary unique IDs', () => {
    const ids = vocabulary.map(v => v.id);
    const uniqueIds = new Set(ids);
    expect(ids.length).toBe(uniqueIds.size);
  });

  test('Vocabulary categories mapping', () => {
    const validCategories = new Set([
      'Greetings',
      'Food & Cafe',
      'Travel & City',
      'Slang & Culture',
      'Numbers & Time',
      'Family & People',
      'Health & Body',
      'Work & Study',
      'Weather & Nature',
      'Emotions & Adjectives',
      'Shopping & Money',
      'Home & Daily Life',
      'Sports & Hobbies'
    ]);

    vocabulary.forEach(item => {
      expect(validCategories.has(item.category)).toBe(true);
    });
  });

  test('Phrases data validation', () => {
    expect(phrases).toBeInstanceOf(Array);
    expect(phrases.length).toBeGreaterThanOrEqual(20);

    const ids = phrases.map(p => p.id);
    const uniqueIds = new Set(ids);
    expect(ids.length).toBe(uniqueIds.size);

    phrases.forEach(phrase => {
      expect(phrase).toHaveProperty('id');
      expect(phrase).toHaveProperty('portuguese');
      expect(phrase).toHaveProperty('english');
      expect(phrase).toHaveProperty('category');
      expect(phrase).toHaveProperty('context');
      
      expect(phrase.portuguese.length).toBeGreaterThan(0);
      expect(phrase.english.length).toBeGreaterThan(0);
    });
  });

  test('Verbs data validation', () => {
    expect(verbs).toBeInstanceOf(Array);
    expect(verbs.length).toBeGreaterThanOrEqual(14);

    verbs.forEach(v => {
      expect(v).toHaveProperty('verb');
      expect(v).toHaveProperty('meaning');
      expect(v).toHaveProperty('conjugations');

      const conj = v.conjugations;
      expect(conj).toHaveProperty('present');
      expect(conj).toHaveProperty('preterite');
      expect(conj).toHaveProperty('future');

      ['present', 'preterite', 'future'].forEach(tense => {
        expect(conj[tense]).toHaveProperty('eu');
        expect(conj[tense]).toHaveProperty('tu');
        expect(conj[tense]).toHaveProperty('ele');
        expect(conj[tense]).toHaveProperty('nos');
        expect(conj[tense]).toHaveProperty('eles');
      });
    });
  });

  test('Quizzes data validation', () => {
    expect(quizzes).toBeInstanceOf(Array);
    expect(quizzes.length).toBeGreaterThanOrEqual(80);

    const ids = quizzes.map(q => q.id);
    const uniqueIds = new Set(ids);
    expect(ids.length).toBe(uniqueIds.size);

    quizzes.forEach(q => {
      expect(q).toHaveProperty('id');
      expect(q).toHaveProperty('type');
      expect(['multiple', 'input']).toContain(q.type);
      expect(q).toHaveProperty('question');
      expect(q).toHaveProperty('answer');
      expect(q).toHaveProperty('difficulty');
      expect(q).toHaveProperty('explanation');

      if (q.type === 'multiple') {
        expect(q).toHaveProperty('options');
        expect(q.options).toBeInstanceOf(Array);
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.options).toContain(q.answer);
      }
    });
  });

  test('Word dictionary validation', () => {
    expect(WORD_DICTIONARY).toBeInstanceOf(Object);
    const keys = Object.keys(WORD_DICTIONARY);
    expect(keys.length).toBeGreaterThanOrEqual(200);

    keys.forEach(key => {
      expect(key).toBe(key.toLowerCase());
      expect(typeof WORD_DICTIONARY[key]).toBe('string');
      expect(WORD_DICTIONARY[key].length).toBeGreaterThan(0);
    });
  });

});
