import { useEffect, useState } from 'react';
import {
  BookOpen,
  Compass,
  Download,
  Flame,
  Gamepad2,
  Home,
  MessageSquare,
  ShieldAlert,
  User,
  WifiOff,
  Zap,
} from 'lucide-react';
import type { NavTab, OnboardingProfile, UserProgress, UserSettings } from './types/seouly';
import {
  cachePhrasebookOffline,
  getOfflinePhrasebookStatus,
  getTodayKey,
  loadProgress,
  resetAllProgress,
  saveProgress,
} from './services/storage';
import { applyStudyActivity, evaluateAchievements } from './services/progress';
import { PHRASEBOOK } from './data/phrasebook';
import { OnboardingModal } from './components/OnboardingModal';
import { DashboardPage } from './pages/DashboardPage';
import { GamesPage } from './pages/GamesPage';
import { LearnPage } from './pages/LearnPage';
import { PracticePage } from './pages/PracticePage';
import { PhrasebookPage } from './pages/PhrasebookPage';
import { SurvivalModePage } from './pages/SurvivalModePage';
import { ProfilePage } from './pages/ProfilePage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Overview', shortLabel: 'Home', icon: Home },
  { id: 'learn', label: '21-Day Plan', shortLabel: 'Learn', icon: BookOpen },
  { id: 'games', label: 'Games', shortLabel: 'Games', icon: Gamepad2 },
  { id: 'practice', label: 'Practice', shortLabel: 'Practice', icon: MessageSquare },
  { id: 'phrasebook', label: 'Phrasebook', shortLabel: 'Phrases', icon: Compass },
  { id: 'survival', label: 'Survival Mode', shortLabel: 'Survival', icon: ShieldAlert },
  { id: 'profile', label: 'Progress', shortLabel: 'Progress', icon: User },
];

