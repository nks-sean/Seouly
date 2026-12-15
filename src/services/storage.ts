import type { PhraseItem, UserProgress } from '../types/seouly';

const PROGRESS_KEY = 'seouly_user_progress_v1';
const DB_NAME = 'seouly_offline_db';
const DB_VERSION = 1;
const PHRASE_STORE = 'phrases';
const META_STORE = 'meta';

export function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDefaultProgress(): UserProgress {
  return {
    onboarding: {
      completed: false,
      experienceLevel: 'zero',
      travelDate: '',
      dailyGoalMinutes: 20,
      learnerName: 'Traveller',
    },
    settings: {
      showRomanization: true,
      autoSlowAudio: false,
      soundEffects: true,
    },
    completedDays: [],
    unlockedUpToDay: 1,
    lastActiveDay: 1,
    xp: 0,
    dailyXp: {},
    streakDays: 0,
    lastStudyDate: null,
    favorites: [],
    completedScenarios: [],
    completedDailyChallengeDate: null,
    quizScores: {},
    unlockedAchievements: [],
    hangulPracticedCount: 0,
    listeningCompletedCount: 0,
    arcadeHighScores: {
      pochaRush: 0,
      subwayRunner: 0,
      subwayRush: 0,
      blockSnap: 0,
      menuBlitz: 0,
    },
  };
}

export function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    const defaults = createDefaultProgress();
    return {
      ...defaults,
      ...parsed,
      onboarding: { ...defaults.onboarding, ...(parsed.onboarding ?? {}) },
      settings: { ...defaults.settings, ...(parsed.settings ?? {}) },
      completedDays: Array.isArray(parsed.completedDays) ? parsed.completedDays : [],
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      completedScenarios: Array.isArray(parsed.completedScenarios)
        ? parsed.completedScenarios
        : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : [],
      arcadeHighScores: {
        ...defaults.arcadeHighScores,
        ...(parsed.arcadeHighScores ?? {}),
      },
      dailyXp: parsed.dailyXp ?? {},
      quizScores: parsed.quizScores ?? {},
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Storage quota exceeded or private browsing restriction
  }
}

export function resetAllProgress(): UserProgress {
  const fresh = createDefaultProgress();
  saveProgress(fresh);
  return fresh;
}

// IndexedDB for offline travel phrasebook caching
function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PHRASE_STORE)) {
        db.createObjectStore(PHRASE_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function cachePhrasebookOffline(phrases: PhraseItem[]): Promise<{
  syncedAt: string;
  count: number;
} | null> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction([PHRASE_STORE, META_STORE], 'readwrite');
    const phraseStore = tx.objectStore(PHRASE_STORE);
    const metaStore = tx.objectStore(META_STORE);

    for (const phrase of phrases) {
      phraseStore.put(phrase);
    }
    const syncedAt = new Date().toISOString();
    metaStore.put({ key: 'phrasebook_sync', syncedAt, count: phrases.length });

    return await new Promise((resolve, reject) => {
      tx.oncomplete = () => {
        db.close();
        resolve({ syncedAt, count: phrases.length });
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    return null;
  }
}

export async function getOfflinePhrasebookStatus(): Promise<{
  syncedAt: string | null;
  count: number;
}> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(META_STORE, 'readonly');
    const req = tx.objectStore(META_STORE).get('phrasebook_sync');
    return await new Promise((resolve) => {
      req.onsuccess = () => {
        db.close();
        const res = req.result as { syncedAt?: string; count?: number } | undefined;
        resolve({
          syncedAt: res?.syncedAt ?? null,
          count: res?.count ?? 0,
        });
      };
      req.onerror = () => {
        db.close();
        resolve({ syncedAt: null, count: 0 });
      };
    });
  } catch {
    return { syncedAt: null, count: 0 };
  }
}
