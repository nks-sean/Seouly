import {
  ArrowRight,
  Calendar,
  Check,
  Compass,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react';
import type { NavTab, UserProgress } from '../types/seouly';
import { ALL_VOCAB, CURRICULUM, getLessonByDay, STAGES } from '../data/curriculum';
import {
  ACHIEVEMENTS,
  getDaysUntilTrip,
  getRecommendedNextDay,
} from '../services/progress';
import { getTodayKey } from '../services/storage';

interface DashboardPageProps {
  progress: UserProgress;
  onStartDay: (day: number) => void;
  onNavigate: (tab: NavTab) => void;
}

export function DashboardPage({
  progress,
  onStartDay,
  onNavigate,
}: DashboardPageProps) {
  const nextDay = getRecommendedNextDay(progress);
  const nextLesson = getLessonByDay(nextDay);
  const completedCount = progress.completedDays.length;
  const completionPct = Math.round((completedCount / 21) * 100);
  const daysUntilTrip = getDaysUntilTrip(progress.onboarding.travelDate);

  const todayXp = progress.dailyXp[getTodayKey()] ?? 0;
  const dailyXpTarget = progress.onboarding.dailyGoalMinutes * 4;
  const dailyGoalPct = Math.min(100, Math.round((todayXp / dailyXpTarget) * 100));

  const learnedCount = ALL_VOCAB.filter((v) =>
    progress.completedDays.includes(v.dayNumber)
  ).length;

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#E6E3DC] pb-4">
        <div>
          <p className="text-xs font-medium text-[#64625D]">
            안녕하세요, {progress.onboarding.learnerName}
          </p>
          <h1 className="mt-1 text-2xl sm:text-[28px] font-semibold tracking-tight text-[#141413]">
            {completedCount === 21
              ? 'Your 21-day Korea prep is complete.'
              : `Day ${String(nextDay).padStart(2, '0')} of 21`}
          </h1>
        </div>

        {daysUntilTrip !== null && (
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#64625D] tabular-nums">
            <Calendar size={14} className="text-[#D94832]" />
            <span>
              {daysUntilTrip > 0
                ? `${daysUntilTrip} days until departure`
                : daysUntilTrip === 0
                  ? 'Departure day'
                  : 'Travelling in South Korea'}
            </span>
          </div>
        )}
      </div>

      {/* Primary Two-Column Focus: Today's Lesson + Readiness Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {nextLesson && (
          <div className="lg:col-span-8 surface-card p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#D94832]">
                  Stage {nextLesson.stage} · {nextLesson.stageName}
                </span>
                <span className="text-xs font-mono text-[#94918A] tabular-nums">
                  DAY {String(nextLesson.day).padStart(2, '0')} / 21
                </span>
              </div>

              <h2 className="mt-3 text-xl sm:text-2xl font-semibold tracking-tight text-[#141413]">
                {nextLesson.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#64625D] max-w-xl">
                {nextLesson.subtitle}
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-[#E6E3DC] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4 text-xs text-[#64625D] tabular-nums">
                <span>{nextLesson.estimatedMinutes} min</span>
                <span className="text-[#D8D4CC]">|</span>
                <span>{nextLesson.vocab.length} expressions</span>
                <span className="text-[#D8D4CC]">|</span>
                <span>+{nextLesson.xpReward} XP</span>
              </div>

              <button
                type="button"
                onClick={() => onStartDay(nextLesson.day)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#D94832] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#BC3A26] active:translate-y-px transition cursor-pointer"
              >
                <span>
                  {progress.completedDays.includes(nextLesson.day)
                    ? `Review Day ${nextLesson.day}`
                    : `Start Day ${nextLesson.day}`}
                </span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}

        {/* Quiet Readiness Panel */}
        <div className="lg:col-span-4 surface-card p-5 flex flex-col justify-between divide-y divide-[#E6E3DC]">
          <div className="pb-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-[#64625D]">Programme progress</span>
              <span className="text-xs font-mono font-semibold text-[#141413] tabular-nums">
                {completionPct}%
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F2F0EB]">
              <div
                className="h-full rounded-full bg-[#1D7A68] transition-all"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-[#94918A] tabular-nums">
              {completedCount} of 21 lessons completed
            </p>
          </div>

          <div className="py-3.5 flex items-center justify-between text-xs tabular-nums">
            <span className="text-[#64625D]">Daily goal ({progress.onboarding.dailyGoalMinutes}m)</span>
            <span className="font-semibold text-[#141413]">
              {todayXp} / {dailyXpTarget} XP ({dailyGoalPct}%)
            </span>
          </div>

          <div className="py-3.5 flex items-center justify-between text-xs tabular-nums">
            <span className="text-[#64625D]">Vocabulary learned</span>
            <span className="font-semibold text-[#141413]">
              {learnedCount} / {ALL_VOCAB.length}
            </span>
          </div>

          <div className="pt-3.5 flex items-center justify-between text-xs tabular-nums">
            <span className="text-[#64625D]">Streak &amp; badges</span>
            <span className="font-semibold text-[#141413]">
              {progress.streakDays}d · {progress.unlockedAchievements.length}/{ACHIEVEMENTS.length}
            </span>
          </div>
        </div>
      </div>

      {/* Field Tools & Practice Strip */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64625D]">
          Quick Access
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <button
            type="button"
            onClick={() => onNavigate('survival')}
            className="interactive-card p-4 text-left flex items-start justify-between gap-3 cursor-pointer"
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#141413]">
                <ShieldAlert size={15} className="text-[#D94832]" />
                <span>Survival Mode</span>
              </div>
              <p className="mt-1 text-xs text-[#64625D] leading-relaxed">
                Instant large-text Korean &amp; audio for urgent situations. Works offline.
              </p>
            </div>
            <ArrowRight size={15} className="text-[#94918A] shrink-0 mt-0.5" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('phrasebook')}
            className="interactive-card p-4 text-left flex items-start justify-between gap-3 cursor-pointer"
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#141413]">
                <Compass size={15} className="text-[#141413]" />
                <span>Travel Phrasebook</span>
              </div>
              <p className="mt-1 text-xs text-[#64625D] leading-relaxed">
                60+ polite phrases across dining, taxis, hotels, and shopping.
              </p>
            </div>
            <ArrowRight size={15} className="text-[#94918A] shrink-0 mt-0.5" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('games')}
            className="interactive-card p-4 text-left flex items-start justify-between gap-3 cursor-pointer"
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[#141413]">
                <MessageSquare size={15} className="text-[#1D7A68]" />
                <span>Hangul Games</span>
              </div>
              <p className="mt-1 text-xs text-[#64625D] leading-relaxed">
                Subway Run (read Hangul signs) and Pocha Rush (catch &amp; fuse blocks).
              </p>
            </div>
            <ArrowRight size={15} className="text-[#94918A] shrink-0 mt-0.5" />
          </button>
        </div>
      </section>

      {/* 6-Stage Syllabus Overview */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64625D]">
            21-Day Curriculum Map
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('learn')}
            className="text-xs font-medium text-[#141413] hover:text-[#D94832] transition cursor-pointer"
          >
            View all days →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {STAGES.map((stage) => {
            const stageLessons = CURRICULUM.filter((l) => l.stage === stage.id);
            const doneCount = stageLessons.filter((l) =>
              progress.completedDays.includes(l.day)
            ).length;
            const isComplete = doneCount === stageLessons.length;

            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onNavigate('learn')}
                className="interactive-card px-4 py-3 text-left flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-mono font-semibold ${
                      isComplete
                        ? 'bg-[#1D7A68] text-white'
                        : 'border border-[#E6E3DC] bg-[#F9F8F6] text-[#64625D]'
                    }`}
                  >
                    {isComplete ? <Check size={13} strokeWidth={2.5} /> : stage.id}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#141413] truncate">
                      {stage.name}
                    </div>
                    <p className="text-xs text-[#64625D] truncate">{stage.daysLabel} · {stage.goal}</p>
                  </div>
                </div>
                <span className="text-xs font-mono text-[#64625D] tabular-nums shrink-0">
                  {doneCount}/{stageLessons.length}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
