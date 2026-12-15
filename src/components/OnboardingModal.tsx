import { useState } from 'react';
import { ArrowRight, Calendar, Clock } from 'lucide-react';
import type { NavTab, OnboardingProfile } from '../types/seouly';

interface OnboardingModalProps {
  initialProfile: OnboardingProfile;
  onComplete: (profile: OnboardingProfile) => void;
  onQuickJump: (tab: NavTab) => void;
}

export function OnboardingModal({
  initialProfile,
  onComplete,
  onQuickJump,
}: OnboardingModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [learnerName, setLearnerName] = useState(
    initialProfile.learnerName === 'Traveller' ? '' : initialProfile.learnerName
  );
  const [experienceLevel, setExperienceLevel] = useState<'zero' | 'hangul-known'>(
    initialProfile.experienceLevel
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<15 | 20 | 25>(
    initialProfile.dailyGoalMinutes
  );
  const [travelDate, setTravelDate] = useState(initialProfile.travelDate);

  const handleFinish = () => {
    onComplete({
      completed: true,
      experienceLevel,
      travelDate,
      dailyGoalMinutes,
      learnerName: learnerName.trim() || 'Traveller',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/55 p-4 backdrop-blur-[2px] overflow-y-auto">
      <div className="w-full max-w-md rounded-2xl border border-[#E6E3DC] bg-white p-6 sm:p-7 shadow-xl my-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#D94832] font-kr text-xs font-bold text-white">
              한
            </span>
            <span className="text-xs font-semibold text-[#141413]">Seouly</span>
          </div>
          <span className="text-xs font-mono text-[#94918A]">0{step} / 02</span>
        </div>

        {step === 1 ? (
          <div className="mt-5">
            <h1 className="text-2xl font-semibold tracking-tight text-[#141413]">
              Your Korean trip is coming. Let&apos;s get you ready.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#64625D]">
              15–25 minutes a day for 21 days to read Hangul, order food, take taxis, and navigate
              Korea. Stored locally on your device — no account required.
            </p>

            <div className="mt-6 space-y-2.5">
              <p className="text-xs font-medium text-[#64625D]">Starting point</p>

              <button
                type="button"
                onClick={() => setExperienceLevel('zero')}
                className={`w-full rounded-xl border p-3.5 text-left transition cursor-pointer ${
                  experienceLevel === 'zero'
                    ? 'border-[#141413] bg-[#F9F8F6]'
                    : 'border-[#E6E3DC] bg-white hover:border-[#C8C4BA]'
                }`}
              >
                <div className="text-sm font-semibold text-[#141413]">Start from absolute zero</div>
                <div className="mt-0.5 text-xs text-[#64625D]">
                  Begin at Day 1 with Hangul vowels, consonants, and syllable blocks.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setExperienceLevel('hangul-known')}
                className={`w-full rounded-xl border p-3.5 text-left transition cursor-pointer ${
                  experienceLevel === 'hangul-known'
                    ? 'border-[#141413] bg-[#F9F8F6]'
                    : 'border-[#E6E3DC] bg-white hover:border-[#C8C4BA]'
                }`}
              >
                <div className="text-sm font-semibold text-[#141413]">I can already read Hangul</div>
                <div className="mt-0.5 text-xs text-[#64625D]">
                  Unlock Day 4 (Greetings &amp; Survival) right away. Days 1–3 stay open anytime.
                </div>
              </button>
            </div>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#D94832] px-4 py-3 text-sm font-medium text-white hover:bg-[#BC3A26] transition cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight size={15} />
              </button>

              <div className="flex items-center justify-center gap-4 pt-1 text-xs text-[#64625D]">
                <button
                  type="button"
                  onClick={() => {
                    handleFinish();
                    onQuickJump('phrasebook');
                  }}
                  className="hover:text-[#141413] underline-offset-4 hover:underline cursor-pointer"
                >
                  Open Phrasebook
                </button>
                <span className="text-[#D8D4CC]">·</span>
                <button
                  type="button"
                  onClick={() => {
                    handleFinish();
                    onQuickJump('survival');
                  }}
                  className="text-[#D94832] font-medium underline-offset-4 hover:underline cursor-pointer"
                >
                  Already in Korea? Survival Mode
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-[#141413]">
                Set your daily pace
              </h2>
              <p className="mt-1 text-xs text-[#64625D]">
                You can update these preferences anytime in Progress.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#64625D]">
                First name (optional)
              </label>
              <input
                type="text"
                value={learnerName}
                onChange={(e) => setLearnerName(e.target.value)}
                placeholder="e.g. Alex"
                className="mt-1.5 w-full rounded-lg border border-[#E6E3DC] bg-white px-3.5 py-2.5 text-sm text-[#141413] outline-none focus:border-[#141413]"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-[#64625D]">
                <Calendar size={13} /> Travel date (optional)
              </label>
              <input
                type="date"
                value={travelDate}
                onChange={(e) => setTravelDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#E6E3DC] bg-white px-3.5 py-2.5 text-sm text-[#141413] outline-none focus:border-[#141413]"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-[#64625D]">
                <Clock size={13} /> Daily study goal
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {([15, 20, 25] as const).map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDailyGoalMinutes(mins)}
                    className={`rounded-lg border py-2.5 text-center transition cursor-pointer ${
                      dailyGoalMinutes === mins
                        ? 'border-[#141413] bg-[#F9F8F6] text-[#141413]'
                        : 'border-[#E6E3DC] bg-white text-[#64625D]'
                    }`}
                  >
                    <div className="text-sm font-semibold tabular-nums">{mins} min</div>
                    <div className="text-[11px] text-[#94918A]">
                      {mins === 15 ? 'Light' : mins === 20 ? 'Steady' : 'Focused'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-lg border border-[#E6E3DC] bg-white px-4 py-2.5 text-sm font-medium text-[#64625D] hover:text-[#141413] cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleFinish}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#D94832] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#BC3A26] transition cursor-pointer"
              >
                <span>Start Day 1</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
