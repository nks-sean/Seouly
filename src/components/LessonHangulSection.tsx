import { useState } from 'react';
import { Check, Plus, Volume2 } from 'lucide-react';
import type { CombinationGuide, HangulGroup } from '../types/seouly';
import {
  CHOSEONG_LIST,
  HANGUL_CHARS,
  JONGSEONG_BASIC,
  JUNGSEONG_LIST,
  composeHangulSyllable,
} from '../data/hangul';
import { koreanAudio } from '../services/audio';
import { AudioButton } from './AudioButton';

interface LessonHangulSectionProps {
  hangulGroups?: HangulGroup[];
  combinationGuide?: CombinationGuide;
}

const GROUP_TITLES: Record<HangulGroup, string> = {
  'basic-consonants': '14 Basic Consonants (자음)',
  'basic-vowels': '10 Basic Vowels (모음)',
  'double-consonants': '5 Double Consonants (쌍자음)',
  'compound-vowels': '11 Compound Vowels (복합 모음)',
};

const MINI_CHO_INDICES = [0, 2, 3, 5, 6, 7, 9, 11, 12, 18];
const MINI_JUNG_INDICES = [0, 5, 20, 8, 13, 4, 18, 9];

export function LessonHangulSection({
  hangulGroups,
  combinationGuide,
}: LessonHangulSectionProps) {
  const letters = hangulGroups
    ? HANGUL_CHARS.filter((c) => hangulGroups.includes(c.group))
    : [];

  const [activeChar, setActiveChar] = useState(letters[0] ?? null);
  const [explored, setExplored] = useState<Record<string, boolean>>({});

  const [choIdx, setChoIdx] = useState(0);
  const [jungIdx, setJungIdx] = useState(0);
  const [jongOptionIdx, setJongOptionIdx] = useState(0);

  const selectedJong =
    combinationGuide?.allowBatchim && JONGSEONG_BASIC[jongOptionIdx]
      ? JONGSEONG_BASIC[jongOptionIdx]
      : JONGSEONG_BASIC[0];

  const composed = composeHangulSyllable(choIdx, jungIdx, selectedJong.index);
  const composedRom = `${CHOSEONG_LIST[choIdx].rom}${JUNGSEONG_LIST[jungIdx].rom}${selectedJong.rom}`;
  const exploredCount = Object.keys(explored).length;

  return (
    <div className="space-y-6">
      {/* Letterpress Hangul Deck */}
      {hangulGroups && letters.length > 0 && activeChar && (
        <div className="surface-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E6E3DC] pb-3.5">
            <div>
              <span className="text-[11px] font-mono font-semibold text-[#D94832]">STEP 01</span>
              <h3 className="text-base font-semibold text-[#141413]">
                {hangulGroups.map((g) => GROUP_TITLES[g]).join(' · ')}
              </h3>
            </div>
            <span className="text-xs font-mono text-[#64625D] tabular-nums">
              {exploredCount}/{letters.length} heard
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              {hangulGroups.map((grp) => {
                const grpChars = HANGUL_CHARS.filter((c) => c.group === grp);
                return (
                  <div key={grp} className="space-y-2">
                    {hangulGroups.length > 1 && (
                      <p className="text-xs font-medium text-[#64625D]">{GROUP_TITLES[grp]}</p>
                    )}
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                      {grpChars.map((item) => {
                        const isSelected = activeChar.char === item.char;
                        const wasTapped = Boolean(explored[item.char]);
                        return (
                          <button
                            key={item.char}
                            type="button"
                            onClick={() => {
                              setActiveChar(item);
                              setExplored((prev) => ({ ...prev, [item.char]: true }));
                              koreanAudio.speak(item.ttsChar);
                            }}
                            className={`relative rounded-lg border border-b-2 py-2.5 px-2 text-center transition active:translate-y-px cursor-pointer ${
                              isSelected
                                ? 'border-[#141413] bg-[#141413] text-white'
                                : wasTapped
                                  ? 'border-[#D8D4CC] bg-[#F9F8F6] text-[#141413] hover:border-[#141413]/40'
                                  : 'border-[#E6E3DC] bg-white text-[#141413] hover:border-[#141413]/40'
                            }`}
                          >
                            {wasTapped && !isSelected && (
                              <span className="absolute right-1.5 top-1.5 text-[#1D7A68]">
                                <Check size={10} strokeWidth={3} />
                              </span>
                            )}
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
                );
              })}
            </div>

            {/* Clean Side Inspector */}
            <div className="lg:col-span-5 lg:border-l lg:border-[#E6E3DC] lg:pl-6 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-medium text-[#64625D]">{activeChar.name}</span>
                    <div className="font-kr mt-1 text-5xl font-bold text-[#141413]">
                      {activeChar.char}
                    </div>
                  </div>
                  <AudioButton text={activeChar.ttsChar} size="sm" showSlowOption />
                </div>

                <dl className="mt-4 space-y-3 text-xs leading-relaxed">
                  <div>
                    <dt className="font-semibold text-[#141413]">Pronunciation</dt>
                    <dd className="mt-0.5 text-[#64625D]">{activeChar.soundGuide}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-[#141413]">Shape cue</dt>
                    <dd className="mt-0.5 text-[#64625D]">{activeChar.mnemonic}</dd>
                  </div>
                </dl>
              </div>

              <div className="flex items-center justify-between border-t border-[#E6E3DC] pt-3.5">
                <div>
                  <span className="text-[11px] text-[#94918A]">Example</span>
                  <p className="font-kr text-base font-bold text-[#141413]">
                    {activeChar.exampleKorean}{' '}
                    <span className="font-sans text-xs font-normal text-[#64625D]">
                      ({activeChar.exampleRomanization}) · {activeChar.exampleEnglish}
                    </span>
                  </p>
                </div>
                <AudioButton text={activeChar.exampleKorean} size="sm" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* How Letters Combine */}
      {combinationGuide && (
        <div className="surface-card p-5 sm:p-6 space-y-5">
          <div className="border-b border-[#E6E3DC] pb-3.5">
            <span className="text-[11px] font-mono font-semibold text-[#1D7A68]">STEP 02</span>
            <h3 className="text-base font-semibold text-[#141413]">{combinationGuide.title}</h3>
            <p className="mt-1 text-xs sm:text-sm text-[#64625D] leading-relaxed">
              {combinationGuide.description}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {combinationGuide.examples.map((ex) => (
              <div
                key={ex.result}
                className="flex items-center justify-between rounded-lg border border-[#E6E3DC] bg-[#F9F8F6] px-3.5 py-3"
              >
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {ex.parts.map((part, idx) => (
                      <span key={`${ex.result}-${idx}`} className="inline-flex items-center gap-1">
                        <span className="font-kr inline-flex h-7 w-7 items-center justify-center rounded border border-[#E6E3DC] bg-white text-sm font-bold text-[#141413]">
                          {part}
                        </span>
                        {idx < ex.parts.length - 1 && (
                          <Plus size={11} className="text-[#94918A]" />
                        )}
                      </span>
                    ))}
                    <span className="mx-1 text-xs text-[#94918A]">=</span>
                    <span className="font-kr text-xl font-bold text-[#D94832]">{ex.result}</span>
                    <span className="text-xs font-mono text-[#64625D]">({ex.romanization})</span>
                  </div>
                  {ex.meaning && (
                    <p className="mt-1.5 text-[11px] text-[#64625D]">{ex.meaning}</p>
                  )}
                </div>
                <AudioButton text={ex.result} size="sm" />
              </div>
            ))}
          </div>

          {/* Interactive Combiner */}
          {combinationGuide.showInteractiveCombiner && (
            <div className="border-t border-[#E6E3DC] pt-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-4 text-center rounded-xl border border-[#E6E3DC] bg-[#F9F8F6] p-5">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#64625D]">
                  Live Block
                </span>
                <div className="font-kr mt-2 text-6xl font-bold text-[#141413]">{composed}</div>
                <div className="mt-1 text-sm font-mono font-semibold text-[#D94832]">
                  {composedRom || 'a'}
                </div>
                <div className="mt-0.5 text-xs text-[#64625D]">
                  {CHOSEONG_LIST[choIdx].char} + {JUNGSEONG_LIST[jungIdx].char}
                  {selectedJong.index !== 0 ? ` + ${selectedJong.char}` : ''}
                </div>
                <button
                  type="button"
                  onClick={() => koreanAudio.speak(composed)}
                  className="mt-3.5 inline-flex items-center gap-1.5 rounded-lg bg-[#141413] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#2B2B29] cursor-pointer"
                >
                  <Volume2 size={13} /> Pronounce
                </button>
              </div>

              <div className="md:col-span-8 space-y-4">
                <div>
                  <p className="text-xs font-medium text-[#64625D]">1. Initial consonant</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {MINI_CHO_INDICES.map((idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setChoIdx(idx);
                          koreanAudio.speak(
                            composeHangulSyllable(idx, jungIdx, selectedJong.index)
                          );
                        }}
                        className={`font-kr h-9 w-9 rounded-lg border text-sm font-bold transition cursor-pointer ${
                          choIdx === idx
                            ? 'border-[#141413] bg-[#141413] text-white'
                            : 'border-[#E6E3DC] bg-white text-[#141413] hover:border-[#141413]/40'
                        }`}
                      >
                        {CHOSEONG_LIST[idx].char}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-[#64625D]">2. Vowel</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {MINI_JUNG_INDICES.map((idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setJungIdx(idx);
                          koreanAudio.speak(
                            composeHangulSyllable(choIdx, idx, selectedJong.index)
                          );
                        }}
                        className={`font-kr h-9 w-9 rounded-lg border text-sm font-bold transition cursor-pointer ${
                          jungIdx === idx
                            ? 'border-[#D94832] bg-[#D94832] text-white'
                            : 'border-[#E6E3DC] bg-white text-[#141413] hover:border-[#141413]/40'
                        }`}
                      >
                        {JUNGSEONG_LIST[idx].char}
                      </button>
                    ))}
                  </div>
                </div>

                {combinationGuide.allowBatchim && (
                  <div>
                    <p className="text-xs font-medium text-[#64625D]">
                      3. Optional bottom consonant (받침)
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {JONGSEONG_BASIC.map((j, idx) => (
                        <button
                          key={j.char}
                          type="button"
                          onClick={() => {
                            setJongOptionIdx(idx);
                            koreanAudio.speak(composeHangulSyllable(choIdx, jungIdx, j.index));
                          }}
                          className={`font-kr rounded-lg border px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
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
                )}
              </div>
            </div>
          )}

          {/* Rare 4-Letter Blocks Note */}
          {combinationGuide.allowBatchim && (
            <div className="border-t border-[#E6E3DC] pt-4 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-[#141413]">
                  Good to know: 4-letter blocks (rare)
                </span>
                <span className="text-[11px] text-[#94918A]">
                  95%+ of blocks use 2–3 letters
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#64625D]">
                Occasionally a block holds two consonants at the bottom (4 letters total). No need
                to memorize them now — just recognize them when you see words like:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex items-center justify-between rounded-lg border border-[#E6E3DC] bg-[#F9F8F6] px-3.5 py-2.5">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="font-kr font-semibold text-[#141413]">ㅇ+ㅓ+ㅂ+ㅅ</span>
                      <span className="text-[#94918A]">=</span>
                      <span className="font-kr text-base font-bold text-[#D94832]">없</span>
                      <span className="font-mono text-[#64625D]">(eop)</span>
                    </div>
                    <p className="font-kr text-[11px] text-[#64625D]">
                      없어요 · sold out / don&apos;t have
                    </p>
                  </div>
                  <AudioButton text="없어요" size="sm" />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-[#E6E3DC] bg-[#F9F8F6] px-3.5 py-2.5">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="font-kr font-semibold text-[#141413]">ㄷ+ㅏ+ㄹ+ㄱ</span>
                      <span className="text-[#94918A]">=</span>
                      <span className="font-kr text-base font-bold text-[#D94832]">닭</span>
                      <span className="font-mono text-[#64625D]">(dak)</span>
                    </div>
                    <p className="font-kr text-[11px] text-[#64625D]">
                      닭갈비 · spicy chicken BBQ
                    </p>
                  </div>
                  <AudioButton text="닭갈비" size="sm" />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
