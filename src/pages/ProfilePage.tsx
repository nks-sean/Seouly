import { useState } from 'react';
import { Award, Check, Lock, Printer, RotateCcw, Settings } from 'lucide-react';
import type { UserProgress, UserSettings } from '../types/seouly';
import { ACHIEVEMENTS } from '../services/progress';
import { ALL_VOCAB } from '../data/curriculum';

interface ProfilePageProps {
  progress: UserProgress;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onEditOnboarding: () => void;
  onResetProgress: () => void;
}

export function ProfilePage({
  progress,
  onUpdateSettings,
  onEditOnboarding,
  onResetProgress,
}: ProfilePageProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const learnedCount = ALL_VOCAB.filter((v) =>
    progress.completedDays.includes(v.dayNumber)
  ).length;

  const completedAll = progress.completedDays.length >= 21;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#E6E3DC] pb-3.5">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#141413]">
            Progress &amp; Settings
          </h1>
          <p className="mt-1 text-sm text-[#64625D]">
            {progress.onboarding.learnerName}&apos;s 21-day Korean study record.
          </p>
        </div>

        <button
          type="button"
          onClick={onEditOnboarding}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E3DC] bg-white px-3.5 py-2 text-xs font-medium text-[#141413] hover:border-[#141413]/30 cursor-pointer"
        >
          <Settings size={13} /> Edit Trip &amp; Goal
        </button>
      </div>

      {/* Single Clean Metric Bar (not 4 boxed cards) */}
      <div className="surface-card grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#E6E3DC] tabular-nums">
        <div className="p-4 sm:p-5">
          <div className="text-xs text-[#64625D]">Total XP</div>
          <div className="mt-1 text-2xl font-semibold text-[#141413]">{progress.xp}</div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-[#64625D]">Current Streak</div>
          <div className="mt-1 text-2xl font-semibold text-[#141413]">
            {progress.streakDays} {progress.streakDays === 1 ? 'day' : 'days'}
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-[#64625D]">Lessons Completed</div>
          <div className="mt-1 text-2xl font-semibold text-[#141413]">
            {progress.completedDays.length} <span className="text-sm text-[#94918A]">/ 21</span>
          </div>
        </div>
        <div className="p-4 sm:p-5">
          <div className="text-xs text-[#64625D]">Vocabulary Learned</div>
          <div className="mt-1 text-2xl font-semibold text-[#141413]">
            {learnedCount}{' '}
            <span className="text-sm text-[#94918A]">/ {ALL_VOCAB.length}</span>
          </div>
        </div>
      </div>

      {/* Crafted Certificate of Completion */}
      <div
        className={`rounded-xl border p-6 sm:p-7 ${
          completedAll
            ? 'border-[#141413] bg-white'
            : 'border-dashed border-[#D8D4CC] bg-[#F9F8F6]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg font-kr text-xl font-bold ${
                completedAll
                  ? 'bg-[#D94832] text-white'
                  : 'border border-[#E6E3DC] bg-white text-[#94918A]'
              }`}
            >
              한
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#64625D]">
                Seouly Certificate of Completion
              </span>
              <h2 className="mt-0.5 text-lg font-semibold text-[#141413]">
                {completedAll
                  ? `Awarded to ${progress.onboarding.learnerName} — Korea Traveller Ready`
                  : `${21 - progress.completedDays.length} lessons remaining to unlock`}
              </h2>
              <p className="mt-1 text-xs text-[#64625D] leading-relaxed max-w-xl">
                {completedAll
                  ? 'Completed all 21 days of Seouly: Hangul fundamentals, survival Korean, dining, shopping, transit, hotels, and emergency essentials.'
                  : 'Finish all 21 daily lessons to unlock your printable completion certificate.'}
              </p>
            </div>
          </div>

          {completedAll && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#2B2B29] shrink-0 cursor-pointer"
            >
              <Printer size={14} /> Print / Save PDF
            </button>
          )}
        </div>
      </div>

      {/* Achievements */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64625D]">
          Milestones ({progress.unlockedAchievements.length}/{ACHIEVEMENTS.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = progress.unlockedAchievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-xl border p-4 flex items-start gap-3 ${
                  unlocked
                    ? 'border-[#E6E3DC] bg-white'
                    : 'border-[#E6E3DC] bg-[#F2F0EB]/50 opacity-65'
                }`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    unlocked
                      ? 'bg-[#1D7A68] text-white'
                      : 'border border-[#E6E3DC] bg-white text-[#94918A]'
                  }`}
                >
                  {unlocked ? <Check size={15} strokeWidth={2.5} /> : <Lock size={13} />}
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#141413]">{ach.title}</div>
                  <p className="mt-0.5 text-xs text-[#64625D]">{ach.description}</p>
                  <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-mono text-[#64625D]">
                    <Award size={11} /> +{ach.xpBonus} XP
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Preferences */}
      <section className="surface-card p-5 sm:p-6 space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64625D]">
          Preferences
        </h2>

        <div className="divide-y divide-[#E6E3DC]">
          <label className="flex items-center justify-between py-3 cursor-pointer">
            <div>
              <div className="text-sm font-medium text-[#141413]">
                Show romanisation in lessons by default
              </div>
              <div className="text-xs text-[#64625D]">
                Turn off once you can read Hangul comfortably.
              </div>
            </div>
            <input
              type="checkbox"
              checked={progress.settings.showRomanization}
              onChange={(e) => onUpdateSettings({ showRomanization: e.target.checked })}
              className="h-4 w-4 accent-[#D94832] cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between py-3 cursor-pointer">
            <div>
              <div className="text-sm font-medium text-[#141413]">Quiz feedback sounds</div>
              <div className="text-xs text-[#64625D]">
                Subtle tones for right answers and completed lessons.
              </div>
            </div>
            <input
              type="checkbox"
              checked={progress.settings.soundEffects}
              onChange={(e) => onUpdateSettings({ soundEffects: e.target.checked })}
              className="h-4 w-4 accent-[#D94832] cursor-pointer"
            />
          </label>
        </div>

        <div className="pt-3 border-t border-[#E6E3DC]">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D94832] hover:underline cursor-pointer"
            >
              <RotateCcw size={13} /> Reset all local progress
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-medium text-[#141413]">
                Erase all XP, streak, and completed lessons?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="rounded-md bg-[#D94832] px-3 py-1 text-xs font-medium text-white cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-md border border-[#E6E3DC] bg-white px-3 py-1 text-xs font-medium text-[#141413] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
