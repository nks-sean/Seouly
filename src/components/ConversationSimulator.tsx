import { useState } from 'react';
import { ArrowLeft, Check, Eye, EyeOff, MapPin, RotateCcw } from 'lucide-react';
import { CONVERSATION_SCENARIOS } from '../data/scenarios';
import type { ConversationScenario, ScenarioChoice } from '../types/seouly';
import { AudioButton } from './AudioButton';
import { koreanAudio } from '../services/audio';

interface ConversationSimulatorProps {
  completedScenarios: string[];
  soundEffects: boolean;
  onScenarioComplete: (scenarioId: string, xpReward: number) => void;
}

interface HistoryEntry {
  role: 'local' | 'narrator' | 'user';
  speakerRole: string;
  korean?: string;
  romanization?: string;
  english: string;
  feedback?: string;
  quality?: ScenarioChoice['quality'];
}

export function ConversationSimulator({
  completedScenarios,
  soundEffects,
  onScenarioComplete,
}: ConversationSimulatorProps) {
  const [activeScenario, setActiveScenario] = useState<ConversationScenario | null>(null);
  const [currentStepId, setCurrentStepId] = useState<string>('');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showTranslations, setShowTranslations] = useState(true);
  const [finished, setFinished] = useState(false);

  const startScenario = (scenario: ConversationScenario) => {
    const startStep = scenario.steps[scenario.startStepId];
    setActiveScenario(scenario);
    setCurrentStepId(scenario.startStepId);
    setFinished(false);
    setHistory([
      {
        role: startStep.speaker,
        speakerRole: startStep.speakerRole,
        korean: startStep.korean,
        romanization: startStep.romanization,
        english: startStep.english,
      },
    ]);
    if (startStep.korean) {
      koreanAudio.speak(startStep.korean);
    }
  };

  const handleChoice = (choice: ScenarioChoice) => {
    if (!activeScenario) return;
    const nextEntries: HistoryEntry[] = [
      ...history,
      {
        role: 'user',
        speakerRole: 'You',
        korean: choice.korean,
        romanization: choice.romanization,
        english: choice.english,
        feedback: choice.feedback,
        quality: choice.quality,
      },
    ];

    koreanAudio.playFeedbackTone(
      choice.quality === 'awkward' ? 'incorrect' : 'correct',
      soundEffects
    );

    if (choice.nextStepId && activeScenario.steps[choice.nextStepId]) {
      const nextStep = activeScenario.steps[choice.nextStepId];
      nextEntries.push({
        role: nextStep.speaker,
        speakerRole: nextStep.speakerRole,
        korean: nextStep.korean,
        romanization: nextStep.romanization,
        english: nextStep.english,
      });
      setHistory(nextEntries);
      setCurrentStepId(choice.nextStepId);
      if (nextStep.korean) {
        setTimeout(() => koreanAudio.speak(nextStep.korean!), 250);
      }
      if (nextStep.isEnd) {
        setFinished(true);
        koreanAudio.playFeedbackTone('complete', soundEffects);
        onScenarioComplete(activeScenario.id, activeScenario.xpReward);
      }
    }
  };

  if (!activeScenario) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {CONVERSATION_SCENARIOS.map((sc) => {
          const done = completedScenarios.includes(sc.id);
          return (
            <div
              key={sc.id}
              className="surface-card p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[#64625D]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={12} /> {sc.location}
                  </span>
                  {done && (
                    <span className="inline-flex items-center gap-1 font-medium text-[#1D7A68]">
                      <Check size={13} strokeWidth={2.5} /> Done
                    </span>
                  )}
                </div>
                <h3 className="mt-2.5 text-base font-semibold text-[#141413]">{sc.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#64625D]">{sc.subtitle}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E6E3DC] flex items-center justify-between">
                <span className="text-xs text-[#64625D] tabular-nums">
                  {sc.difficulty} · {sc.estimatedMinutes}m · +{sc.xpReward} XP
                </span>
                <button
                  type="button"
                  onClick={() => startScenario(sc)}
                  className="rounded-lg bg-[#141413] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#2B2B29] transition cursor-pointer"
                >
                  {done ? 'Replay' : 'Start'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  const currentStep = activeScenario.steps[currentStepId];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setActiveScenario(null)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64625D] hover:text-[#141413] cursor-pointer"
        >
          <ArrowLeft size={15} /> All Scenarios
        </button>

        <button
          type="button"
          onClick={() => setShowTranslations((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E3DC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141413] cursor-pointer"
        >
          {showTranslations ? <EyeOff size={13} /> : <Eye size={13} />}
          <span>{showTranslations ? 'Hide Hints' : 'Show Hints'}</span>
        </button>
      </div>

      <div className="surface-card p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#E6E3DC] pb-3.5">
          <h3 className="text-base font-semibold text-[#141413]">{activeScenario.title}</h3>
          <p className="text-xs text-[#64625D]">{activeScenario.location}</p>
        </div>

        <div className="space-y-4">
          {history.map((entry, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${entry.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <span className="mb-1 text-[11px] font-medium text-[#94918A]">
                {entry.speakerRole}
              </span>

              <div
                className={`max-w-[90%] rounded-xl p-3.5 ${
                  entry.role === 'user'
                    ? 'bg-[#141413] text-white'
                    : 'border border-[#E6E3DC] bg-[#F9F8F6] text-[#141413]'
                }`}
              >
                {entry.korean && (
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-kr text-base font-bold leading-snug">{entry.korean}</p>
                    <AudioButton text={entry.korean} size="sm" />
                  </div>
                )}
                {showTranslations && entry.romanization && (
                  <p
                    className={`mt-1 text-xs font-mono ${
                      entry.role === 'user' ? 'text-white/70' : 'text-[#D94832]'
                    }`}
                  >
                    {entry.romanization}
                  </p>
                )}
                {(showTranslations || !entry.korean) && (
                  <p
                    className={`mt-1 text-xs ${
                      entry.role === 'user' ? 'text-white/85' : 'text-[#64625D]'
                    }`}
                  >
                    {entry.english}
                  </p>
                )}
              </div>

              {entry.feedback && (
                <p
                  className={`mt-1.5 max-w-[90%] border-l-2 pl-2.5 text-xs leading-relaxed ${
                    entry.quality === 'best'
                      ? 'border-[#1D7A68] text-[#1D7A68]'
                      : entry.quality === 'acceptable'
                        ? 'border-[#64625D] text-[#64625D]'
                        : 'border-[#D94832] text-[#D94832]'
                  }`}
                >
                  {entry.feedback}
                </p>
              )}
            </div>
          ))}
        </div>

        {!finished && currentStep?.choices && (
          <div className="pt-4 border-t border-[#E6E3DC] space-y-2">
            {currentStep.contextTip && (
              <p className="text-xs font-medium text-[#1D7A68]">
                Your turn: {currentStep.contextTip}
              </p>
            )}
            {currentStep.choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                onClick={() => handleChoice(choice)}
                className="w-full rounded-xl border border-[#E6E3DC] bg-white p-3.5 text-left hover:border-[#141413] transition cursor-pointer"
              >
                <p className="font-kr text-sm font-bold text-[#141413]">{choice.korean}</p>
                {showTranslations && (
                  <p className="mt-0.5 text-xs text-[#64625D]">
                    <span className="font-mono text-[#D94832]">{choice.romanization}</span> ·{' '}
                    {choice.english}
                  </p>
                )}
              </button>
            ))}
          </div>
        )}

        {finished && (
          <div className="border-t border-[#E6E3DC] pt-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#1D7A68]">
                Scenario Complete · +{activeScenario.xpReward} XP
              </p>
              <p className="text-xs text-[#64625D]">
                Replay anytime to try different branches.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => startScenario(activeScenario)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E3DC] bg-white px-3.5 py-2 text-xs font-medium text-[#141413] cursor-pointer"
              >
                <RotateCcw size={13} /> Replay
              </button>
              <button
                type="button"
                onClick={() => setActiveScenario(null)}
                className="rounded-lg bg-[#141413] px-3.5 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
