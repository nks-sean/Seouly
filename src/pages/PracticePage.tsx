import { useMemo, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import type { Exercise, UserProgress, VocabItem } from '../types/seouly';
import { ALL_VOCAB } from '../data/curriculum';
import { getTodayKey } from '../services/storage';
import { ConversationSimulator } from '../components/ConversationSimulator';
import { QuizEngine } from '../components/QuizEngine';

interface PracticePageProps {
  progress: UserProgress;
  onListeningComplete: () => void;
  onScenarioComplete: (scenarioId: string, xpReward: number) => void;
  onDailyChallengeComplete: (xpEarned: number) => void;
}

type PracticeTab = 'simulator' | 'listening' | 'daily';

export function PracticePage({
  progress,
  onListeningComplete,
  onScenarioComplete,
  onDailyChallengeComplete,
}: PracticePageProps) {
  const [tab, setTab] = useState<PracticeTab>('simulator');
  const [listeningRunKey, setListeningRunKey] = useState(0);
  const [listeningDone, setListeningDone] = useState<{ score: number; total: number } | null>(null);
  const [dailyDone, setDailyDone] = useState<{ score: number; total: number } | null>(null);

  const listeningExercises: Exercise[] = useMemo(() => {
    const pool = ALL_VOCAB.filter((v) => !v.korean.includes('___'));
    const picks = [
      pool.find((v) => v.id === 'd4-v2'),
      pool.find((v) => v.id === 'd7-v5'),
      pool.find((v) => v.id === 'd8-v1'),
      pool.find((v) => v.id === 'd10-v1'),
      pool.find((v) => v.id === 'd11-v3'),
      pool.find((v) => v.id === 'd14-v1'),
    ].filter((v): v is VocabItem => Boolean(v));

    return picks.map((item, idx) => {
      const distractors = pool
        .filter((p) => p.id !== item.id && p.english !== item.english)
        .slice(idx * 3, idx * 3 + 3)
        .map((p) => p.english);
      const options = [item.english, ...distractors].sort((a, b) => a.localeCompare(b));
      return {
        id: `listen-${item.id}-${listeningRunKey}`,
        type: 'listen-identify',
        prompt: 'Listen to the spoken Korean phrase. What does it mean?',
        audioText: item.korean,
        options,
        correctAnswer: item.english,
        explanation: `${item.korean} (${item.romanization}) means "${item.english}". ${item.usage}`,
        vocabId: item.id,
      };
    });
  }, [listeningRunKey]);

  const dailyChallengeExercises: Exercise[] = useMemo(() => {
    const today = getTodayKey();
    const seed = today.split('-').reduce((acc, n) => acc + Number(n), 0);
    const pool = ALL_VOCAB.filter((v) => !v.korean.includes('___'));
    const selected: VocabItem[] = [];
    for (let i = 0; i < 5; i++) {
      selected.push(pool[(seed * 7 + i * 11) % pool.length]);
    }
    return selected.map((item, idx) => {
      const distractors = pool
        .filter((p) => p.id !== item.id)
        .slice((idx * 5 + 2) % (pool.length - 4), ((idx * 5 + 2) % (pool.length - 4)) + 3)
        .map((p) => p.english);
      const options = [item.english, ...distractors].sort((a, b) => a.localeCompare(b));
      const isListen = idx % 2 === 1;
      return {
        id: `daily-${today}-${idx}`,
        type: isListen ? 'listen-identify' : 'multiple-choice',
        prompt: isListen
          ? 'Daily Challenge (Audio): What does this phrase mean?'
          : 'Daily Challenge: What does this Korean expression mean?',
        koreanText: isListen ? undefined : item.korean,
        audioText: item.korean,
        options,
        correctAnswer: item.english,
        explanation: `${item.korean} (${item.romanization}) — "${item.english}".`,
        vocabId: item.id,
      };
    });
  }, []);

  const dailyAlreadyCompleted = progress.completedDailyChallengeDate === getTodayKey();

  return (
    <div className="space-y-5">
      <div className="border-b border-[#E6E3DC]">
        <div className="pb-3.5">
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#141413]">
            Practice Studio
          </h1>
          <p className="mt-1 text-sm text-[#64625D]">
            Rehearse real Korea travel conversations, listening comprehension, and daily reviews.
          </p>
        </div>

        <div className="flex gap-5 overflow-x-auto">
          {[
            { id: 'simulator', label: 'Roleplay' },
            { id: 'listening', label: 'Listening' },
            { id: 'daily', label: 'Daily Challenge' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as PracticeTab)}
              className={`shrink-0 pb-3 text-sm font-medium border-b-2 transition cursor-pointer ${
                tab === item.id
                  ? 'border-[#141413] text-[#141413]'
                  : 'border-transparent text-[#64625D] hover:text-[#141413]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'simulator' && (
        <ConversationSimulator
          completedScenarios={progress.completedScenarios}
          soundEffects={progress.settings.soundEffects}
          onScenarioComplete={onScenarioComplete}
        />
      )}

      {tab === 'listening' && (
        <div>
          {listeningDone ? (
            <div className="mx-auto max-w-md surface-card p-7 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#1D7A68] text-white">
                <Check size={20} strokeWidth={2.5} />
              </div>
              <h3 className="mt-3 text-lg font-semibold text-[#141413]">
                Listening Set Complete
              </h3>
              <p className="mt-1 text-sm text-[#64625D]">
                You identified {listeningDone.score} of {listeningDone.total} spoken phrases.
              </p>
              <button
                type="button"
                onClick={() => {
                  setListeningDone(null);
                  setListeningRunKey((k) => k + 1);
                }}
                className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#D94832] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#BC3A26] cursor-pointer"
              >
                <RotateCcw size={14} /> Practice Again
              </button>
            </div>
          ) : (
            <QuizEngine
              key={listeningRunKey}
              exercises={listeningExercises}
              soundEffects={progress.settings.soundEffects}
              onListeningComplete={onListeningComplete}
              onComplete={(res) =>
                setListeningDone({ score: res.correctCount, total: res.totalCount })
              }
            />
          )}
        </div>
      )}

      {tab === 'daily' && (
        <div>
          {dailyDone || dailyAlreadyCompleted ? (
            <div className="mx-auto max-w-md surface-card p-7 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#1D7A68] text-white">
                <Check size={20} strokeWidth={2.5} />
              </div>
              <h3 className="mt-3 text-lg font-semibold text-[#141413]">
                Daily Challenge Complete
              </h3>
              <p className="mt-1 text-sm text-[#64625D]">
                {dailyDone
                  ? `Scored ${dailyDone.score}/${dailyDone.total} and earned +50 bonus XP.`
                  : 'You completed today’s challenge. Come back tomorrow for a fresh set.'}
              </p>
            </div>
          ) : (
            <QuizEngine
              exercises={dailyChallengeExercises}
              soundEffects={progress.settings.soundEffects}
              onListeningComplete={onListeningComplete}
              onComplete={(res) => {
                setDailyDone({ score: res.correctCount, total: res.totalCount });
                onDailyChallengeComplete(50);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
