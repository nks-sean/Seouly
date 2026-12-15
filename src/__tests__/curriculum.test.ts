import { describe, expect, it } from 'vitest';
import { ALL_VOCAB, CURRICULUM, getLessonByDay, STAGES } from '../data/curriculum';
import {
  CHOSEONG_LIST,
  HANGUL_CHARS,
  JONGSEONG_BASIC,
  JUNGSEONG_LIST,
  composeHangulSyllable,
} from '../data/hangul';

describe('21-Day Curriculum Integrity', () => {
  it('contains all 21 sequential days across all 6 stages', () => {
    expect(CURRICULUM).toHaveLength(21);
    expect(STAGES).toHaveLength(6);

    const days = CURRICULUM.map((l) => l.day);
    expect(days).toEqual(Array.from({ length: 21 }, (_, i) => i + 1));

    for (let d = 1; d <= 21; d++) {
      expect(getLessonByDay(d)?.day).toBe(d);
    }
  });

  it('gives every day valid vocabulary, cultural notes, and exercises', () => {
    const vocabIds = new Set<string>();
    const exerciseIds = new Set<string>();

    for (const lesson of CURRICULUM) {
      expect(lesson.title.trim().length).toBeGreaterThan(0);
      expect(lesson.culturalNote.trim().length).toBeGreaterThan(0);
      expect(lesson.pronunciationFocus.trim().length).toBeGreaterThan(0);
      expect(lesson.vocab.length).toBeGreaterThanOrEqual(4);
      expect(lesson.exercises.length).toBeGreaterThanOrEqual(4);

      for (const v of lesson.vocab) {
        expect(vocabIds.has(v.id)).toBe(false);
        vocabIds.add(v.id);
        expect(v.korean.trim().length).toBeGreaterThan(0);
        expect(v.english.trim().length).toBeGreaterThan(0);
        expect(v.romanization.trim().length).toBeGreaterThan(0);
      }

      for (const ex of lesson.exercises) {
        expect(exerciseIds.has(ex.id)).toBe(false);
        exerciseIds.add(ex.id);
        expect(ex.explanation.trim().length).toBeGreaterThan(0);

        if (ex.options) {
          expect(ex.options).toContain(ex.correctAnswer);
        }

        if (ex.type === 'syllable-order') {
          expect(ex.syllables).toBeDefined();
          const sortedBuilt = [...(ex.syllables ?? [])].sort().join('');
          const sortedTarget = [...ex.correctAnswer].sort().join('');
          expect(sortedBuilt).toBe(sortedTarget);
        }

        if (ex.type === 'match-pairs') {
          expect(ex.pairs?.length).toBeGreaterThanOrEqual(2);
        }
      }
    }

    expect(ALL_VOCAB.length).toBe(vocabIds.size);
  });
});

describe('Hangul Alphabet & Syllable Composition', () => {
  it('includes all 40 Hangul letters across all 4 groups', () => {
    expect(HANGUL_CHARS.filter((c) => c.group === 'basic-consonants')).toHaveLength(14);
    expect(HANGUL_CHARS.filter((c) => c.group === 'basic-vowels')).toHaveLength(10);
    expect(HANGUL_CHARS.filter((c) => c.group === 'double-consonants')).toHaveLength(5);
    expect(HANGUL_CHARS.filter((c) => c.group === 'compound-vowels')).toHaveLength(11);
    expect(HANGUL_CHARS).toHaveLength(40);
  });

  it('composes accurate Unicode Hangul syllable blocks', () => {
    const idxCho = (c: string) => CHOSEONG_LIST.findIndex((x) => x.char === c);
    const idxJung = (v: string) => JUNGSEONG_LIST.findIndex((x) => x.char === v);
    const idxJong = (b: string) => JONGSEONG_BASIC.find((x) => x.char === b)!.index;

    expect(composeHangulSyllable(idxCho('ㄱ'), idxJung('ㅏ'), 0)).toBe('가');
    expect(composeHangulSyllable(idxCho('ㄱ'), idxJung('ㅗ'), 0)).toBe('고');
    expect(composeHangulSyllable(idxCho('ㅎ'), idxJung('ㅏ'), idxJong('ㄴ'))).toBe('한');
    expect(composeHangulSyllable(idxCho('ㄱ'), idxJung('ㅡ'), idxJong('ㄹ'))).toBe('글');
    expect(composeHangulSyllable(idxCho('ㅁ'), idxJung('ㅜ'), idxJong('ㄹ'))).toBe('물');
  });
});
