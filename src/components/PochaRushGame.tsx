import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { getChefRank, LEVEL_TARGETS } from '../data/pochaMenu';
import {
  PochaRushEngine,
  type PochaHudSnapshot,
  type PochaMode,
} from '../game/pochaEngine';
import { AudioButton } from './AudioButton';

interface PochaRushGameProps {
  bestScore: number;
  soundEffectsDefault: boolean;
  onBack: () => void;
  onComplete: (score: number, xpEarned: number) => void;
}

export function PochaRushGame({
  bestScore,
  soundEffectsDefault,
  onBack,
  onComplete,
}: PochaRushGameProps) {
  const [mode, setMode] = useState<PochaMode>('full-journey');
  const [screen, setScreen] = useState<'title' | 'playing'>('title');
  const [soundOn, setSoundOn] = useState(soundEffectsDefault);
  const [hud, setHud] = useState<PochaHudSnapshot | null>(null);
  const [runKey, setRunKey] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PochaRushEngine | null>(null);
  const reportedGameOverRef = useRef(false);
  const draggingRef = useRef(false);

  // Mount & run Canvas engine when playing
  useEffect(() => {
    if (screen !== 'playing' || !canvasRef.current) return;
    reportedGameOverRef.current = false;

    const engine = new PochaRushEngine(canvasRef.current, mode, soundOn, (snapshot) => {
      setHud(snapshot);
      if (snapshot.phase === 'gameover' && !reportedGameOverRef.current) {
        reportedGameOverRef.current = true;
        const xpEarned = Math.min(120, Math.max(20, Math.round(snapshot.score / 22)));
        onComplete(snapshot.score, xpEarned);
      }
    });
    engineRef.current = engine;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        engine.moveLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        engine.moveLane(1);
      } else if (e.key === ' ' || e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        engine.flipDumpWok();
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        engine.setSizzleBoost(true);
      } else if (e.key === 'r' || e.key === 'R') {
        engine.replayMostUrgentAudio();
      } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        engine.togglePause();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        engine.setSizzleBoost(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      engine.destroy();
      engineRef.current = null;
    };
  }, [screen, mode, runKey]);

  useEffect(() => {
    engineRef.current?.setSoundEnabled(soundOn);
  }, [soundOn]);

  const startShift = () => {
    setHud(null);
    setRunKey((k) => k + 1);
    setScreen('playing');
  };

  const currentLevel = hud?.level ?? (mode === 'midnight-express' ? 4 : mode === 'block-fusion' ? 3 : 1);
  const levelMeta = LEVEL_TARGETS[currentLevel];
  const waveLabel =
    hud && hud.levelGoal !== null
      ? `LVL ${currentLevel} · ${levelMeta.name} (${hud.levelProgress}/${hud.levelGoal})`
      : `LVL ${currentLevel} · ${levelMeta.name}`;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64625D] hover:text-[#141413] cursor-pointer"
        >
          <ArrowLeft size={15} /> Hangul Arcade
        </button>
        <span className="text-xs font-mono text-[#64625D] tabular-nums">
          Best Shift: {Math.max(bestScore, hud?.score ?? 0)}
        </span>
      </div>

      {screen === 'title' ? (
        <div className="surface-card overflow-hidden">
          <div className="bg-[#141413] p-6 text-white">
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#FF8575]">
              FLAGSHIP HANGUL ACTION · 포차 러시
            </span>
            <h2 className="mt-1.5 text-2xl font-semibold tracking-tight">POCHA RUSH!</h2>
            <p className="mt-1.5 text-xs sm:text-sm text-white/75 leading-relaxed">
              Steer your cast-iron wok across 3 sizzling lanes to catch, fuse, and serve Hangul
              orders at a midnight Seoul street-food stall before customers lose patience.
            </p>
          </div>

          <div className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('full-journey')}
                className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
                  mode === 'full-journey'
                    ? 'border-[#141413] bg-[#F9F8F6]'
                    : 'border-[#E6E3DC] bg-white hover:border-[#C8C4BA]'
                }`}
              >
                <div className="text-xs font-mono font-semibold text-[#D94832]">LVL 1 → 4</div>
                <div className="mt-0.5 text-sm font-semibold text-[#141413]">Full Journey</div>
                <p className="mt-1 text-[11px] text-[#64625D]">
                  Vowels → Consonants → Blocks → Real Words. Best for beginners.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('block-fusion')}
                className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
                  mode === 'block-fusion'
                    ? 'border-[#141413] bg-[#F9F8F6]'
                    : 'border-[#E6E3DC] bg-white hover:border-[#C8C4BA]'
                }`}
              >
                <div className="text-xs font-mono font-semibold text-[#1D7A68]">LVL 3 → 4</div>
                <div className="mt-0.5 text-sm font-semibold text-[#141413]">Block Fusion</div>
                <p className="mt-1 text-[11px] text-[#64625D]">
                  Skip single letters. Start fusing <span className="font-kr">ㄱ+ㅏ=가</span> &amp;{' '}
                  <span className="font-kr">물, 밥</span>.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('midnight-express')}
                className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
                  mode === 'midnight-express'
                    ? 'border-[#141413] bg-[#F9F8F6]'
                    : 'border-[#E6E3DC] bg-white hover:border-[#C8C4BA]'
                }`}
              >
                <div className="text-xs font-mono font-semibold text-[#141413]">LVL 4 ONLY</div>
                <div className="mt-0.5 text-sm font-semibold text-[#141413]">Midnight Express</div>
                <p className="mt-1 text-[11px] text-[#64625D]">
                  Zero romanisation! Jump straight into <span className="font-kr">라면, 김치, 화장실</span>.
                </p>
              </button>
            </div>

            {/* Crisp Controls Legend */}
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#E6E3DC] bg-[#F9F8F6] p-3 text-center text-[11px] text-[#64625D]">
              <div>
                <div className="font-mono font-semibold text-[#141413]">← / → or Tap Lane</div>
                <div>Move Wok</div>
              </div>
              <div>
                <div className="font-mono font-semibold text-[#141413]">Space or Tap Wok</div>
                <div>Flip-Dump Mistake</div>
              </div>
              <div>
                <div className="font-mono font-semibold text-[#141413]">Hold ↑ / W</div>
                <div>Sizzle Boost +50%</div>
              </div>
            </div>

            <button
              type="button"
              onClick={startShift}
              className="w-full rounded-lg bg-[#D94832] py-3 text-sm font-medium text-white hover:bg-[#BC3A26] active:translate-y-px transition cursor-pointer"
            >
              Open the Pocha Stall
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Top Arcade HUD */}
          <div className="rounded-xl bg-[#141413] px-4 py-2.5 text-white flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
            <div className="flex items-center gap-3">
              {/* Lantern Hearts */}
              <div className="flex items-center gap-1" aria-label="Lives remaining">
                {Array.from({ length: hud?.maxHearts ?? 3 }).map((_, idx) => (
                  <Heart
                    key={idx}
                    size={15}
                    className={
                      idx < (hud?.hearts ?? 3)
                        ? 'text-[#FF6B57] fill-[#FF6B57]'
                        : 'text-white/20'
                    }
                  />
                ))}
              </div>
              <span className="font-mono text-[11px] text-white/75">{waveLabel}</span>
            </div>

            <div className="flex items-center gap-3 font-mono">
              {hud && hud.feverRemaining > 0 ? (
                <span className="inline-flex items-center gap-1 text-[#F5B041] font-bold">
                  <Flame size={14} /> FEVER 2× ({hud.feverRemaining.toFixed(0)}s)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-white/80">
                  <Flame size={13} className="text-[#FF8575]" />
                  {hud?.combo ?? 0}×
                </span>
              )}
              <span className="font-bold text-white">Score {hud?.score ?? 0}</span>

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

          {/* 60fps Canvas Cabinet */}
          <div className="relative rounded-xl overflow-hidden border border-[#2B2825] bg-[#161514] shadow-sm">
            {/* Live Fever Charge Bar */}
            {hud && hud.phase === 'running' && (
              <div className="h-1 w-full bg-[#241F1C]">
                <div
                  className={`h-full transition-all duration-200 ${
                    hud.feverRemaining > 0 ? 'bg-[#F5B041]' : 'bg-[#D94832]'
                  }`}
                  style={{
                    width: `${
                      hud.feverRemaining > 0
                        ? (hud.feverRemaining / 10) * 100
                        : (hud.feverProgress / 8) * 100
                    }%`,
                  }}
                />
              </div>
            )}
            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                draggingRef.current = true;
                engineRef.current?.handleCanvasPointer(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (!draggingRef.current || !canvasRef.current) return;
                const rect = canvasRef.current.getBoundingClientRect();
                const relX = (e.clientX - rect.left) / rect.width;
                const lane = relX < 1 / 3 ? 0 : relX < 2 / 3 ? 1 : 2;
                engineRef.current?.setLane(lane);
              }}
              onPointerUp={() => {
                draggingRef.current = false;
              }}
              onPointerCancel={() => {
                draggingRef.current = false;
              }}
              className="block w-full h-auto aspect-[540/620] touch-none select-none cursor-pointer"
            />

            {/* Pause Overlay */}
            {hud?.phase === 'paused' && (
              <div className="absolute inset-0 bg-[#141413]/80 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center text-white">
                <p className="text-xs font-mono uppercase tracking-widest text-white/60">
                  Shift Paused
                </p>
                <h3 className="mt-1 text-2xl font-semibold">Take a breather</h3>
                <div className="mt-5 flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.togglePause()}
                    className="rounded-lg bg-[#D94832] px-5 py-2.5 text-sm font-medium text-white cursor-pointer"
                  >
                    Resume Shift
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('title')}
                    className="rounded-lg border border-white/25 px-4 py-2.5 text-sm font-medium text-white/85 cursor-pointer"
                  >
                    Quit
                  </button>
                </div>
              </div>
            )}

            {/* End-of-Shift Seoul Pocha Thermal Paper Receipt */}
            {hud?.phase === 'gameover' && (
              <div className="absolute inset-0 bg-[#141413]/82 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
                {(() => {
                  const rank = getChefRank(hud.score);
                  const xpEarned = Math.min(120, Math.max(20, Math.round(hud.score / 22)));
                  return (
                    <div className="w-full max-w-sm rounded-xl bg-[#FAF8F4] border border-[#E6E3DC] p-5 text-[#141413] shadow-2xl my-auto">
                      <div className="text-center border-b border-dashed border-[#C8C4BA] pb-3">
                        <p className="font-mono text-[10px] tracking-widest text-[#64625D]">
                          SEOULY POCHA · SHIFT RECEIPT
                        </p>
                        <h3 className="mt-1 text-lg font-bold tracking-tight">{rank.title}</h3>
                        <p className="font-kr text-xs font-semibold text-[#D94832]">
                          {rank.korean}
                        </p>
                      </div>

                      <div className="py-3 space-y-1.5 text-xs font-mono tabular-nums border-b border-dashed border-[#C8C4BA]">
                        <div className="flex justify-between">
                          <span className="text-[#64625D]">FINAL SCORE</span>
                          <span className="font-bold">{hud.score}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#64625D]">DISHES SERVED</span>
                          <span>{hud.dishesServed}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#64625D]">MAX COMBO</span>
                          <span>{hud.maxCombo}×</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#64625D]">FEVER MODES</span>
                          <span>{hud.feverTriggers}</span>
                        </div>
                        <div className="flex justify-between text-[#1D7A68] font-bold pt-1">
                          <span>SEOULY XP EARNED</span>
                          <span>+{xpEarned} XP</span>
                        </div>
                      </div>

                      {hud.weakestOrder && (
                        <div className="py-3 border-b border-dashed border-[#C8C4BA] flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[10px] font-mono uppercase text-[#D94832]">
                              Chef&apos;s Review Dish
                            </p>
                            <p className="font-kr text-sm font-bold text-[#141413]">
                              {hud.weakestOrder.korean}{' '}
                              <span className="font-sans text-xs font-normal text-[#64625D]">
                                ({hud.weakestOrder.english})
                              </span>
                            </p>
                            <p className="font-kr text-[11px] text-[#64625D]">
                              {hud.weakestOrder.breakdown}
                            </p>
                          </div>
                          <AudioButton text={hud.weakestOrder.korean} size="sm" />
                        </div>
                      )}

                      <div className="mt-4 flex gap-2">
                        <button
                          type="button"
                          onClick={startShift}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#D94832] py-2.5 text-xs font-semibold text-white hover:bg-[#BC3A26] cursor-pointer"
                        >
                          <RotateCcw size={13} /> Next Shift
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

          {/* Mobile & Quick Action Controls Bar */}
          {hud?.phase === 'running' && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.flipDumpWok()}
                className={`rounded-lg border py-2.5 text-xs font-semibold transition cursor-pointer ${
                  hud.wokWarning
                    ? 'border-[#D94832] bg-[#D94832] text-white'
                    : 'border-[#E6E3DC] bg-white text-[#141413] hover:border-[#141413]'
                }`}
              >
                {hud.wokWarning ? 'Flip-Dump Wrong Tile!' : 'Flip-Dump Wok (Space)'}
              </button>
              <button
                type="button"
                onPointerDown={() => engineRef.current?.setSizzleBoost(true)}
                onPointerUp={() => engineRef.current?.setSizzleBoost(false)}
                onPointerLeave={() => engineRef.current?.setSizzleBoost(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E6E3DC] bg-white py-2.5 text-xs font-semibold text-[#141413] active:bg-[#141413] active:text-white cursor-pointer select-none"
              >
                <Zap size={13} className="text-[#D94832]" /> Hold Sizzle Boost (+50%)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
