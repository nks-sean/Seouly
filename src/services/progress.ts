import type { AchievementDef, UserProgress } from '../types/seouly';
import { getTodayKey } from './storage';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-step',
    title: 'First Hello (안녕하세요)',
    description: 'Complete your first daily lesson.',
    icon: 'sparkles',
    xpBonus: 25,
  },
  {
    id: 'hangul-explorer',
    title: 'Hangul Decoder',
    description: 'Complete Stage 1: Korean Foundations (Days 1–4).',
    icon: 'book-open',
    xpBonus: 50,
  },
  {
    id: 'streak-3',
    title: '3-Day Rhythm',
    description: 'Maintain a 3-day Korean learning streak.',
    icon: 'flame',
    xpBonus: 40,
  },
  {
    id: 'streak-7',
    title: 'Seoul Week',
    description: 'Maintain a 7-day learning streak.',
    icon: 'flame',
    xpBonus: 80,
  },
  {
    id: 'foodie-ready',
    title: 'Bibimbap Ready',
    description: 'Complete Stage 3: Food & Restaurants (Days 9–11).',
    icon: 'utensils',
    xpBonus: 60,
  },
  {
    id: 'city-navigator',
    title: 'Subway Navigator',
    description: 'Complete Stage 4: Shopping & Transportation (Days 12–15).',
    icon: 'train',
    xpBonus: 70,
  },
  {
    id: 'phrase-collector',
    title: 'Pocket Phrasebook',
    description: 'Save 5 or more favourite travel phrases.',
    icon: 'bookmark',
    xpBonus: 25,
  },
  {
    id: 'roleplay-pro',
    title: 'Real-World Speaker',
    description: 'Complete at least 3 conversation simulations.',
    icon: 'message-circle',
    xpBonus: 60,
  },
  {
    id: 'hangul-speedster',
    title: 'Subway Speed Reader',
    description: 'Score 400+ points in Seoul Subway Rush or Block Snap.',
    icon: 'zap',
    xpBonus: 40,
  },
  {
    id: 'sharp-ears',
    title: 'Seoul Ears',
    description: 'Complete 5 listening comprehension exercises.',
    icon: 'headphones',
    xpBonus: 40,
  },
  {
    id: 'xp-500',
    title: 'Rising Traveller',
    description: 'Earn 500 total XP across lessons and practice.',
    icon: 'award',
    xpBonus: 50,
  },
  {
    id: 'traveller-certified',
    title: '21-Day Korea Ready',
    description: 'Complete all 21 days of the Seouly Traveller Programme.',
    icon: 'trophy',
    xpBonus: 150,
  },
];

function diffCalendarDays(dateA: string, dateB: string): number {
  const a = new Date(`${dateA}T00:00:00`);
  const b = new Date(`${dateB}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export function applyStudyActivity(
  progress: UserProgress,
  xpDelta: number
): UserProgress {
  const today = getTodayKey();
  let streakDays = progress.streakDays;

  if (!progress.lastStudyDate) {
    streakDays = 1;
  } else if (progress.lastStudyDate !== today) {
    const gap = diffCalendarDays(progress.lastStudyDate, today);
    if (gap === 1) {
      streakDays = progress.streakDays + 1;
    } else if (gap > 1) {
      streakDays = 1;
    }
  }

  const nextDailyXp = {
    ...progress.dailyXp,
    [today]: (progress.dailyXp[today] ?? 0) + xpDelta,
  };

  const updated: UserProgress = {
    ...progress,
    xp: progress.xp + xpDelta,
    dailyXp: nextDailyXp,
    streakDays,
    lastStudyDate: today,
  };

  return evaluateAchievements(updated);
}

export function evaluateAchievements(progress: UserProgress): UserProgress {
  const unlocked = new Set(progress.unlockedAchievements);
  const completedSet = new Set(progress.completedDays);
  let bonusXp = 0;

  const check = (id: string, condition: boolean) => {
    if (condition && !unlocked.has(id)) {
      unlocked.add(id);
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) bonusXp += def.xpBonus;
    }
  };

  check('first-step', progress.completedDays.length >= 1);
  check(
    'hangul-explorer',
    [1, 2, 3, 4].every((d) => completedSet.has(d))
  );
  check('streak-3', progress.streakDays >= 3);
  check('streak-7', progress.streakDays >= 7);
  check(
    'foodie-ready',
    [9, 10, 11].every((d) => completedSet.has(d))
  );
  check(
    'city-navigator',
    [12, 13, 14, 15].every((d) => completedSet.has(d))
  );
  check('phrase-collector', progress.favorites.length >= 5);
  check('roleplay-pro', progress.completedScenarios.length >= 3);
  check(
    'hangul-speedster',
    progress.arcadeHighScores.pochaRush >= 400 ||
      progress.arcadeHighScores.subwayRunner >= 400 ||
      progress.arcadeHighScores.subwayRush >= 400 ||
      progress.arcadeHighScores.blockSnap >= 400 ||
      progress.arcadeHighScores.menuBlitz >= 400
  );
  check('sharp-ears', progress.listeningCompletedCount >= 5);
  check('xp-500', progress.xp >= 500);
  check('traveller-certified', progress.completedDays.length >= 21);

  if (bonusXp === 0 && unlocked.size === progress.unlockedAchievements.length) {
    return progress;
  }

  return {
    ...progress,
    xp: progress.xp + bonusXp,
    unlockedAchievements: Array.from(unlocked),
  };
}

export function getDaysUntilTrip(travelDate: string): number | null {
  if (!travelDate) return null;
  const today = getTodayKey();
  const diff = diffCalendarDays(today, travelDate);
  return diff;
}

export function getRecommendedNextDay(progress: UserProgress): number {
  const completed = new Set(progress.completedDays);
  for (let d = 1; d <= 21; d++) {
    if (!completed.has(d) && d <= progress.unlockedUpToDay) {
      return d;
    }
  }
  return Math.min(21, progress.unlockedUpToDay);
}
