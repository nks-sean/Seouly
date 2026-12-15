import { useState } from 'react';
import { Volume2, Check } from 'lucide-react';
import {
  CHOSEONG_LIST,
  HANGUL_CHARS,
  HANGUL_READING_WORDS,
  JONGSEONG_BASIC,
  JUNGSEONG_LIST,
  composeHangulSyllable,
} from '../data/hangul';
import type { HangulGroup } from '../types/seouly';
import { koreanAudio } from '../services/audio';
import { AudioButton } from './AudioButton';

interface HangulLabProps {
  onPracticed: () => void;
}

const GROUPS: { id: HangulGroup; label: string; count: number }[] = [
  { id: 'basic-consonants', label: 'Basic Consonants', count: 14 },
  { id: 'basic-vowels', label: 'Basic Vowels', count: 10 },
  { id: 'double-consonants', label: 'Double Consonants', count: 5 },
  { id: 'compound-vowels', label: 'Compound Vowels', count: 11 },
];

export function HangulLab({ onPracticed }: HangulLabProps) {
  const [mode, setMode] = useState<'alphabet' | 'builder' | 'reading'>('alphabet');
  const [group, setGroup] = useState<HangulGroup>('basic-consonants');
  const [selectedChar, setSelectedChar] = useState(HANGUL_CHARS[0]);

  const [choIdx, setChoIdx] = useState(0);
  const [jungIdx, setJungIdx] = useState(0);
  const [jongOptionIdx, setJongOptionIdx] = useState(0);
  const [revealedWords, setRevealedWords] = useState<Record<string, boolean>>({});

  const filteredChars = HANGUL_CHARS.filter((c) => c.group === group);
  const selectedJong = JONGSEONG_BASIC[jongOptionIdx] ?? JONGSEONG_BASIC[0];
  const composedSyllable = composeHangulSyllable(choIdx, jungIdx, selectedJong.index);
  const composedRomanization = `${CHOSEONG_LIST[choIdx].rom}${JUNGSEONG_LIST[jungIdx].rom}${selectedJong.rom}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'alphabet', label: 'All 40 Characters' },
          { id: 'builder', label: 'Syllable Block Builder' },
          { id: 'reading', label: 'Street Sign Reading' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMode(tab.id as typeof mode)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
              mode === tab.id
                ? 'border-[#141413] bg-[#141413] text-white'
                : 'border-[#E6E3DC] bg-white text-[#64625D] hover:text-[#141413]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {mode === 'alphabet' && (
        <div className="surface-card p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setGroup(g.id);
                    const first = HANGUL_CHARS.find((c) => c.group === g.id);
                    if (first) setSelectedChar(first);
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    group === g.id
                      ? 'bg-[#F2F0EB] text-[#141413] font-semibold'
                      : 'text-[#64625D] hover:text-[#141413]'
                  }`}
                >
                  {g.label} ({g.count})
                </button>
              ))}
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
              {filteredChars.map((item) => {
                const isSelected = selectedChar.char === item.char;
                return (
                  <button
                    key={item.char}
                    type="button"
                    onClick={() => {
                      setSelectedChar(item);
                      koreanAudio.speak(item.ttsChar);
                      onPracticed();
                    }}
                    className={`rounded-lg border border-b-2 py-3 px-2 text-center transition active:translate-y-px cursor-pointer ${
                      isSelected
                        ? 'border-[#141413] bg-[#141413] text-white'
                        : 'border-[#E6E3DC] bg-white text-[#141413] hover:border-[#141413]/40'
                    }`}
                  >
                    <div className="font-kr text-2xl font-bold">{item.char}</div>
                    <div
                      className={`mt-0.5 text-[11px] font-mono ${
                        isSelected ? 'text-white/75' : 'text-[#64625D]'
                      }`}
                    >
                      {item.romanization}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-[#E6E3DC] lg:pl-6 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs text-[#64625D]">{selectedChar.name}</span>
                  <div className="font-kr mt-1 text-6xl font-bold text-[#141413]">
                    {selectedChar.char}
                  </div>
                </div>
                <AudioButton text={selectedChar.ttsChar} size="sm" showSlowOption />
              </div>

              <dl className="mt-5 space-y-3 text-xs leading-relaxed">
                <div>
                  <dt className="font-semibold text-[#141413]">Sound guide</dt>
                  <dd className="mt-0.5 text-[#64625D]">{selectedChar.soundGuide}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#141413]">Shape cue</dt>
                  <dd className="mt-0.5 text-[#64625D]">{selectedChar.mnemonic}</dd>
                </div>
              </dl>
            </div>

            <div className="flex items-center justify-between border-t border-[#E6E3DC] pt-4">
              <div>
                <p className="text-[11px] text-[#94918A]">Travel example</p>
                <p className="font-kr text-lg font-bold text-[#141413]">
                  {selectedChar.exampleKorean}
                </p>
                <p className="text-xs text-[#64625D]">
                  {selectedChar.exampleRomanization} · {selectedChar.exampleEnglish}
                </p>
              </div>
              <AudioButton text={selectedChar.exampleKorean} size="sm" />
            </div>
          </div>
        </div>
      )}

      {mode === 'builder' && (
        <div className="surface-card p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-4 rounded-xl border border-[#E6E3DC] bg-[#F9F8F6] p-6 text-center">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#64625D]">
              Syllable Block
            </p>
            <div className="font-kr mt-3 text-7xl font-bold text-[#141413]">{composedSyllable}</div>
            <p className="mt-2 text-lg font-mono font-semibold text-[#D94832]">
              {composedRomanization || 'a'}
            </p>
            <p className="mt-0.5 text-xs text-[#64625D]">
              {CHOSEONG_LIST[choIdx].char} + {JUNGSEONG_LIST[jungIdx].char}
              {selectedJong.index !== 0 ? ` + ${selectedJong.char}` : ''}
            </p>
            <button
              type="button"
              onClick={() => {
                koreanAudio.speak(composedSyllable);
                onPracticed();
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#D94832] px-4 py-2 text-xs font-medium text-white hover:bg-[#BC3A26] cursor-pointer"
            >
              <Volume2 size={14} /> Pronounce {composedSyllable}
            </button>
          </div>

          <div className="lg:col-span-8 space-y-5">
            <div>
              <p className="text-xs font-medium text-[#64625D]">1. Initial consonant (초성)</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {CHOSEONG_LIST.map((c, idx) => (
                  <button
                    key={c.char}
                    type="button"
                    onClick={() => {
                      setChoIdx(idx);
                      koreanAudio.speak(composeHangulSyllable(idx, jungIdx, selectedJong.index));
                    }}
                    className={`font-kr h-9 w-9 rounded-lg border text-sm font-bold transition cursor-pointer ${
                      choIdx === idx
                        ? 'border-[#141413] bg-[#141413] text-white'
                        : 'border-[#E6E3DC] bg-white text-[#141413] hover:border-[#141413]/40'
                    }`}
                  >
                    {c.char}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#64625D]">2. Vowel (중성)</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {JUNGSEONG_LIST.slice(0, 14).map((v, idx) => (
                  <button
                    key={v.char}
                    type="button"
                    onClick={() => {
                      setJungIdx(idx);
                      koreanAudio.speak(composeHangulSyllable(choIdx, idx, selectedJong.index));
                    }}
                    className={`font-kr h-9 w-9 rounded-lg border text-sm font-bold transition cursor-pointer ${
                      jungIdx === idx
                        ? 'border-[#D94832] bg-[#D94832] text-white'
                        : 'border-[#E6E3DC] bg-white text-[#141413] hover:border-[#141413]/40'
                    }`}
                  >
                    {v.char}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#64625D]">
                3. Optional bottom consonant (받침)
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {JONGSEONG_BASIC.map((j, idx) => (
                  <button
                    key={j.char}
                    type="button"
                    onClick={() => {
                      setJongOptionIdx(idx);
                      koreanAudio.speak(composeHangulSyllable(choIdx, jungIdx, j.index));
                    }}
                    className={`font-kr rounded-lg border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      jongOptionIdx === idx
                        ? 'border-[#1D7A68] bg-[#1D7A68] text-white'
                        : 'border-[#E6E3DC] bg-white text-[#141413] hover:border-[#141413]/40'
                    }`}
                  >
                    {j.char}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {mode === 'reading' && (
        <div className="space-y-4">
          <p className="text-sm text-[#64625D]">
            Sound out each real Korean street sign before revealing its meaning.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {HANGUL_READING_WORDS.map((w) => {
              const revealed = Boolean(revealedWords[w.korean]);
              return (
                <div
                  key={w.korean}
                  className="surface-card p-5 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-kr text-3xl font-bold text-[#141413]">{w.korean}</div>
                    <AudioButton text={w.korean} size="sm" />
                  </div>

                  {revealed ? (
                    <div className="mt-4 border-t border-[#E6E3DC] pt-3">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-[#1D7A68]">
                        <Check size={14} strokeWidth={2.5} />
                        <span>{w.english}</span>
                      </div>
                      <p className="mt-0.5 text-xs font-mono text-[#141413]">{w.romanization}</p>
                      <p className="mt-1 text-[11px] text-[#64625D]">{w.hint}</p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setRevealedWords((prev) => ({ ...prev, [w.korean]: true }));
                        koreanAudio.speak(w.korean);
                        onPracticed();
                      }}
                      className="mt-4 w-full rounded-lg border border-[#E6E3DC] bg-[#F9F8F6] py-2 text-xs font-medium text-[#141413] hover:border-[#141413]/30 cursor-pointer"
                    >
                      Reveal Meaning
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