export default function App() {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [activeLessonDay, setActiveLessonDay] = useState<number | null>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    () => !loadProgress().onboarding.completed
  );
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [offlineSyncCount, setOfflineSyncCount] = useState<number>(0);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleInstall);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleInstall);
    };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const synced = await cachePhrasebookOffline(PHRASEBOOK);
      if (active && synced) {
        setOfflineSyncCount(synced.count);
      } else {
        const status = await getOfflinePhrasebookStatus();
        if (active) setOfflineSyncCount(status.count);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const handleCompleteOnboarding = (profile: OnboardingProfile) => {
    setProgress((prev) => ({
      ...prev,
      onboarding: profile,
      unlockedUpToDay:
        profile.experienceLevel === 'hangul-known'
          ? Math.max(prev.unlockedUpToDay, 4)
          : Math.max(prev.unlockedUpToDay, 1),
    }));
    setShowOnboarding(false);
  };

  const handleToggleFavorite = (id: string) => {
    setProgress((prev) => {
      const exists = prev.favorites.includes(id);
      const favorites = exists
        ? prev.favorites.filter((f) => f !== id)
        : [...prev.favorites, id];
      return evaluateAchievements({ ...prev, favorites });
    });
  };

  const handleArcadeComplete = (
    game: 'pochaRush' | 'subwayRunner' | 'subwayRush' | 'blockSnap' | 'menuBlitz',
    score: number,
    xpEarned: number
  ) => {
    setProgress((prev) =>
      applyStudyActivity(
        {
          ...prev,
          arcadeHighScores: {
            ...prev.arcadeHighScores,
            [game]: Math.max(prev.arcadeHighScores[game], score),
          },
        },
        xpEarned
      )
    );
  };

  const handleLessonComplete = (day: number, scorePercent: number, xpEarned: number) => {
    setProgress((prev) => {
      const completedDays = prev.completedDays.includes(day)
        ? prev.completedDays
        : [...prev.completedDays, day].sort((a, b) => a - b);
      const unlockedUpToDay = Math.min(21, Math.max(prev.unlockedUpToDay, day + 1));
      const prevBest = prev.quizScores[`day-${day}`] ?? 0;
      const nextBase: UserProgress = {
        ...prev,
        completedDays,
        unlockedUpToDay,
        lastActiveDay: day,
        quizScores: {
          ...prev.quizScores,
          [`day-${day}`]: Math.max(prevBest, scorePercent),
        },
      };
      return applyStudyActivity(nextBase, xpEarned);
    });
  };

  const handleScenarioComplete = (scenarioId: string, xpReward: number) => {
    setProgress((prev) => {
      const completedScenarios = prev.completedScenarios.includes(scenarioId)
        ? prev.completedScenarios
        : [...prev.completedScenarios, scenarioId];
      return applyStudyActivity({ ...prev, completedScenarios }, xpReward);
    });
  };

  const handleListeningComplete = () => {
    setProgress((prev) =>
      evaluateAchievements({
        ...prev,
        listeningCompletedCount: prev.listeningCompletedCount + 1,
      })
    );
  };

  const handleHangulPracticed = () => {
    setProgress((prev) => ({
      ...prev,
      hangulPracticedCount: prev.hangulPracticedCount + 1,
    }));
  };

  const handleDailyChallengeComplete = (xpEarned: number) => {
    setProgress((prev) =>
      applyStudyActivity(
        {
          ...prev,
          completedDailyChallengeDate: getTodayKey(),
        },
        xpEarned
      )
    );
  };

  const handleUpdateSettings = (patch: Partial<UserSettings>) => {
    setProgress((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleResetProgress = () => {
    const fresh = resetAllProgress();
    setProgress(fresh);
    setActiveLessonDay(null);
    setShowOnboarding(true);
  };

  const handleStartDay = (day: number) => {
    setActiveLessonDay(day);
    setActiveTab('learn');
  };

  return (
    <div className="min-h-screen bg-[#F9F8F6] text-[#141413] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#E6E3DC] bg-white px-3.5 py-5">
        <div className="flex items-center gap-2.5 px-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D94832] font-kr text-base font-bold text-white">
            한
          </div>
          <div className="leading-tight">
            <div className="text-[15px] font-semibold tracking-tight text-[#141413]">Seouly</div>
            <div className="text-[11px] text-[#64625D]">Korean for Travellers</div>
          </div>
        </div>

        <nav className="mt-7 flex-1 space-y-0.5" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const isSurvival = item.id === 'survival';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id !== 'learn') setActiveLessonDay(null);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#F2F0EB] text-[#141413] font-semibold'
                    : 'text-[#64625D] hover:bg-[#F9F8F6] hover:text-[#141413]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    size={16}
                    strokeWidth={active ? 2.1 : 1.75}
                    className={
                      isSurvival
                        ? 'text-[#D94832]'
                        : active
                          ? 'text-[#141413]'
                          : 'text-[#94918A]'
                    }
                  />
                  <span>{item.label}</span>
                </span>
                {isSurvival && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#D94832]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Quiet Sidebar Footer */}
        <div className="space-y-2.5 border-t border-[#E6E3DC] pt-3.5 px-1">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#64625D]">
              <Flame size={14} className="text-[#D94832]" />
              {progress.streakDays}d streak
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-[#64625D]">
              <Zap size={14} className="text-[#141413]" />
              {progress.xp} XP
            </span>
          </div>

          {installPrompt && (
            <button
              type="button"
              onClick={handleInstallPwa}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E6E3DC] bg-[#F9F8F6] px-3 py-2 text-xs font-medium text-[#141413] hover:border-[#141413]/30 cursor-pointer"
            >
              <Download size={13} /> Install Seouly
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex lg:hidden items-center justify-between border-b border-[#E6E3DC] bg-white/95 px-4 py-3 backdrop-blur-xs">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#D94832] font-kr text-sm font-bold text-white">
            한
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-[#141413]">Seouly</span>
        </div>

        <div className="flex items-center gap-3 text-xs font-medium tabular-nums text-[#64625D]">
          {!isOnline && (
            <span className="inline-flex items-center gap-1 text-[#D94832]">
              <WifiOff size={13} /> Offline
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Flame size={13} className="text-[#D94832]" /> {progress.streakDays}d
          </span>
          <span className="inline-flex items-center gap-1">
            <Zap size={13} className="text-[#141413]" /> {progress.xp}
          </span>
          {installPrompt && (
            <button
              type="button"
              onClick={handleInstallPwa}
              className="rounded-md border border-[#E6E3DC] p-1.5 text-[#141413]"
              aria-label="Install app"
            >
              <Download size={13} />
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-60 pb-24 lg:pb-14">
        {!isOnline && (
          <div className="border-b border-[#E6E3DC] bg-[#F2F0EB] px-4 py-2 text-center text-xs font-medium text-[#141413]">
            Offline mode — Phrasebook, Survival Mode, and saved lessons remain available locally.
          </div>
        )}

        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
          {activeTab === 'home' && (
            <DashboardPage
              progress={progress}
              onStartDay={handleStartDay}
              onNavigate={(t) => {
                setActiveTab(t);
                if (t !== 'learn') setActiveLessonDay(null);
              }}
            />
          )}

          {activeTab === 'learn' && (
            <LearnPage
              progress={progress}
              activeDay={activeLessonDay}
              onSelectDay={setActiveLessonDay}
              onToggleFavorite={handleToggleFavorite}
              onListeningComplete={handleListeningComplete}
              onHangulPracticed={handleHangulPracticed}
              onLessonComplete={handleLessonComplete}
            />
          )}

          {activeTab === 'games' && (
            <GamesPage
              progress={progress}
              onArcadeComplete={handleArcadeComplete}
            />
          )}

          {activeTab === 'practice' && (
            <PracticePage
              progress={progress}
              onListeningComplete={handleListeningComplete}
              onScenarioComplete={handleScenarioComplete}
              onDailyChallengeComplete={handleDailyChallengeComplete}
            />
          )}

          {activeTab === 'phrasebook' && (
            <PhrasebookPage
              favorites={progress.favorites}
              isOnline={isOnline}
              offlineSyncCount={offlineSyncCount}
              onToggleFavorite={handleToggleFavorite}
            />
          )}

          {activeTab === 'survival' && <SurvivalModePage isOnline={isOnline} />}

          {activeTab === 'profile' && (
            <ProfilePage
              progress={progress}
              onUpdateSettings={handleUpdateSettings}
              onEditOnboarding={() => setShowOnboarding(true)}
              onResetProgress={handleResetProgress}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed bottom-0 inset-x-0 z-30 flex lg:hidden items-center justify-around border-t border-[#E6E3DC] bg-white/95 px-1 pt-2 pb-safe backdrop-blur-xs"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                if (item.id !== 'learn') setActiveLessonDay(null);
              }}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium transition cursor-pointer ${
                active
                  ? item.id === 'survival'
                    ? 'text-[#D94832] font-semibold'
                    : 'text-[#141413] font-semibold'
                  : 'text-[#94918A]'
              }`}
            >
              <Icon size={19} strokeWidth={active ? 2.2 : 1.75} />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {showOnboarding && (
        <OnboardingModal
          initialProfile={progress.onboarding}
          onComplete={handleCompleteOnboarding}
          onQuickJump={(tab) => {
            setActiveTab(tab);
            setShowOnboarding(false);
          }}
        />
      )}
    </div>
  );
}
