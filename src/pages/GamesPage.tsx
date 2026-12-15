import { useState } from 'react';
import { Flame, Footprints, Play } from 'lucide-react';
import type { UserProgress } from '../types/seouly';
import { getChefRank } from '../data/pochaMenu';
import { getRunnerRank } from '../data/subwayRunnerData';
import { HangulArcade } from '../components/HangulArcade';
import { PochaRushGame } from '../components/PochaRushGame';
import { SubwayRunnerGame } from '../components/SubwayRunnerGame';

interface GamesPageProps {
  progress: UserProgress;
  onArcadeComplete: (
    game: 'pochaRush' | 'subwayRunner' | 'subwayRush' | 'blockSnap' | 'menuBlitz',
    score: number,
    xpEarned: number
  ) => void;
}

export function GamesPage({ progress, onArcadeComplete }: GamesPageProps) {
  const [activeFlagship, setActiveFlagship] = useState<'hub' | 'subway-run' | 'pocha-rush'>('hub');

  if (activeFlagship === 'subway-run') {
    return (
      <SubwayRunnerGame
        bestScore={progress.arcadeHighScores.subwayRunner}
        soundEffectsDefault={progress.settings.soundEffects}
        onBack={() => setActiveFlagship('hub')}
        onComplete={(score, xpEarned) => onArcadeComplete('subwayRunner', score, xpEarned)}
      />
    );
  }

  if (activeFlagship === 'pocha-rush') {
    return (
      <PochaRushGame
        bestScore={progress.arcadeHighScores.pochaRush}
        soundEffectsDefault={progress.settings.soundEffects}
        onBack={() => setActiveFlagship('hub')}
        onComplete={(score, xpEarned) => onArcadeComplete('pochaRush', score, xpEarned)}
      />
    );
  }

  const runnerRank = getRunnerRank(progress.arcadeHighScores.subwayRunner);
  const pochaRank = getChefRank(progress.arcadeHighScores.pochaRush);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E6E3DC] pb-4">
        <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#141413]">
          Hangul Games
        </h1>
        <p className="mt-1 text-sm text-[#64625D]">
          Two complementary arcade games — train both reading Hangul signs out loud and catching
          Hangul from sound.
        </p>
      </div>

      {/* Complementary Flagship Duo with Custom Vector Artwork Banners */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Flagship 1: SUBWAY RUN! */}
        <div className="rounded-xl border border-[#232634] bg-[#14151A] text-white overflow-hidden flex flex-col justify-between">
          {/* Bespoke Seoul Metro Vector Scene */}
          <div className="relative h-32 bg-gradient-to-b from-[#0C0D12] to-[#1D212D] overflow-hidden border-b border-white/10">
            <svg
              viewBox="0 0 420 128"
              className="h-full w-full"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            >
              {/* Perspective Track */}
              <polygon points="150,48 270,48 390,128 30,128" fill="#232734" />
              <line x1="150" y1="48" x2="30" y2="128" stroke="#EAB308" strokeWidth="2.5" />
              <line x1="270" y1="48" x2="390" y2="128" stroke="#EAB308" strokeWidth="2.5" />
              <line
                x1="210"
                y1="48"
                x2="210"
                y2="128"
                stroke="#FFFFFF"
                strokeOpacity="0.25"
                strokeDasharray="6 6"
                strokeWidth="1.5"
              />
              {/* Overhead Line 2 Metro Sign */}
              <rect x="128" y="10" width="164" height="44" rx="7" fill="#0F1015" stroke="#1D7A68" strokeWidth="2" />
              <rect x="130" y="12" width="160" height="12" rx="5" fill="#1D7A68" />
              <circle cx="142" cy="18" r="4.5" fill="#FFFFFF" />
              <text x="142" y="21" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#1D7A68">
                2
              </text>
              <text
                x="210"
                y="43"
                textAnchor="middle"
                fontSize="18"
                fontWeight="700"
                fill="#FFFFFF"
                fontFamily="Noto Sans KR, sans-serif"
              >
                화장실
              </text>
              {/* Left & Right Path Flags */}
              <rect x="112" y="76" width="66" height="26" rx="5" fill="#FAF8F5" stroke="#D94832" strokeWidth="2" />
              <text x="145" y="93" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#141413" fontFamily="monospace">
                hwa-jang
              </text>
              <rect x="242" y="76" width="66" height="26" rx="5" fill="#FAF8F5" stroke="#1D7A68" strokeWidth="2" />
              <text x="275" y="93" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#141413" fontFamily="monospace">
                chul-gu
              </text>
            </svg>
            <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-md bg-[#0C0D12]/80 px-2.5 py-1 text-[10px] font-mono font-semibold text-[#6EE7D8] backdrop-blur-xs">
              <Footprints size={12} /> SEE HANGUL → RUN PATH
            </div>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold tracking-tight">
                  SUBWAY RUN! <span className="font-kr text-[#6EE7D8] ml-1">지하철 런</span>
                </h2>
                <span className="text-xs font-mono text-white/60 tabular-nums">
                  Best {progress.arcadeHighScores.subwayRunner}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-white/75 leading-relaxed">
                Sprint down Seoul Metro Line 2. Read the overhead Hangul sign and swerve into the
                Left or Right path flag matching its pronunciation to trigger Turbo streaks.
              </p>
            </div>

            <div className="mt-5 pt-3.5 border-t border-white/10 flex items-center justify-between gap-3">
              <span className="text-[11px] font-mono text-white/60">
                Rank: <strong className="text-white/90">{runnerRank.title}</strong>
              </span>
              <button
                type="button"
                onClick={() => setActiveFlagship('subway-run')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D94832] px-4 py-2 text-xs font-semibold text-white hover:bg-[#BC3A26] active:translate-y-px transition cursor-pointer shrink-0"
              >
                <Play size={13} fill="currentColor" /> Play Subway Run
              </button>
            </div>
          </div>
        </div>

        {/* Flagship 2: POCHA RUSH! */}
        <div className="rounded-xl border border-[#2B221E] bg-[#161514] text-white overflow-hidden flex flex-col justify-between">
          {/* Bespoke Pojangmacha Awning & Wok Vector Scene */}
          <div className="relative h-32 bg-gradient-to-b from-[#241310] to-[#1A1614] overflow-hidden border-b border-white/10">
            <svg
              viewBox="0 0 420 128"
              className="h-full w-full"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            >
              {/* Striped Pocha Awning */}
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <g key={s}>
                  <rect
                    x={s * 47}
                    y="0"
                    width="47"
                    height="18"
                    fill={s % 2 === 0 ? '#9E2A1C' : '#3B221D'}
                  />
                  <circle
                    cx={s * 47 + 23.5}
                    cy="18"
                    r="23.5"
                    fill={s % 2 === 0 ? '#9E2A1C' : '#3B221D'}
                  />
                </g>
              ))}
              {/* Glowing Lantern Halos */}
              <circle cx="95" cy="48" r="24" fill="#D94832" fillOpacity="0.22" />
              <circle cx="325" cy="48" r="24" fill="#F5B041" fillOpacity="0.2" />
              {/* Falling Jamo Tiles */}
              <rect x="88" y="42" width="44" height="34" rx="7" fill="#FFF4F1" stroke="#D94832" strokeWidth="2" />
              <text x="110" y="66" textAnchor="middle" fontSize="18" fontWeight="700" fill="#141413" fontFamily="Noto Sans KR, sans-serif">
                ㄱ
              </text>
              <rect x="288" y="48" width="44" height="34" rx="7" fill="#EBF7F4" stroke="#1D7A68" strokeWidth="2" />
              <text x="310" y="72" textAnchor="middle" fontSize="18" fontWeight="700" fill="#141413" fontFamily="Noto Sans KR, sans-serif">
                ㅏ
              </text>
              {/* Sizzling Cast-Iron Wok in Center */}
              <ellipse cx="210" cy="108" rx="46" ry="11" fill="#F5B041" fillOpacity="0.28" />
              <line x1="248" y1="98" x2="274" y2="92" stroke="#7C523B" strokeWidth="6" strokeLinecap="round" />
              <ellipse cx="210" cy="96" rx="44" ry="20" fill="#262523" stroke="#78716C" strokeWidth="2.5" />
              <text x="210" y="103" textAnchor="middle" fontSize="19" fontWeight="700" fill="#FFFFFF" fontFamily="Noto Sans KR, sans-serif">
                가
              </text>
            </svg>
            <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-md bg-[#161514]/80 px-2.5 py-1 text-[10px] font-mono font-semibold text-[#FF8575] backdrop-blur-xs">
              <Flame size={12} /> SOUND → CATCH &amp; FUSE
            </div>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold tracking-tight">
                  POCHA RUSH! <span className="font-kr text-[#FF8575] ml-1">포차 러시</span>
                </h2>
                <span className="text-xs font-mono text-white/60 tabular-nums">
                  Best {progress.arcadeHighScores.pochaRush}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-white/75 leading-relaxed">
                Midnight Seoul street-food stall action. Steer your sizzling wok across 3 lanes from
                Vowels → Consonants → Block Fusion → Real Korean Words.
              </p>
            </div>

            <div className="mt-5 pt-3.5 border-t border-white/10 flex items-center justify-between gap-3">
              <span className="text-[11px] font-mono text-white/60">
                Rank: <strong className="text-white/90">{pochaRank.title}</strong>
              </span>
              <button
                type="button"
                onClick={() => setActiveFlagship('pocha-rush')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#141413] hover:bg-[#F2F0EB] active:translate-y-px transition cursor-pointer shrink-0"
              >
                <Play size={13} fill="currentColor" /> Play Pocha Rush
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Speed Drills */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64625D]">
          Quick Drills
        </h2>
        <HangulArcade
          hidePochaBanner
          highScores={progress.arcadeHighScores}
          soundEffects={progress.settings.soundEffects}
          onArcadeComplete={(game, score, xp) => onArcadeComplete(game, score, xp)}
        />
      </section>
    </div>
  );
}
