import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Flame,
  Headphones,
  Layers,
  Play,
  RotateCcw,
  Timer,
  TrainFront,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import { BLOCK_SNAP_TARGETS, SUBWAY_SIGNS, type SubwaySignItem } from '../data/arcade';
import {
  CHOSEONG_LIST,
  JONGSEONG_BASIC,
  JUNGSEONG_LIST,
  composeHangulSyllable,
} from '../data/hangul';
import type { ArcadeHighScores } from '../types/seouly';
import { koreanAudio } from '../services/audio';
import { PochaRushGame } from './PochaRushGame';

interface HangulArcadeProps {
  highScores: ArcadeHighScores;
  soundEffects: boolean;
  hidePochaBanner?: boolean;
  onArcadeComplete: (
    game: 'pochaRush' | 'subwayRush' | 'blockSnap' | 'menuBlitz',
    score: number,
    xpEarned: number
  ) => void;
}

const SNAP_CHO_CHARS = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅎ'];
const SNAP_JUNG_CHARS = ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ'];
const SNAP_JONG_CHARS = ['(none)', 'ㄱ', 'ㄴ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅇ'];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function HangulArcade({
  highScores,
  soundEffects,
  hidePochaBanner = false,
  onArcadeComplete,
}: HangulArcadeProps) {
  const [activeGame, setActiveGame] = useState<'menu' | 'pocha' | 'subway' | 'snap' | 'blitz'>('menu');

  // --- Seoul Subway Rush State ---
  const [tier, setTier] = useState<'local' | 'express'>('local');
  const [rushPhase, setRushPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [currentSign, setCurrentSign] = useState<SubwaySignItem>(SUBWAY_SIGNS[0]);
  const [options, setOptions] = useState<string[]>([]);
  const [flashState, setFlashState] = useState<'idle' | 'hit' | 'miss'>('idle');
  const [lastMissInfo, setLastMissInfo] = useState<SubwaySignItem | null>(null);

  // --- Block Snap State ---
  const [snapPhase, setSnapPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [snapDeck, setSnapDeck] = useState(() => BLOCK_SNAP_TARGETS.slice(0, 10));
  const [snapIndex, setSnapIndex] = useState(0);
  const [snapScore, setSnapScore] = useState(0);
  const [snapStreak, setSnapStreak] = useState(0);
  const [snapHits, setSnapHits] = useState(0);
  const [pickedCho, setPickedCho] = useState<string>('ㄱ');
  const [pickedJung, setPickedJung] = useState<string>('ㅏ');
  const [pickedJong, setPickedJong] = useState<string>('(none)');
  const [snapFeedback, setSnapFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');

  // --- Menu & Sign Blitz (Audio -> Hangul) State ---
  const [blitzPhase, setBlitzPhase] = useState<'ready' | 'playing' | 'done'>('ready');
  const [blitzDeck, setBlitzDeck] = useState<SubwaySignItem[]>(() => SUBWAY_SIGNS.slice(0, 10));
  const [blitzIndex, setBlitzIndex] = useState(0);
  const [blitzOptions, setBlitzOptions] = useState<SubwaySignItem[]>([]);
  const [blitzScore, setBlitzScore] = useState(0);
  const [blitzStreak, setBlitzStreak] = useState(0);
  const [blitzHits, setBlitzHits] = useState(0);
  const [blitzPickedId, setBlitzPickedId] = useState<string | null>(null);

  const signPool = useMemo(
    () =>
      tier === 'local'
        ? SUBWAY_SIGNS.filter((s) => s.tier === 'local')
        : SUBWAY_SIGNS,
    [tier]
  );

  const nextSubwayQuestion = useCallback(
    (excludeId?: string) => {
      const candidates = signPool.filter((s) => s.id !== excludeId);
      const next = candidates[Math.floor(Math.random() * candidates.length)] ?? signPool[0];
      const distractors = shuffle(
        SUBWAY_SIGNS.filter((s) => s.id !== next.id && s.english !== next.english)
      )
        .slice(0, 3)
        .map((s) => s.english);
      setCurrentSign(next);
      setOptions(shuffle([next.english, ...distractors]));
    },
    [signPool]
  );

  const startSubwayRush = () => {
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setHits(0);
    setMisses(0);
    setTimeLeft(60);
    setFlashState('idle');
    setLastMissInfo(null);
    nextSubwayQuestion();
    setRushPhase('playing');
  };

  // Subway Rush Countdown
  useEffect(() => {
    if (activeGame !== 'subway' || rushPhase !== 'playing') return;
    if (timeLeft <= 0) {
      setRushPhase('done');
      koreanAudio.playFeedbackTone('complete', soundEffects);
      const xpEarned = Math.min(80, Math.max(15, Math.round(score / 15)));
      onArcadeComplete('subwayRush', score, xpEarned);
      return;
    }
    const id = window.setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeGame, rushPhase, timeLeft, score, soundEffects, onArcadeComplete]);

  const handleSubwayAnswer = useCallback(
    (choice: string) => {
      if (rushPhase !== 'playing') return;
      if (choice === currentSign.english) {
        const nextCombo = combo + 1;
        const multiplier = nextCombo >= 10 ? 4 : nextCombo >= 6 ? 3 : nextCombo >= 3 ? 2 : 1;
        setScore((s) => s + 50 * multiplier);
        setCombo(nextCombo);
        setBestCombo((b) => Math.max(b, nextCombo));
        setHits((h) => h + 1);
        setFlashState('hit');
        setLastMissInfo(null);
        koreanAudio.playFeedbackTone('correct', soundEffects);
        koreanAudio.speak(currentSign.korean);
        setTimeout(() => {
          setFlashState('idle');
          nextSubwayQuestion(currentSign.id);
        }, 220);
      } else {
        setCombo(0);
        setMisses((m) => m + 1);
        setFlashState('miss');
        setLastMissInfo(currentSign);
        koreanAudio.playFeedbackTone('incorrect', soundEffects);
        setTimeout(() => {
          setFlashState('idle');
        }, 320);
      }
    },
    [rushPhase, currentSign, combo, soundEffects, nextSubwayQuestion]
  );

  // Keyboard shortcuts 1-4 during Subway Rush
  useEffect(() => {
    if (activeGame !== 'subway' || rushPhase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < options.length) {
        handleSubwayAnswer(options[idx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeGame, rushPhase, options, handleSubwayAnswer]);

  // --- Block Snap Logic ---
  const startBlockSnap = () => {
    const deck = shuffle(BLOCK_SNAP_TARGETS).slice(0, 10);
    setSnapDeck(deck);
    setSnapIndex(0);
    setSnapScore(0);
    setSnapStreak(0);
    setSnapHits(0);
    setPickedCho('ㄱ');
    setPickedJung('ㅏ');
    setPickedJong('(none)');
    setSnapFeedback('idle');
    setSnapPhase('playing');
    if (deck[0]) {
      koreanAudio.speak(deck[0].syllable);
    }
  };

  const currentTarget = snapDeck[snapIndex];
  const builtSyllable = useMemo(() => {
    const choIdx = CHOSEONG_LIST.findIndex((c) => c.char === pickedCho);
    const jungIdx = JUNGSEONG_LIST.findIndex((v) => v.char === pickedJung);
    const jongObj = JONGSEONG_BASIC.find((j) => j.char === pickedJong);
    return composeHangulSyllable(
      Math.max(0, choIdx),
      Math.max(0, jungIdx),
      jongObj?.index ?? 0
    );
  }, [pickedCho, pickedJung, pickedJong]);

  const handleSnapSubmit = () => {
    if (!currentTarget || snapPhase !== 'playing' || snapFeedback !== 'idle') return;
    const isMatch = builtSyllable === currentTarget.syllable;
    if (isMatch) {
      const nextStreak = snapStreak + 1;
      const pts = 60 + nextStreak * 15;
      const nextScore = snapScore + pts;
      setSnapScore(nextScore);
      setSnapStreak(nextStreak);
      setSnapHits((h) => h + 1);
      setSnapFeedback('correct');
      koreanAudio.playFeedbackTone('correct', soundEffects);
      koreanAudio.speak(currentTarget.syllable);

      setTimeout(() => {
        setSnapFeedback('idle');
        if (snapIndex + 1 >= snapDeck.length) {
          setSnapPhase('done');
          koreanAudio.playFeedbackTone('complete', soundEffects);
          onArcadeComplete('blockSnap', nextScore, Math.min(70, Math.max(20, Math.round(nextScore / 12))));
        } else {
          const nextIdx = snapIndex + 1;
          setSnapIndex(nextIdx);
          setPickedJong('(none)');
          koreanAudio.speak(snapDeck[nextIdx].syllable);
        }
      }, 520);
    } else {
      setSnapStreak(0);
      setSnapFeedback('wrong');
      koreanAudio.playFeedbackTone('incorrect', soundEffects);
      setTimeout(() => setSnapFeedback('idle'), 520);
    }
  };

  // --- Menu & Sign Blitz Logic ---
  const buildBlitzOptions = (target: SubwaySignItem) => {
    const distractors = shuffle(SUBWAY_SIGNS.filter((s) => s.id !== target.id)).slice(0, 3);
    return shuffle([target, ...distractors]);
  };

  const startMenuBlitz = () => {
    const deck = shuffle(SUBWAY_SIGNS).slice(0, 10);
    setBlitzDeck(deck);
    setBlitzIndex(0);
    setBlitzScore(0);
    setBlitzStreak(0);
    setBlitzHits(0);
    setBlitzPickedId(null);
    setBlitzOptions(buildBlitzOptions(deck[0]));
    setBlitzPhase('playing');
    koreanAudio.speak(deck[0].korean);
  };

  const currentBlitz = blitzDeck[blitzIndex];

  const handleBlitzPick = (picked: SubwaySignItem) => {
    if (!currentBlitz || blitzPhase !== 'playing' || blitzPickedId !== null) return;
    setBlitzPickedId(picked.id);
    const isCorrect = picked.id === currentBlitz.id;
    let nextScore = blitzScore;

    if (isCorrect) {
      const nextStreak = blitzStreak + 1;
      nextScore = blitzScore + 60 + nextStreak * 15;
      setBlitzScore(nextScore);
      setBlitzStreak(nextStreak);
      setBlitzHits((h) => h + 1);
      koreanAudio.playFeedbackTone('correct', soundEffects);
    } else {
      setBlitzStreak(0);
      koreanAudio.playFeedbackTone('incorrect', soundEffects);
    }

    setTimeout(() => {
      setBlitzPickedId(null);
      if (blitzIndex + 1 >= blitzDeck.length) {
        setBlitzPhase('done');
        koreanAudio.playFeedbackTone('complete', soundEffects);
        onArcadeComplete(
          'menuBlitz',
          nextScore,
          Math.min(70, Math.max(20, Math.round(nextScore / 12)))
        );
      } else {
        const nextIdx = blitzIndex + 1;
        setBlitzIndex(nextIdx);
        setBlitzOptions(buildBlitzOptions(blitzDeck[nextIdx]));
        koreanAudio.speak(blitzDeck[nextIdx].korean);
      }
    }, 650);
  };

  // --- Flagship Game: POCHA RUSH! ---
  if (activeGame === 'pocha') {
    return (
      <PochaRushGame
        bestScore={highScores.pochaRush}
        soundEffectsDefault={soundEffects}
        onBack={() => setActiveGame('menu')}
        onComplete={(pochaScore, xpEarned) =>
          onArcadeComplete('pochaRush', pochaScore, xpEarned)
        }
      />
    );
  }

  // --- Arcade Menu ---
  if (activeGame === 'menu') {
    return (
      <div className="space-y-4">
        {/* Flagship Hero Card: POCHA RUSH! */}
        {!hidePochaBanner && (
          <div className="rounded-xl border border-[#141413] bg-[#141413] p-5 sm:p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="max-w-xl">
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="font-semibold text-[#FF8575]">
                  ★ FLAGSHIP ARCADE · 60FPS ACTION
                </span>
                <span className="text-white/60 tabular-nums">
                  Best: {highScores.pochaRush}
                </span>
              </div>
              <h2 className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight">
                POCHA RUSH! <span className="font-kr text-[#FF8575] ml-1">포차 러시</span>
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-white/75 leading-relaxed">
                Run a midnight Seoul street-food stall! Steer your cast-iron wok across 3 sizzling
                lanes to catch, fuse (<span className="font-kr">ㄱ+ㅏ→가</span>), and launch steaming
                Korean orders before customers lose patience.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveGame('pocha')}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D94832] px-6 py-3 text-sm font-semibold text-white hover:bg-[#BC3A26] active:translate-y-px transition shrink-0 cursor-pointer"
            >
              <Play size={15} fill="currentColor" /> Play Pocha Rush
            </button>
          </div>
        )}

        {/* 3 Quick Drills */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="surface-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#D94832]">
                <TrainFront size={14} /> 60s SIGN SPRINT
              </span>
              <span className="font-mono text-[#64625D] tabular-nums">
                Best: {highScores.subwayRush}
              </span>
            </div>
            <h3 className="mt-2.5 text-lg font-semibold text-[#141413]">Seoul Subway Rush</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#64625D]">
              Decode real Seoul signs (<span className="font-kr">커피, 화장실, 출구, 편의점, 약국</span>)
              as fast as you can in 60 seconds. Chain streaks for up to 4× points.
            </p>
          </div>

          <div className="mt-5 pt-3.5 border-t border-[#E6E3DC] flex items-center justify-between">
            <span className="text-xs text-[#64625D]">Sight-reading speed</span>
            <button
              type="button"
              onClick={() => {
                setActiveGame('subway');
                setRushPhase('ready');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D94832] px-4 py-2 text-xs font-medium text-white hover:bg-[#BC3A26] cursor-pointer"
            >
              <Play size={13} fill="currentColor" /> Play
            </button>
          </div>
        </div>

        <div className="surface-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#1D7A68]">
                <Layers size={14} /> 10-ROUND BUILDER
              </span>
              <span className="font-mono text-[#64625D] tabular-nums">
                Best: {highScores.blockSnap}
              </span>
            </div>
            <h3 className="mt-2.5 text-lg font-semibold text-[#141413]">Block Snap</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#64625D]">
              Hear a syllable like <strong>han</strong> or <strong>mul</strong> and snap the right
              consonant, vowel, and bottom consonant together into a real Hangul block.
            </p>
          </div>

          <div className="mt-5 pt-3.5 border-t border-[#E6E3DC] flex items-center justify-between">
            <span className="text-xs text-[#64625D]">Block assembly</span>
            <button
              type="button"
              onClick={() => {
                setActiveGame('snap');
                setSnapPhase('ready');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-4 py-2 text-xs font-medium text-white hover:bg-[#2B2B29] cursor-pointer"
            >
              <Play size={13} fill="currentColor" /> Play
            </button>
          </div>
        </div>

        <div className="surface-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#141413]">
                <Headphones size={14} /> AUDIO → HANGUL
              </span>
              <span className="font-mono text-[#64625D] tabular-nums">
                Best: {highScores.menuBlitz}
              </span>
            </div>
            <h3 className="mt-2.5 text-lg font-semibold text-[#141413]">Menu &amp; Sign Blitz</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#64625D]">
              Hear a spoken Korean travel word with zero English shown and tap the matching Hangul
              sign out of 4. Connects listening directly to reading.
            </p>
          </div>

          <div className="mt-5 pt-3.5 border-t border-[#E6E3DC] flex items-center justify-between">
            <span className="text-xs text-[#64625D]">Sound-to-sign speed</span>
            <button
              type="button"
              onClick={() => {
                setActiveGame('blitz');
                setBlitzPhase('ready');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-4 py-2 text-xs font-medium text-white hover:bg-[#2B2B29] cursor-pointer"
            >
              <Play size={13} fill="currentColor" /> Play
            </button>
          </div>
        </div>
        </div>
      </div>
    );
  }

  // --- Game 1: Seoul Subway Rush ---
  if (activeGame === 'subway') {
    const multiplier = combo >= 10 ? 4 : combo >= 6 ? 3 : combo >= 3 ? 2 : 1;

    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setRushPhase('ready');
              setActiveGame('menu');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64625D] hover:text-[#141413] cursor-pointer"
          >
            <ArrowLeft size={15} /> Hangul Arcade
          </button>
          <span className="text-xs font-mono text-[#64625D] tabular-nums">
            Best Score: {Math.max(highScores.subwayRush, score)}
          </span>
        </div>

        {rushPhase === 'ready' && (
          <div className="surface-card p-6 space-y-5">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#D94832]">
                Seoul Subway Rush
              </span>
              <h2 className="mt-1 text-xl font-semibold text-[#141413]">
                Choose your train line
              </h2>
              <p className="mt-1 text-xs text-[#64625D]">
                60 seconds on the clock. Tap the English meaning (or press keys 1–4) as fast as you
                can.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTier('local')}
                className={`rounded-xl border p-4 text-left transition cursor-pointer ${
                  tier === 'local'
                    ? 'border-[#141413] bg-[#F9F8F6]'
                    : 'border-[#E6E3DC] bg-white hover:border-[#C8C4BA]'
                }`}
              >
                <div className="text-sm font-semibold text-[#141413]">Local Train (12 signs)</div>
                <p className="mt-1 text-xs text-[#64625D]">
                  Beginner signs &amp; loanwords: 커피, 버스, 택시, 호텔, 물, 밥, 라면.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setTier('express')}
                className={`rounded-xl border p-4 text-left transition cursor-pointer ${
                  tier === 'express'
                    ? 'border-[#141413] bg-[#F9F8F6]'
                    : 'border-[#E6E3DC] bg-white hover:border-[#C8C4BA]'
                }`}
              >
                <div className="text-sm font-semibold text-[#141413]">Express Train (24 signs)</div>
                <p className="mt-1 text-xs text-[#64625D]">
                  Full Seoul signs including 화장실, 출구, 편의점, 약국, 환승, 여권, 공항.
                </p>
              </button>
            </div>

            <button
              type="button"
              onClick={startSubwayRush}
              className="w-full rounded-lg bg-[#D94832] py-3 text-sm font-medium text-white hover:bg-[#BC3A26] cursor-pointer"
            >
              Start 60-Second Sprint
            </button>
          </div>
        )}

        {rushPhase === 'playing' && (
          <div className="surface-card overflow-hidden">
            {/* Subway HUD */}
            <div className="bg-[#141413] px-5 py-3 text-white flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Timer size={14} className={timeLeft <= 10 ? 'text-[#FF7A66]' : 'text-white/70'} />
                <strong className={timeLeft <= 10 ? 'text-[#FF7A66]' : ''}>{timeLeft}s</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Flame size={14} className="text-[#FF7A66]" />
                {combo} streak ({multiplier}×)
              </span>
              <span>Score {score}</span>
            </div>

            {/* Station Display Sign */}
            <div
              className={`p-7 text-center border-b border-[#E6E3DC] transition-colors ${
                flashState === 'hit'
                  ? 'bg-[#1D7A68]/10'
                  : flashState === 'miss'
                    ? 'bg-[#D94832]/10'
                    : 'bg-[#F9F8F6]'
              }`}
            >
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#94918A]">
                NEXT SIGN · READ FAST
              </span>
              <div className="font-kr mt-3 text-5xl sm:text-6xl font-bold text-[#141413]">
                {currentSign.korean}
              </div>
              {lastMissInfo && lastMissInfo.id === currentSign.id && (
                <p className="mt-2.5 text-xs font-mono text-[#D94832]">
                  Hint: {lastMissInfo.breakdown} ({lastMissInfo.romanization})
                </p>
              )}
            </div>

            {/* 4 Options */}
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {options.map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleSubwayAnswer(opt)}
                  className="flex items-center justify-between rounded-xl border border-b-2 border-[#E6E3DC] bg-white px-4 py-3.5 text-left text-sm font-semibold text-[#141413] hover:border-[#141413] active:translate-y-px transition cursor-pointer"
                >
                  <span>{opt}</span>
                  <span className="hidden sm:inline text-[11px] font-mono text-[#94918A]">
                    {idx + 1}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {rushPhase === 'done' && (
          <div className="surface-card p-7 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#D94832] text-white">
              <Trophy size={22} />
            </div>
            <h2 className="mt-3 text-xl font-semibold text-[#141413]">End of the Line!</h2>
            <p className="mt-1 text-xs text-[#64625D]">
              {score > highScores.subwayRush
                ? 'New personal best!'
                : 'Play again to sharpen instant Hangul recognition.'}
            </p>

            <div className="mt-5 grid grid-cols-3 divide-x divide-[#E6E3DC] border-y border-[#E6E3DC] py-3.5 tabular-nums">
              <div>
                <div className="text-[11px] text-[#64625D]">Score</div>
                <div className="mt-0.5 text-lg font-semibold text-[#141413]">{score}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#64625D]">Signs Read</div>
                <div className="mt-0.5 text-lg font-semibold text-[#1D7A68]">
                  {hits} <span className="text-xs text-[#94918A]">({misses} miss)</span>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64625D]">Best Streak</div>
                <div className="mt-0.5 text-lg font-semibold text-[#D94832]">{bestCombo}</div>
              </div>
            </div>

            <div className="mt-5 flex gap-2.5 justify-center">
              <button
                type="button"
                onClick={startSubwayRush}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D94832] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#BC3A26] cursor-pointer"
              >
                <RotateCcw size={14} /> Run Again
              </button>
              <button
                type="button"
                onClick={() => setActiveGame('menu')}
                className="rounded-lg border border-[#E6E3DC] bg-white px-5 py-2.5 text-sm font-medium text-[#141413] cursor-pointer"
              >
                Arcade Menu
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- Game 3: Menu & Sign Blitz ---
  if (activeGame === 'blitz') {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setBlitzPhase('ready');
              setActiveGame('menu');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64625D] hover:text-[#141413] cursor-pointer"
          >
            <ArrowLeft size={15} /> Hangul Arcade
          </button>
          <span className="text-xs font-mono text-[#64625D] tabular-nums">
            Best Score: {Math.max(highScores.menuBlitz, blitzScore)}
          </span>
        </div>

        {blitzPhase === 'ready' && (
          <div className="surface-card p-6 space-y-4">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#141413]">
                Menu &amp; Sign Blitz · 10 Rounds
              </span>
              <h2 className="mt-1 text-xl font-semibold text-[#141413]">
                Hear Korean, spot the Hangul sign
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#64625D]">
                Listen to each spoken travel word with zero English or romanisation shown, and tap
                the matching Hangul sign out of 4.
              </p>
            </div>

            <button
              type="button"
              onClick={startMenuBlitz}
              className="w-full rounded-lg bg-[#D94832] py-3 text-sm font-medium text-white hover:bg-[#BC3A26] cursor-pointer"
            >
              Start Audio Blitz
            </button>
          </div>
        )}

        {blitzPhase === 'playing' && currentBlitz && (
          <div className="surface-card overflow-hidden">
            <div className="bg-[#141413] px-5 py-3 text-white flex items-center justify-between text-xs font-mono tabular-nums">
              <span>
                Round {blitzIndex + 1} / {blitzDeck.length}
              </span>
              <span>Streak {blitzStreak}</span>
              <span>Score {blitzScore}</span>
            </div>

            <div className="p-6 text-center border-b border-[#E6E3DC] bg-[#F9F8F6] space-y-3">
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#94918A]">
                LISTEN &amp; TAP THE MATCHING HANGUL
              </span>
              <div className="flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => koreanAudio.speak(currentBlitz.korean)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#141413] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#2B2B29] cursor-pointer"
                >
                  <Volume2 size={16} /> Play Audio
                </button>
                <button
                  type="button"
                  onClick={() => koreanAudio.speak(currentBlitz.korean, { slow: true })}
                  className="rounded-lg border border-[#E6E3DC] bg-white px-3.5 py-2.5 text-xs font-medium text-[#141413] cursor-pointer"
                >
                  0.65× Slow
                </button>
              </div>
              {blitzPickedId && (
                <p className="text-xs font-medium text-[#1D7A68]">
                  {currentBlitz.korean} ({currentBlitz.romanization}) — {currentBlitz.english}
                </p>
              )}
            </div>

            <div className="p-5 grid grid-cols-2 gap-3">
              {blitzOptions.map((opt) => {
                const isPicked = blitzPickedId === opt.id;
                const isCorrectOpt = opt.id === currentBlitz.id;
                let style =
                  'border-[#E6E3DC] bg-white text-[#141413] hover:border-[#141413]';
                if (blitzPickedId) {
                  if (isCorrectOpt) {
                    style = 'border-[#1D7A68] bg-[#1D7A68]/10 text-[#1D7A68]';
                  } else if (isPicked) {
                    style = 'border-[#D94832] bg-[#D94832]/10 text-[#D94832]';
                  } else {
                    style = 'border-[#E6E3DC] bg-[#F9F8F6] text-[#94918A]';
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={blitzPickedId !== null}
                    onClick={() => handleBlitzPick(opt)}
                    className={`font-kr rounded-xl border border-b-2 py-5 px-3 text-center text-2xl sm:text-3xl font-bold transition active:translate-y-px cursor-pointer disabled:cursor-default ${style}`}
                  >
                    {opt.korean}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {blitzPhase === 'done' && (
          <div className="surface-card p-7 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#1D7A68] text-white">
              <Trophy size={22} />
            </div>
            <h2 className="mt-3 text-xl font-semibold text-[#141413]">Menu &amp; Sign Blitz Done!</h2>
            <p className="mt-1 text-xs text-[#64625D]">
              You matched {blitzHits}/{blitzDeck.length} spoken signs and scored {blitzScore} pts.
            </p>
            <div className="mt-5 flex gap-2.5 justify-center">
              <button
                type="button"
                onClick={startMenuBlitz}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D94832] px-5 py-2.5 text-sm font-medium text-white cursor-pointer"
              >
                <RotateCcw size={14} /> Play Again
              </button>
              <button
                type="button"
                onClick={() => setActiveGame('menu')}
                className="rounded-lg border border-[#E6E3DC] bg-white px-5 py-2.5 text-sm font-medium text-[#141413] cursor-pointer"
              >
                Arcade Menu
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- Game 2: Block Snap ---
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            setSnapPhase('ready');
            setActiveGame('menu');
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64625D] hover:text-[#141413] cursor-pointer"
        >
          <ArrowLeft size={15} /> Hangul Arcade
        </button>
        <span className="text-xs font-mono text-[#64625D] tabular-nums">
          Best Score: {Math.max(highScores.blockSnap, snapScore)}
        </span>
      </div>

      {snapPhase === 'ready' && (
        <div className="surface-card p-6 space-y-4">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#1D7A68]">
              Block Snap · 10 Rounds
            </span>
            <h2 className="mt-1 text-xl font-semibold text-[#141413]">
              Assemble Hangul blocks from sound
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#64625D]">
              You&apos;ll see a target sound (like <strong>han</strong> or <strong>mul</strong>)
              and hear it spoken. Pick the right consonant, vowel, and bottom consonant to snap the
              block together.
            </p>
          </div>

          <button
            type="button"
            onClick={startBlockSnap}
            className="w-full rounded-lg bg-[#141413] py-3 text-sm font-medium text-white hover:bg-[#2B2B29] cursor-pointer"
          >
            Start 10-Round Challenge
          </button>
        </div>
      )}

      {snapPhase === 'playing' && currentTarget && (
        <div className="surface-card overflow-hidden">
          <div className="bg-[#141413] px-5 py-3 text-white flex items-center justify-between text-xs font-mono tabular-nums">
            <span>
              Round {snapIndex + 1} / {snapDeck.length}
            </span>
            <span>Streak {snapStreak}</span>
            <span>Score {snapScore}</span>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Target vs Live Preview */}
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#E6E3DC] bg-[#F9F8F6] p-4 text-center">
                <span className="text-[11px] font-mono uppercase text-[#64625D]">Target Sound</span>
                <div className="mt-2 text-3xl font-mono font-bold text-[#D94832]">
                  {currentTarget.romanization}
                </div>
                <p className="mt-1 text-[11px] text-[#64625D]">{currentTarget.wordHint}</p>
                <button
                  type="button"
                  onClick={() => koreanAudio.speak(currentTarget.syllable)}
                  className="mt-2.5 inline-flex items-center gap-1 rounded-md border border-[#E6E3DC] bg-white px-2.5 py-1 text-xs font-medium text-[#141413] cursor-pointer"
                >
                  <Volume2 size={12} /> Replay Audio
                </button>
              </div>

              <div
                className={`rounded-xl border p-4 text-center flex flex-col items-center justify-center transition-colors ${
                  snapFeedback === 'correct'
                    ? 'border-[#1D7A68] bg-[#1D7A68]/10'
                    : snapFeedback === 'wrong'
                      ? 'border-[#D94832] bg-[#D94832]/10'
                      : 'border-[#E6E3DC] bg-white'
                }`}
              >
                <span className="text-[11px] font-mono uppercase text-[#64625D]">Your Block</span>
                <div className="font-kr mt-1 text-6xl font-bold text-[#141413]">
                  {builtSyllable}
                </div>
                <div className="mt-1 text-xs text-[#64625D]">
                  {snapFeedback === 'correct' ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#1D7A68]">
                      <Check size={13} /> Exact match!
                    </span>
                  ) : snapFeedback === 'wrong' ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#D94832]">
                      <X size={13} /> Try adjusting a piece
                    </span>
                  ) : (
                    <span>
                      {pickedCho} + {pickedJung}
                      {pickedJong !== '(none)' ? ` + ${pickedJong}` : ''}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Tile Selectors */}
            <div className="space-y-3.5">
              <div>
                <p className="text-xs font-medium text-[#64625D]">1. Initial Consonant</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {SNAP_CHO_CHARS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setPickedCho(c)}
                      className={`font-kr h-9 w-9 rounded-lg border text-sm font-bold cursor-pointer ${
                        pickedCho === c
                          ? 'border-[#141413] bg-[#141413] text-white'
                          : 'border-[#E6E3DC] bg-white text-[#141413]'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[#64625D]">2. Vowel</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {SNAP_JUNG_CHARS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setPickedJung(v)}
                      className={`font-kr h-9 w-9 rounded-lg border text-sm font-bold cursor-pointer ${
                        pickedJung === v
                          ? 'border-[#D94832] bg-[#D94832] text-white'
                          : 'border-[#E6E3DC] bg-white text-[#141413]'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[#64625D]">
                  3. Bottom Consonant {currentTarget.jongChar ? '(needed for this block)' : '(none needed)'}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {SNAP_JONG_CHARS.map((j) => (
                    <button
                      key={j}
                      type="button"
                      onClick={() => setPickedJong(j)}
                      className={`font-kr rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                        pickedJong === j
                          ? 'border-[#1D7A68] bg-[#1D7A68] text-white'
                          : 'border-[#E6E3DC] bg-white text-[#141413]'
                      }`}
                    >
                      {j}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSnapSubmit}
              className="w-full rounded-lg bg-[#D94832] py-3 text-sm font-medium text-white hover:bg-[#BC3A26] cursor-pointer"
            >
              Snap Block ({builtSyllable})
            </button>
          </div>
        </div>
      )}

      {snapPhase === 'done' && (
        <div className="surface-card p-7 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#1D7A68] text-white">
            <Trophy size={22} />
          </div>
          <h2 className="mt-3 text-xl font-semibold text-[#141413]">Block Snap Complete!</h2>
          <p className="mt-1 text-xs text-[#64625D]">
            You built {snapHits}/{snapDeck.length} Hangul syllable blocks and scored {snapScore} pts.
          </p>
          <div className="mt-5 flex gap-2.5 justify-center">
            <button
              type="button"
              onClick={startBlockSnap}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-5 py-2.5 text-sm font-medium text-white cursor-pointer"
            >
              <RotateCcw size={14} /> Play Again
            </button>
            <button
              type="button"
              onClick={() => setActiveGame('menu')}
              className="rounded-lg border border-[#E6E3DC] bg-white px-5 py-2.5 text-sm font-medium text-[#141413] cursor-pointer"
            >
              Arcade Menu
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
