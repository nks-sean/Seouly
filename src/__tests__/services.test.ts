import { describe, expect, it } from 'vitest';
import { createDefaultProgress } from '../services/storage';
import {
  applyStudyActivity,
  evaluateAchievements,
  getRecommendedNextDay,
} from '../services/progress';
import { BLOCK_SNAP_TARGETS, SUBWAY_SIGNS } from '../data/arcade';
import { getChefRank, POCHA_ORDERS } from '../data/pochaMenu';
import { composeWokDisplay } from '../game/pochaEngine';
import { getRunnerRank, SUBWAY_RUNNER_ITEMS } from '../data/subwayRunnerData';
import {
  CHOSEONG_LIST,
  JONGSEONG_BASIC,
  JUNGSEONG_LIST,
  composeHangulSyllable,
} from '../data/hangul';

describe('Hangul Arcade Data Integrity', () => {
  it('has valid Subway Rush signs across local and express tiers', () => {
    expect(SUBWAY_SIGNS.length).toBeGreaterThanOrEqual(20);
    expect(SUBWAY_SIGNS.filter((s) => s.tier === 'local').length).toBeGreaterThanOrEqual(10);
    expect(SUBWAY_SIGNS.filter((s) => s.tier === 'express').length).toBeGreaterThanOrEqual(10);

    const ids = new Set<string>();
    for (const sign of SUBWAY_SIGNS) {
      expect(ids.has(sign.id)).toBe(false);
      ids.add(sign.id);
      expect(sign.korean.trim().length).toBeGreaterThan(0);
      expect(sign.english.trim().length).toBeGreaterThan(0);
    }
  });

  it('composes every Block Snap target syllable accurately from its pieces', () => {
    expect(BLOCK_SNAP_TARGETS.length).toBeGreaterThanOrEqual(10);
    for (const target of BLOCK_SNAP_TARGETS) {
      const choIdx = CHOSEONG_LIST.findIndex((c) => c.char === target.choChar);
      const jungIdx = JUNGSEONG_LIST.findIndex((v) => v.char === target.jungChar);
      const jongIdx = target.jongChar
        ? JONGSEONG_BASIC.find((j) => j.char === target.jongChar)?.index ?? -1
        : 0;

      expect(choIdx).toBeGreaterThanOrEqual(0);
      expect(jungIdx).toBeGreaterThanOrEqual(0);
      expect(jongIdx).toBeGreaterThanOrEqual(0);
      expect(composeHangulSyllable(choIdx, jungIdx, jongIdx)).toBe(target.syllable);
    }
  });

  it('fuses every Pocha Rush order cleanly into its exact target Korean text across all 4 levels', () => {
    expect(POCHA_ORDERS.filter((o) => o.level === 1)).toHaveLength(6); // Vowels
    expect(POCHA_ORDERS.filter((o) => o.level === 2)).toHaveLength(8); // Consonants
    expect(POCHA_ORDERS.filter((o) => o.level === 3).length).toBeGreaterThanOrEqual(6); // Blocks
    expect(POCHA_ORDERS.filter((o) => o.level === 4).length).toBeGreaterThanOrEqual(10); // Words

    for (const order of POCHA_ORDERS) {
      expect(composeWokDisplay(order.pieces, order.mode)).toBe(order.korean);
    }

    expect(getChefRank(0).title).toBe('Apprentice');
    expect(getChefRank(700).title).toBe('Line Cook');
    expect(getChefRank(1500).title).toBe('Pocha Master');
    expect(getChefRank(2600).title).toBe('Myeongdong Legend');
  });

  it('validates Subway Runner stages and distinct wrong-flag distractors', () => {
    expect(SUBWAY_RUNNER_ITEMS.filter((i) => i.stage === 1).length).toBeGreaterThanOrEqual(10);
    expect(SUBWAY_RUNNER_ITEMS.filter((i) => i.stage === 2).length).toBeGreaterThanOrEqual(6);
    expect(SUBWAY_RUNNER_ITEMS.filter((i) => i.stage === 3).length).toBeGreaterThanOrEqual(6);
    expect(SUBWAY_RUNNER_ITEMS.filter((i) => i.stage === 4).length).toBeGreaterThanOrEqual(10);

    for (const item of SUBWAY_RUNNER_ITEMS) {
      expect(item.wrongLabels.length).toBeGreaterThanOrEqual(2);
      expect(item.wrongLabels).not.toContain(item.correctLabel);
    }

    expect(getRunnerRank(0).title).toBe('First-Time Rider');
    expect(getRunnerRank(600).title).toBe('Station Explorer');
    expect(getRunnerRank(1300).title).toBe('Seoul Commuter');
    expect(getRunnerRank(2400).title).toBe('Line 2 Express Legend');
  });
});

describe('Progress, Streak & Achievements Engine', () => {
  it('accumulates XP, starts a 1-day streak, and avoids duplicate achievement bonuses', () => {
    const base = createDefaultProgress();
    const afterStudy = applyStudyActivity(
      { ...base, completedDays: [1], unlockedUpToDay: 2 },
      60
    );

    expect(afterStudy.streakDays).toBe(1);
    expect(afterStudy.unlockedAchievements).toContain('first-step');
    expect(afterStudy.xp).toBe(85);

    const reEvaluated = evaluateAchievements(afterStudy);
    expect(reEvaluated.xp).toBe(85);
  });

  it('unlocks Hangul Speedster, Stage 1 & 21-day traveller achievements accurately', () => {
    const base = createDefaultProgress();
    const arcadeDone = evaluateAchievements({
      ...base,
      arcadeHighScores: {
        pochaRush: 0,
        subwayRunner: 500,
        subwayRush: 0,
        blockSnap: 0,
        menuBlitz: 0,
      },
    });
    expect(arcadeDone.unlockedAchievements).toContain('hangul-speedster');

    const stage1Done = evaluateAchievements({
      ...base,
      completedDays: [1, 2, 3, 4],
    });
    expect(stage1Done.unlockedAchievements).toContain('hangul-explorer');
    expect(stage1Done.unlockedAchievements).not.toContain('traveller-certified');

    const allDone = evaluateAchievements({
      ...base,
      completedDays: Array.from({ length: 21 }, (_, i) => i + 1),
    });
    expect(allDone.unlockedAchievements).toContain('traveller-certified');
  });

  it('recommends the first incomplete unlocked day', () => {
    const base = createDefaultProgress();
    expect(getRecommendedNextDay(base)).toBe(1);

    const mid = { ...base, completedDays: [1, 2], unlockedUpToDay: 3 };
    expect(getRecommendedNextDay(mid)).toBe(3);

    const skipped = { ...base, completedDays: [4], unlockedUpToDay: 5 };
    expect(getRecommendedNextDay(skipped)).toBe(1);
  });
});
