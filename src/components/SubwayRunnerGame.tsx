import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Flame,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getRunnerRank, RUNNER_STAGE_META } from '../data/subwayRunnerData';
import {
  SubwayRunnerEngine,
  type RunnerHudSnapshot,
  type RunnerMode,
} from '../game/subwayRunnerEngine';
import { AudioButton } from './AudioButton';

interface SubwayRunnerGameProps {
  bestScore: number;
  soundEffectsDefault: boolean;
  onBack: () => void;
  onComplete: (score: number, xpEarned: number) => void;
}

export function SubwayRunnerGame({
  bestScore,
  soundEffectsDefault,
  onBack,
  onComplete,
}: SubwayRunnerGameProps) {
  const [mode, setMode] = useState<RunnerMode>('full-line');
  const [screen, setScreen] = useState<'title' | 'playing'>('title');
  const [soundOn, setSoundOn] = useState(soundEffectsDefault);
  const [hud, setHud] = useState<RunnerHudSnapshot | null>(null);
  const [runKey, setRunKey] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SubwayRunnerEngine | null>(null);
  const reportedRef = useRef(false);
  const swipeStartXRef = useRef<number | null>(null);

  useEffect(() => {
    if (screen !== 'playing' || !canvasRef.current) return;
    reportedRef.current = false;

    const engine = new SubwayRunnerEngine(canvasRef.current, mode, soundOn, (snapshot) => {
      setHud(snapshot);
      if (snapshot.phase === 'gameover' && !reportedRef.current) {
        reportedRef.current = true;
        const xpEarned = Math.min(120, Math.max(20, Math.round(snapshot.score / 20)));
        onComplete(snapshot.score, xpEarned);
      }
    });
    engineRef.current = engine;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        engine.setLane(0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        engine.setLane(1);
      } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        engine.togglePause();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      engine.destroy();
      engineRef.current = null;
    };
  }, [screen, mode, runKey]);

  useEffect(() => {
    engineRef.current?.setSoundEnabled(soundOn);
  }, [soundOn]);

  const startRun = () => {
    setHud(null);
    setRunKey((k) => k + 1);
    setScreen('playing');
  };

  const currentStage = hud?.stage ?? (mode === 'express-words' ? 4 : 1);
  const stageMeta = RUNNER_STAGE_META[currentStage];
  const stageLabel =
    hud && hud.stageGoal !== null
      ? `STAGE ${currentStage} · ${stageMeta.name} (${hud.stageProgress}/${hud.stageGoal})`
      : `STAGE ${currentStage} · ${stageMeta.name}`;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64625D] hover:text-[#141413] cursor-pointer"
        >
          <ArrowLeft size={15} /> All Games
        </button>
        <span className="text-xs font-mono text-[#64625D] tabular-nums">
          Best Run: {Math.max(bestScore, hud?.score ?? 0)}
        </span>
      </div>

      {screen === 'title' ? (
        <div className="surface-card overflow-hidden">
          <div className="bg-[#14151A] p-6 text-white">
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#6EE7D8]">
              2-LANE HANGUL RUNNER · 지하철 런
            </span>
            <h2 className="mt-1.5 text-2xl font-semibold tracking-tight">SUBWAY RUN!</h2>
            <p className="mt-1.5 text-xs sm:text-sm text-white/75 leading-relaxed">
              Sprint down the Seoul Metro! Read the Hangul sign overhead and steer your runner into
              the <strong>Left</strong> or <strong>Right</strong> path flag with the matching
              pronunciation. Hit the right flag for points &amp; Turbo streaks — hit the wrong one
              and lose a heart!
            </p>
          </div>

          <div className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMode('full-line')}
                className={`rounded-xl border p-4 text-left transition cursor-pointer ${
                  mode === 'full-line'
                    ? 'border-[#141413] bg-[#F9F8F6]'
                    : 'border-[#E6E3DC] bg-white hover:border-[#C8C4BA]'
                }`}
              >
                <div className="text-xs font-mono font-semibold text-[#1D7A68]">STAGE 1 → 4</div>
                <div className="mt-0.5 text-sm font-semibold text-[#141413]">
                  Full Line (Beginner → Pro)
                </div>
                <p className="mt-1 text-xs text-[#64625D]">
                  Start with Vowels &amp; Consonants → 2-Letter Blocks → 3-Letter Blocks → Real
                  Seoul Words.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('express-words')}
                className={`rounded-xl border p-4 text-left transition cursor-pointer ${
                  mode === 'express-words'
                    ? 'border-[#141413] bg-[#F9F8F6]'
                    : 'border-[#E6E3DC] bg-white hover:border-[#C8C4BA]'
                }`}
              >
                <div className="text-xs font-mono font-semibold text-[#D94832]">STAGE 4 ONLY</div>
                <div className="mt-0.5 text-sm font-semibold text-[#141413]">
                  Express Words Run
                </div>
                <p className="mt-1 text-xs text-[#64625D]">
                  Jump straight into reading real Korean signs (<span className="font-kr">커피, 라면, 화장실, 출구</span>).
                </p>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#E6E3DC] bg-[#F9F8F6] p-3 text-center text-[11px] text-[#64625D]">
              <div>
                <div className="font-mono font-semibold text-[#141413]">← / A or Tap Left</div>
                <div>Run Left Path</div>
              </div>
              <div>
                <div className="font-mono font-semibold text-[#141413]">→ / D or Tap Right</div>
                <div>Run Right Path</div>
              </div>
            </div>

            <button
              type="button"
              onClick={startRun}
              className="w-full rounded-lg bg-[#D94832] py-3 text-sm font-semibold text-white hover:bg-[#BC3A26] active:translate-y-px transition cursor-pointer"
            >
              Start Subway Run
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Top HUD */}
          <div className="rounded-xl bg-[#14151A] px-4 py-2.5 text-white flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1" aria-label="Lives remaining">
                {Array.from({ length: hud?.maxLives ?? 3 }).map((_, idx) => (
                  <Heart
                    key={idx}
                    size={15}
                    className={
                      idx < (hud?.lives ?? 3)
                        ? 'text-[#FF6B57] fill-[#FF6B57]'
                        : 'text-white/20'
                    }
                  />
                ))}
              </div>
              <span className="font-mono text-[11px] text-white/75">{stageLabel}</span>
            </div>

            <div className="flex items-center gap-3 font-mono">
              <span
                className={`inline-flex items-center gap-1 ${
                  hud?.turboActive ? 'text-[#F5B041] font-bold' : 'text-white/80'
                }`}
              >
                <Flame size={13} className="text-[#FF8575]" />
                {hud?.streak ?? 0}×
              </span>
              <span className="font-bold">Score {hud?.score ?? 0}</span>

              <button
                type="button"
                onClick={() => setSoundOn((s) => !s)}
                aria-label={soundOn ? 'Mute sound' : 'Unmute sound'}
                className="rounded p-1 hover:bg-white/10 cursor-pointer"
              >
                {soundOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                aria-label={hud?.phase === 'paused' ? 'Resume' : 'Pause'}
                className="rounded p-1 hover:bg-white/10 cursor-pointer"
              >
                {hud?.phase === 'paused' ? <Play size={14} /> : <Pause size={14} />}
              </button>
            </div>
          </div>

          {/* 60fps Perspective Runner Canvas */}
          <div className="relative rounded-xl overflow-hidden border border-[#232634] bg-[#14151A]">
            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                swipeStartXRef.current = e.clientX;
                engineRef.current?.handleCanvasTap(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (swipeStartXRef.current === null) return;
                const dx = e.clientX - swipeStartXRef.current;
                if (Math.abs(dx) >= 28) {
                  engineRef.current?.setLane(dx < 0 ? 0 : 1);
                  swipeStartXRef.current = e.clientX;
                }
              }}
              onPointerUp={() => {
                swipeStartXRef.current = null;
              }}
              onPointerCancel={() => {
                swipeStartXRef.current = null;
              }}
              className="block w-full h-auto aspect-[540/580] touch-none select-none cursor-pointer"
            />

            {hud?.phase === 'paused' && (
              <div className="absolute inset-0 bg-[#14151A]/80 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center text-white">
                <h3 className="text-xl font-semibold">Run Paused</h3>
                <div className="mt-4 flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.togglePause()}
                    className="rounded-lg bg-[#D94832] px-5 py-2 text-sm font-medium text-white cursor-pointer"
                  >
                    Resume
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('title')}
                    className="rounded-lg border border-white/25 px-4 py-2 text-sm font-medium text-white/85 cursor-pointer"
                  >
                    Quit
                  </button>
                </div>
              </div>
            )}

            {hud?.phase === 'gameover' && (
              <div className="absolute inset-0 bg-[#14151A]/85 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
                {(() => {
                  const rank = getRunnerRank(hud.score);
                  const xpEarned = Math.min(120, Math.max(20, Math.round(hud.score / 20)));
                  return (
                    <div className="w-full max-w-sm rounded-xl bg-[#FAF8F4] border border-[#E6E3DC] p-5 text-[#141413] shadow-2xl my-auto">
                      <div className="text-center border-b border-dashed border-[#C8C4BA] pb-3">
                        <p className="font-mono text-[10px] tracking-widest text-[#64625D]">
                          SEOUL METRO · RUN SUMMARY
                        </p>
                        <h3 className="mt-1 text-lg font-bold">{rank.title}</h3>
                        <p className="font-kr text-xs font-semibold text-[#1D7A68]">
                          {rank.korean}
                        </p>
                      </div>

                      <div className="py-3 space-y-1.5 text-xs font-mono tabular-nums border-b border-dashed border-[#C8C4BA]">
                        <div className="flex justify-between">
                          <span className="text-[#64625D]">FINAL SCORE</span>
                          <span className="font-bold">{hud.score}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#64625D]">GATES CLEARED</span>
                          <span>{hud.gatesCleared}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#64625D]">BEST STREAK</span>
                          <span>{hud.maxStreak}×</span>
                        </div>
                        <div className="flex justify-between text-[#1D7A68] font-bold pt-1">
                          <span>XP EARNED</span>
                          <span>+{xpEarned} XP</span>
                        </div>
                      </div>

                      {hud.missedItems.length > 0 && (
                        <div className="py-3 border-b border-dashed border-[#C8C4BA] space-y-2">
                          <p className="text-[10px] font-mono uppercase text-[#D94832]">
                            Review Missed Signs
                          </p>
                          {hud.missedItems.map((m) => (
                            <div key={m.id} className="flex items-center justify-between text-xs">
                              <div>
                                <span className="font-kr font-bold text-[#141413]">{m.korean}</span>{' '}
                                <span className="font-mono text-[#D94832]">({m.correctLabel})</span>{' '}
                                <span className="text-[#64625D]">· {m.english}</span>
                              </div>
                              <AudioButton text={m.ttsText} size="sm" />
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-4 flex gap-2">
                        <button
                          type="button"
                          onClick={startRun}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#D94832] py-2.5 text-xs font-semibold text-white hover:bg-[#BC3A26] cursor-pointer"
                        >
                          <RotateCcw size={13} /> Run Again
                        </button>
                        <button
                          type="button"
                          onClick={() => setScreen('title')}
                          className="rounded-lg border border-[#E6E3DC] bg-white px-3.5 py-2.5 text-xs font-medium text-[#141413] cursor-pointer"
                        >
                          Menu
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Crisp Left / Right Steering Controls for Mobile & One-Hand Play */}
          {hud?.phase === 'running' && (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onPointerDown={() => engineRef.current?.setLane(0)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-b-2 border-[#D94832]/40 bg-white py-3.5 text-sm font-semibold text-[#141413] hover:border-[#D94832] active:translate-y-px cursor-pointer select-none"
              >
                <ArrowLeft size={16} className="text-[#D94832]" /> Left Path
              </button>
              <button
                type="button"
                onPointerDown={() => engineRef.current?.setLane(1)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-b-2 border-[#1D7A68]/40 bg-white py-3.5 text-sm font-semibold text-[#141413] hover:border-[#1D7A68] active:translate-y-px cursor-pointer select-none"
              >
                Right Path <ArrowRight size={16} className="text-[#1D7A68]" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
