import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Eye,
  EyeOff,
  Trophy,
} from 'lucide-react';
import type { DayLesson } from '../types/seouly';
import { AudioButton } from './AudioButton';
import { LessonHangulSection } from './LessonHangulSection';
import { QuizEngine } from './QuizEngine';

interface LessonPlayerProps {
  lesson: DayLesson;
  favorites: string[];
  showRomanizationDefault: boolean;
  soundEffects: boolean;
  onToggleFavorite: (id: string) => void;
  onListeningComplete: () => void;
  onLessonComplete: (day: number, scorePercent: number, xpEarned: number) => void;
  onBack: () => void;
  onGoToNextDay?: (nextDay: number) => void;
}

export function LessonPlayer({
  lesson,
  favorites,
  showRomanizationDefault,
  soundEffects,
  onToggleFavorite,
  onListeningComplete,
  onLessonComplete,
  onBack,
  onGoToNextDay,
}: LessonPlayerProps) {
  const [phase, setPhase] = useState<'learn' | 'quiz' | 'complete'>('learn');
  const [showRomanization, setShowRomanization] = useState(
    lesson.romanizationHint === 'minimal' ? false : showRomanizationDefault
  );
  const [quizResult, setQuizResult] = useState<{
    correctCount: number;
    totalCount: number;
    scorePercent: number;
    xpEarned: number;
  } | null>(null);

  const handleQuizComplete = (res: {
    correctCount: number;
    totalCount: number;
    scorePercent: number;
  }) => {
    const xpEarned = Math.round(lesson.xpReward * (0.6 + 0.4 * (res.scorePercent / 100)));
    setQuizResult({ ...res, xpEarned });
    setPhase('complete');
    onLessonComplete(lesson.day, res.scorePercent, xpEarned);
  };

  return (
    <div className="space-y-5">
      {/* Top Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E3DC] pb-3.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64625D] hover:text-[#141413] transition cursor-pointer"
        >
          <ArrowLeft size={15} />
          <span>21-Day Plan</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-[#64625D]">
            DAY {String(lesson.day).padStart(2, '0')} · {lesson.stageName}
          </span>
          {phase === 'learn' && (
            <button
              type="button"
              onClick={() => setShowRomanization((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E3DC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141413] hover:border-[#141413]/30 cursor-pointer"
            >
              {showRomanization ? <EyeOff size={13} /> : <Eye size={13} />}
              <span>{showRomanization ? 'Hide Romanisation' : 'Show Romanisation'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Phase 1: Learn */}
      {phase === 'learn' && (
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#141413]">
              {lesson.title}
            </h1>
            <p className="mt-1.5 text-sm text-[#64625D] leading-relaxed max-w-2xl">
              {lesson.subtitle}
            </p>

            {/* Editorial Two-Column Notes (no rainbow pastel boxes) */}
            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-b border-[#E6E3DC] py-4">
              <div className="border-l-2 border-[#D94832] pl-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64625D]">
                  Cultural Context
                </p>
                <p className="mt-1 text-xs sm:text-[13px] text-[#141413] leading-relaxed">
                  {lesson.culturalNote}
                </p>
              </div>
              <div className="border-l-2 border-[#1D7A68] pl-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64625D]">
                  Pronunciation Focus
                </p>
                <p className="mt-1 text-xs sm:text-[13px] text-[#141413] leading-relaxed">
                  {lesson.pronunciationFocus}
                </p>
              </div>
            </div>
          </div>

          {(lesson.hangulGroups || lesson.combinationGuide) && (
            <LessonHangulSection
              hangulGroups={lesson.hangulGroups}
              combinationGuide={lesson.combinationGuide}
            />
          )}

          {/* Vocabulary Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64625D]">
                {lesson.hangulGroups
                  ? `Starter Words (${lesson.vocab.length})`
                  : `Key Expressions (${lesson.vocab.length})`}
              </h2>
              {lesson.romanizationHint === 'minimal' && !showRomanization && (
                <span className="text-xs text-[#1D7A68]">Hangul-first mode</span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {lesson.vocab.map((item) => {
                const isFav = favorites.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className="surface-card p-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-medium uppercase tracking-wider text-[#94918A]">
                            {item.formality}
                          </span>
                          <p className="font-kr mt-1 text-2xl sm:text-[26px] font-bold text-[#141413] leading-snug">
                            {item.korean}
                          </p>
                          {showRomanization && (
                            <p className="mt-0.5 text-xs font-medium text-[#D94832]">
                              {item.romanization}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleFavorite(item.id)}
                          aria-label={isFav ? 'Remove from favourites' : 'Save to favourites'}
                          className={`rounded-lg p-1.5 transition cursor-pointer ${
                            isFav
                              ? 'text-[#D94832]'
                              : 'text-[#94918A] hover:text-[#141413]'
                          }`}
                        >
                          <Bookmark size={16} fill={isFav ? 'currentColor' : 'none'} />
                        </button>
                      </div>

                      <p className="mt-2.5 text-sm font-semibold text-[#141413]">{item.english}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#64625D]">{item.usage}</p>

                      {item.exampleKorean && (
                        <div className="mt-3 border-l-2 border-[#E6E3DC] pl-3">
                          <p className="font-kr text-xs font-semibold text-[#141413]">
                            {item.exampleKorean}
                          </p>
                          {showRomanization && item.exampleRomanization && (
                            <p className="text-[11px] text-[#64625D]">{item.exampleRomanization}</p>
                          )}
                          <p className="text-[11px] text-[#1D7A68] mt-0.5">
                            {item.exampleEnglish}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#E6E3DC] flex flex-wrap items-center justify-between gap-2">
                      <AudioButton text={item.korean} size="sm" showSlowOption label="Listen" />
                      {item.pronunciationTip && (
                        <span className="font-kr text-xs text-[#64625D] bg-[#F9F8F6] border border-[#E6E3DC] rounded-md px-2 py-0.5">
                          {item.pronunciationTip}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setPhase('quiz')}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#D94832] px-6 py-3 text-sm font-medium text-white hover:bg-[#BC3A26] active:translate-y-px transition cursor-pointer"
            >
              <span>Practice &amp; Quiz ({lesson.exercises.length} questions)</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Phase 2: Quiz */}
      {phase === 'quiz' && (
        <QuizEngine
          exercises={lesson.exercises}
          soundEffects={soundEffects}
          onListeningComplete={onListeningComplete}
          onComplete={handleQuizComplete}
        />
      )}

      {/* Phase 3: Complete */}
      {phase === 'complete' && quizResult && (
        <div className="mx-auto max-w-md surface-card p-7 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#1D7A68] text-white">
            {lesson.day === 21 ? <Trophy size={22} /> : <Check size={22} strokeWidth={2.5} />}
          </div>

          <h2 className="mt-4 text-xl font-semibold text-[#141413]">
            {lesson.day === 21 ? '축하합니다 — All 21 Days Complete' : `Day ${lesson.day} Complete`}
          </h2>
          <p className="mt-1.5 text-sm text-[#64625D]">
            {lesson.day === 21
              ? 'Your completion certificate is ready in the Progress tab.'
              : 'Your progress and vocabulary mastery have been saved.'}
          </p>

          <div className="mt-6 grid grid-cols-3 divide-x divide-[#E6E3DC] border-y border-[#E6E3DC] py-3.5 tabular-nums">
            <div>
              <div className="text-[11px] text-[#64625D]">Score</div>
              <div className="mt-0.5 text-base font-semibold text-[#141413]">
                {quizResult.correctCount}/{quizResult.totalCount}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#64625D]">XP Earned</div>
              <div className="mt-0.5 text-base font-semibold text-[#D94832]">
                +{quizResult.xpEarned}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#64625D]">Accuracy</div>
              <div className="mt-0.5 text-base font-semibold text-[#1D7A68]">
                {quizResult.scorePercent}%
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={onBack}
              className="flex-1 rounded-lg border border-[#E6E3DC] bg-white px-4 py-2.5 text-sm font-medium text-[#141413] hover:bg-[#F9F8F6] cursor-pointer"
            >
              Curriculum
            </button>
            {lesson.day < 21 && onGoToNextDay && (
              <button
                type="button"
                onClick={() => onGoToNextDay(lesson.day + 1)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#D94832] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#BC3A26] cursor-pointer"
              >
                <span>Start Day {lesson.day + 1}</span>
                <ArrowRight size={15} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
