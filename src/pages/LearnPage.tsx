import { useState } from 'react';
import { Check, Lock, ArrowRight } from 'lucide-react';
import type { UserProgress } from '../types/seouly';
import { CURRICULUM, getLessonByDay, STAGES } from '../data/curriculum';
import { HangulLab } from '../components/HangulLab';
import { LessonPlayer } from '../components/LessonPlayer';

interface LearnPageProps {
  progress: UserProgress;
  activeDay: number | null;
  onSelectDay: (day: number | null) => void;
  onToggleFavorite: (id: string) => void;
  onListeningComplete: () => void;
  onHangulPracticed: () => void;
  onLessonComplete: (day: number, scorePercent: number, xpEarned: number) => void;
}

export function LearnPage({
  progress,
  activeDay,
  onSelectDay,
  onToggleFavorite,
  onListeningComplete,
  onHangulPracticed,
  onLessonComplete,
}: LearnPageProps) {
  const [subTab, setSubTab] = useState<'curriculum' | 'hangul'>('curriculum');

  if (activeDay !== null) {
    const lesson = getLessonByDay(activeDay);
    if (lesson) {
      return (
        <LessonPlayer
          key={lesson.day}
          lesson={lesson}
          favorites={progress.favorites}
          showRomanizationDefault={progress.settings.showRomanization}
          soundEffects={progress.settings.soundEffects}
          onToggleFavorite={onToggleFavorite}
          onListeningComplete={onListeningComplete}
          onLessonComplete={onLessonComplete}
          onBack={() => onSelectDay(null)}
          onGoToNextDay={(nextDay) => onSelectDay(nextDay)}
        />
      );
    }
  }

  return (
    <div className="space-y-5">
      <div className="border-b border-[#E6E3DC]">
        <div className="pb-3">
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#141413]">
            21-Day Curriculum
          </h1>
          <p className="mt-1 text-sm text-[#64625D]">
            Structured daily lessons from Hangul fundamentals to real travel scenarios. Completed
            lessons remain open for review.
          </p>
        </div>

        <div className="flex gap-6">
          <button
            type="button"
            onClick={() => setSubTab('curriculum')}
            className={`pb-3 text-sm font-medium border-b-2 transition cursor-pointer ${
              subTab === 'curriculum'
                ? 'border-[#141413] text-[#141413]'
                : 'border-transparent text-[#64625D] hover:text-[#141413]'
            }`}
          >
            21-Day Path
          </button>
          <button
            type="button"
            onClick={() => setSubTab('hangul')}
            className={`pb-3 text-sm font-medium border-b-2 transition cursor-pointer ${
              subTab === 'hangul'
                ? 'border-[#141413] text-[#141413]'
                : 'border-transparent text-[#64625D] hover:text-[#141413]'
            }`}
          >
            Hangul Lab <span className="font-kr text-xs text-[#94918A] ml-1">한글</span>
          </button>
        </div>
      </div>

      {subTab === 'hangul' ? (
        <HangulLab onPracticed={onHangulPracticed} />
      ) : (
        <div className="space-y-6">
          {STAGES.map((stage) => {
            const lessons = CURRICULUM.filter((l) => l.stage === stage.id);
            const stageCompleted = lessons.filter((l) =>
              progress.completedDays.includes(l.day)
            ).length;

            return (
              <section key={stage.id} className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-[#D94832]">
                        STAGE 0{stage.id}
                      </span>
                      <span className="text-xs text-[#94918A]">· {stage.daysLabel}</span>
                    </div>
                    <h2 className="mt-0.5 text-base font-semibold text-[#141413]">{stage.name}</h2>
                    <p className="text-xs text-[#64625D]">{stage.goal}</p>
                  </div>
                  <span className="text-xs font-mono text-[#64625D] tabular-nums shrink-0">
                    {stageCompleted}/{lessons.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {lessons.map((lesson) => {
                    const isCompleted = progress.completedDays.includes(lesson.day);
                    const isUnlocked =
                      lesson.day <= progress.unlockedUpToDay || isCompleted;
                    const bestScore = progress.quizScores[`day-${lesson.day}`];

                    return (
                      <button
                        key={lesson.day}
                        type="button"
                        disabled={!isUnlocked}
                        onClick={() => onSelectDay(lesson.day)}
                        className={`rounded-xl border p-4 text-left transition ${
                          isCompleted
                            ? 'border-[#E6E3DC] bg-white hover:border-[#1D7A68] cursor-pointer'
                            : isUnlocked
                              ? 'interactive-card cursor-pointer'
                              : 'border-[#E6E3DC] bg-[#F2F0EB]/60 opacity-65 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs tabular-nums">
                            <span
                              className={`font-mono font-semibold ${
                                isCompleted
                                  ? 'text-[#1D7A68]'
                                  : isUnlocked
                                    ? 'text-[#D94832]'
                                    : 'text-[#94918A]'
                              }`}
                            >
                              DAY {String(lesson.day).padStart(2, '0')}
                            </span>
                            <span className="text-[#D8D4CC]">·</span>
                            <span className="text-[#64625D]">
                              {lesson.estimatedMinutes}m · +{lesson.xpReward} XP
                            </span>
                          </div>

                          {isCompleted ? (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1D7A68] text-white">
                              <Check size={12} strokeWidth={2.5} />
                            </span>
                          ) : isUnlocked ? (
                            <ArrowRight size={15} className="text-[#94918A]" />
                          ) : (
                            <Lock size={14} className="text-[#94918A]" />
                          )}
                        </div>

                        <h3 className="mt-2 text-sm font-semibold text-[#141413]">
                          {lesson.title}
                        </h3>
                        <p className="mt-1 text-xs text-[#64625D] line-clamp-2 leading-relaxed">
                          {lesson.subtitle}
                        </p>

                        {bestScore !== undefined && (
                          <div className="mt-2.5 text-[11px] font-medium text-[#1D7A68] tabular-nums">
                            Best score {bestScore}% · Review anytime
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
