import { useState } from 'react';
import { Maximize2, PhoneCall, Volume2, WifiOff } from 'lucide-react';
import { PHRASEBOOK } from '../data/phrasebook';
import type { PhraseItem } from '../types/seouly';
import { koreanAudio } from '../services/audio';
import { ShowLocalModal } from '../components/ShowLocalModal';

interface SurvivalModePageProps {
  isOnline: boolean;
}

const SURVIVAL_TAGS = ['All', 'Help & Urgent', 'Essentials', 'Food & Pay', 'Getting Around'];

export function SurvivalModePage({ isOnline }: SurvivalModePageProps) {
  const [tag, setTag] = useState('All');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [modalPhrase, setModalPhrase] = useState<PhraseItem | null>(null);

  const essentials = PHRASEBOOK.filter((p) => p.survivalEssential);
  const visible =
    tag === 'All' ? essentials : essentials.filter((p) => p.survivalTag === tag);

  const handleTapSpeak = (phrase: PhraseItem) => {
    setActiveId(phrase.id);
    koreanAudio.speak(phrase.korean, {
      onEnd: () => setActiveId(null),
      onError: () => setActiveId(null),
    });
  };

  return (
    <div className="space-y-4">
      {/* Crisp Field-Ready Header */}
      <div className="rounded-xl bg-[#141413] p-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono font-semibold uppercase tracking-wider text-[#FF7A66]">
            Survival Mode · Offline Ready
          </span>
          {!isOnline && (
            <span className="inline-flex items-center gap-1 text-white/80">
              <WifiOff size={12} /> Offline Active
            </span>
          )}
        </div>
        <h1 className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight">
          Tap any card to play Korean immediately.
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-white/70">
          Designed for one-handed use on the ground in Korea. Use expand to show full-screen text.
        </p>

        <div className="mt-4 pt-4 border-t border-white/15 flex flex-wrap gap-x-5 gap-y-2 text-xs font-mono text-white/90">
          <span className="inline-flex items-center gap-1.5">
            <PhoneCall size={12} className="text-[#FF7A66]" /> Police 112
          </span>
          <span className="inline-flex items-center gap-1.5">
            <PhoneCall size={12} className="text-[#FF7A66]" /> Ambulance / Fire 119
          </span>
          <span className="inline-flex items-center gap-1.5">
            <PhoneCall size={12} className="text-[#6EE7D8]" /> Korea Travel Helpline 1330
          </span>
        </div>
      </div>

      {/* Category Strip */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {SURVIVAL_TAGS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTag(t)}
            className={`shrink-0 rounded-lg border px-3.5 py-2 text-xs font-medium cursor-pointer ${
              tag === t
                ? 'border-[#D94832] bg-[#D94832] text-white'
                : 'border-[#E6E3DC] bg-white text-[#141413]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* High-Contrast Tap Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {visible.map((phrase) => {
          const isSpeaking = activeId === phrase.id;
          return (
            <div
              key={phrase.id}
              onClick={() => handleTapSpeak(phrase)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleTapSpeak(phrase);
                }
              }}
              className={`rounded-xl border-2 p-5 text-left cursor-pointer transition active:translate-y-px ${
                isSpeaking
                  ? 'border-[#D94832] bg-white'
                  : 'border-[#E6E3DC] bg-white hover:border-[#141413]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#94918A]">
                  {phrase.survivalTag}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setModalPhrase(phrase);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E6E3DC] bg-[#F9F8F6] text-[#141413] hover:border-[#141413] cursor-pointer"
                    aria-label="Show full screen"
                  >
                    <Maximize2 size={15} />
                  </button>
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                      isSpeaking ? 'bg-[#D94832] text-white' : 'bg-[#141413] text-white'
                    }`}
                  >
                    <Volume2 size={16} />
                  </span>
                </div>
              </div>

              <p className="mt-3 text-base sm:text-lg font-semibold text-[#141413]">
                {phrase.english}
              </p>
              <p className="font-kr mt-1.5 text-2xl sm:text-3xl font-bold text-[#D94832] leading-snug">
                {phrase.korean}
              </p>
              <p className="mt-1 text-xs font-mono text-[#64625D]">{phrase.romanization}</p>
            </div>
          );
        })}
      </div>

      {modalPhrase && (
        <ShowLocalModal
          korean={modalPhrase.korean}
          romanization={modalPhrase.romanization}
          english={modalPhrase.english}
          usage={modalPhrase.usage}
          onClose={() => setModalPhrase(null)}
        />
      )}
    </div>
  );
}
