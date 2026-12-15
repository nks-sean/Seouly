import { useMemo, useState } from 'react';
import { Check, X, RotateCcw, ArrowRight } from 'lucide-react';
import type { Exercise } from '../types/seouly';
import { AudioButton } from './AudioButton';
import { koreanAudio } from '../services/audio';

interface QuizEngineProps {
  exercises: Exercise[];
  soundEffects: boolean;
  onListeningComplete?: () => void;
  onComplete: (result: { correctCount: number; totalCount: number; scorePercent: number }) => void;
}

export function QuizEngine({
  exercises,
  soundEffects,
  onListeningComplete,
  onComplete,
}: QuizEngineProps) {
  const [index, setIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  const [pickedSyllables, setPickedSyllables] = useState<number[]>([]);
  const [selectedKorean, setSelectedKorean] = useState<string | null>(null);
  const [matchedKeys, setMatchedKeys] = useState<string[]>([]);
  const [wrongPairFlash, setWrongPairFlash] = useState<string | null>(null);

  const current = exercises[index];

  const shuffledEnglishPairs = useMemo(() => {
    if (!current?.pairs) return [];
    return [...current.pairs].sort((a, b) =>
      (a.english + current.id).localeCompare(b.english + current.id)
    );
  }, [current]);

  if (!current) return null;

  const progressPct = Math.round(((index + (answered ? 1 : 0)) / exercises.length) * 100);

  const finalizeQuestion = (correct: boolean) => {
    setAnswered(true);
    setIsCorrect(correct);
    if (correct) {
      setCorrectCount((c) => c + 1);
      koreanAudio.playFeedbackTone('correct', soundEffects);
    } else {
      koreanAudio.playFeedbackTone('incorrect', soundEffects);
    }
    if (current.type === 'listen-identify' && onListeningComplete) {
      onListeningComplete();
    }
  };

  const handleOptionSelect = (option: string) => {
    if (answered) return;
    setSelectedOption(option);
    finalizeQuestion(option === current.correctAnswer);
  };

  const handleSyllableTap = (sylIdx: number) => {
    if (answered) return;
    if (pickedSyllables.includes(sylIdx)) {
      setPickedSyllables((prev) => prev.filter((i) => i !== sylIdx));
    } else {
      setPickedSyllables((prev) => [...prev, sylIdx]);
    }
  };

  const handleCheckSyllables = () => {
    if (!current.syllables || answered) return;
    const built = pickedSyllables.map((i) => current.syllables![i]).join('');
    finalizeQuestion(built === current.correctAnswer);
  };

  const handleMatchEnglish = (eng: string) => {
    if (!selectedKorean || !current.pairs || answered) return;
    const match = current.pairs.find((p) => p.korean === selectedKorean);
    if (match && match.english === eng) {
      const nextMatched = [...matchedKeys, selectedKorean];
      setMatchedKeys(nextMatched);
      setSelectedKorean(null);
      setWrongPairFlash(null);
      koreanAudio.playFeedbackTone('correct', soundEffects);
      if (nextMatched.length === current.pairs.length) {
        finalizeQuestion(true);
      }
    } else {
      setWrongPairFlash(eng);
      koreanAudio.playFeedbackTone('incorrect', soundEffects);
      setTimeout(() => setWrongPairFlash(null), 500);
    }
  };

  const handleNext = () => {
    if (index + 1 >= exercises.length) {
      const totalCount = exercises.length;
      const scorePercent = Math.round((correctCount / totalCount) * 100);
      koreanAudio.playFeedbackTone('complete', soundEffects);
      onComplete({ correctCount, totalCount, scorePercent });
      return;
    }
    setIndex((i) => i + 1);
    setSelectedOption(null);
    setAnswered(false);
    setIsCorrect(false);
    setPickedSyllables([]);
    setSelectedKorean(null);
    setMatchedKeys([]);
    setWrongPairFlash(null);
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E6E3DC]">
          <div
            className="h-full rounded-full bg-[#1D7A68] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <span className="text-xs font-mono text-[#64625D] tabular-nums">
          {index + 1} / {exercises.length}
        </span>
      </div>

      <div className="surface-card p-6 sm:p-7">
        <span className="text-[11px] font-mono uppercase tracking-wider text-[#94918A]">
          {current.type.replace('-', ' ')}
        </span>

        <h3 className="mt-2 text-lg font-semibold text-[#141413] leading-snug">
          {current.prompt}
        </h3>

        {current.koreanText && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-[#E6E3DC] bg-[#F9F8F6] px-4 py-3.5">
            <span className="font-kr text-2xl sm:text-3xl font-bold text-[#141413]">
              {current.koreanText}
            </span>
            {current.audioText && <AudioButton text={current.audioText} showSlowOption />}
          </div>
        )}

        {!current.koreanText && current.audioText && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#E6E3DC] bg-[#F9F8F6] p-4">
            <AudioButton text={current.audioText} size="lg" showSlowOption label="Play Korean" />
            <span className="text-xs text-[#64625D]">Use 0.65× to hear each syllable clearly.</span>
          </div>
        )}

        {current.options && (
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {current.options.map((opt) => {
              const isSelected = selectedOption === opt;
              const isRightOpt = opt === current.correctAnswer;
              let btnStyle =
                'border-[#E6E3DC] bg-white hover:border-[#141413]/50 text-[#141413]';
              if (answered) {
                if (isRightOpt) {
                  btnStyle = 'border-[#1D7A68] bg-[#1D7A68]/8 text-[#141413]';
                } else if (isSelected && !isRightOpt) {
                  btnStyle = 'border-[#D94832] bg-[#D94832]/8 text-[#141413]';
                } else {
                  btnStyle = 'border-[#E6E3DC] bg-[#F9F8F6] text-[#94918A]';
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={answered}
                  onClick={() => handleOptionSelect(opt)}
                  className={`font-kr rounded-xl border px-4 py-3 text-left text-sm font-medium transition cursor-pointer disabled:cursor-default ${btnStyle}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        )}

        {current.type === 'syllable-order' && current.syllables && (
          <div className="mt-5 space-y-4">
            <div className="min-h-14 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-[#C8C4BA] bg-[#F9F8F6] p-3">
              {pickedSyllables.length === 0 ? (
                <span className="text-xs text-[#94918A]">
                  Tap the Korean syllables below in order...
                </span>
              ) : (
                pickedSyllables.map((sylIdx) => (
                  <button
                    key={`picked-${sylIdx}`}
                    type="button"
                    disabled={answered}
                    onClick={() => handleSyllableTap(sylIdx)}
                    className="font-kr rounded-lg bg-[#141413] px-3.5 py-1.5 text-lg font-bold text-white cursor-pointer"
                  >
                    {current.syllables![sylIdx]}
                  </button>
                ))
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {current.syllables.map((syl, i) => {
                const used = pickedSyllables.includes(i);
                return (
                  <button
                    key={`${syl}-${i}`}
                    type="button"
                    disabled={answered || used}
                    onClick={() => handleSyllableTap(i)}
                    className={`font-kr rounded-lg border border-b-2 px-4 py-2 text-lg font-bold transition cursor-pointer ${
                      used
                        ? 'border-transparent bg-[#F2F0EB] text-transparent'
                        : 'border-[#E6E3DC] bg-white text-[#141413] hover:border-[#141413]'
                    }`}
                  >
                    {syl}
                  </button>
                );
              })}
            </div>

            {!answered && (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPickedSyllables([])}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E3DC] px-3 py-2 text-xs font-medium text-[#64625D] hover:text-[#141413] cursor-pointer"
                >
                  <RotateCcw size={13} /> Reset
                </button>
                <button
                  type="button"
                  disabled={pickedSyllables.length !== current.syllables.length}
                  onClick={handleCheckSyllables}
                  className="rounded-lg bg-[#D94832] px-4 py-2 text-xs font-medium text-white hover:bg-[#BC3A26] disabled:opacity-40 cursor-pointer"
                >
                  Check Answer
                </button>
              </div>
            )}
          </div>
        )}

        {current.type === 'match-pairs' && current.pairs && (
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#94918A]">
                Korean
              </p>
              {current.pairs.map((p) => {
                const isMatched = matchedKeys.includes(p.korean);
                const isSelected = selectedKorean === p.korean;
                return (
                  <button
                    key={p.korean}
                    type="button"
                    disabled={isMatched}
                    onClick={() => {
                      setSelectedKorean(p.korean);
                      koreanAudio.speak(p.korean);
                    }}
                    className={`font-kr w-full rounded-lg border px-3.5 py-2.5 text-left text-sm font-bold transition cursor-pointer ${
                      isMatched
                        ? 'border-[#1D7A68]/30 bg-[#F9F8F6] text-[#1D7A68] opacity-65'
                        : isSelected
                          ? 'border-[#141413] bg-[#141413] text-white'
                          : 'border-[#E6E3DC] bg-white text-[#141413] hover:border-[#141413]/40'
                    }`}
                  >
                    {p.korean}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#94918A]">
                English
              </p>
              {shuffledEnglishPairs.map((p) => {
                const isMatched = matchedKeys.includes(p.korean);
                const isWrong = wrongPairFlash === p.english;
                return (
                  <button
                    key={p.english}
                    type="button"
                    disabled={isMatched || !selectedKorean}
                    onClick={() => handleMatchEnglish(p.english)}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-left text-xs font-medium transition cursor-pointer ${
                      isMatched
                        ? 'border-[#1D7A68]/30 bg-[#F9F8F6] text-[#1D7A68] opacity-65'
                        : isWrong
                          ? 'border-[#D94832] bg-[#D94832]/10 text-[#D94832]'
                          : 'border-[#E6E3DC] bg-white text-[#141413] hover:border-[#141413]/40 disabled:opacity-60'
                    }`}
                  >
                    {p.english}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {answered && (
          <div
            className={`mt-6 border-t pt-4 ${
              isCorrect ? 'border-[#1D7A68]/30' : 'border-[#D94832]/30'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white ${
                  isCorrect ? 'bg-[#1D7A68]' : 'bg-[#D94832]'
                }`}
              >
                {isCorrect ? <Check size={12} strokeWidth={3} /> : <X size={12} strokeWidth={3} />}
              </span>
              <div className="flex-1">
                <p className="text-sm font-semibold text-[#141413]">
                  {isCorrect ? 'Correct' : `Answer: ${current.correctAnswer}`}
                </p>
                <p className="mt-0.5 text-xs text-[#64625D] leading-relaxed">
                  {current.explanation}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#141413] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2B2B29] transition cursor-pointer"
            >
              <span>{index + 1 >= exercises.length ? 'Finish & Collect XP' : 'Continue'}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
