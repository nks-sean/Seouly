import { useMemo, useState } from 'react';
import { Bookmark, Maximize2, Search, WifiOff, Check } from 'lucide-react';
import { PHRASE_CATEGORIES, PHRASEBOOK } from '../data/phrasebook';
import type { PhraseCategory, PhraseItem } from '../types/seouly';
import { AudioButton } from '../components/AudioButton';
import { ShowLocalModal } from '../components/ShowLocalModal';

interface PhrasebookPageProps {
  favorites: string[];
  isOnline: boolean;
  offlineSyncCount: number;
  onToggleFavorite: (id: string) => void;
}

export function PhrasebookPage({
  favorites,
  isOnline,
  offlineSyncCount,
  onToggleFavorite,
}: PhrasebookPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<PhraseCategory | 'all' | 'favorites'>(
    'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [modalPhrase, setModalPhrase] = useState<PhraseItem | null>(null);

  const filteredPhrases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PHRASEBOOK.filter((p) => {
      if (selectedCategory === 'favorites' && !favorites.includes(p.id)) return false;
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'favorites' &&
        p.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.korean.toLowerCase().includes(q) ||
        p.romanization.toLowerCase().includes(q) ||
        p.english.toLowerCase().includes(q) ||
        p.usage.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery, favorites]);

  const savedPhraseCount = PHRASEBOOK.filter((p) => favorites.includes(p.id)).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#E6E3DC] pb-3.5">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#141413]">
            Travel Phrasebook
          </h1>
          <p className="mt-1 text-sm text-[#64625D]">
            {PHRASEBOOK.length} polite expressions for Korea. Tap expand to show large Hangul to
            locals.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64625D] shrink-0">
          {isOnline ? (
            <Check size={14} className="text-[#1D7A68]" />
          ) : (
            <WifiOff size={14} className="text-[#D94832]" />
          )}
          <span>
            {isOnline
              ? `Offline copy ready (${offlineSyncCount || PHRASEBOOK.length})`
              : 'Offline mode · Local copy active'}
          </span>
        </span>
      </div>

      {/* Search */}
      <div className="relative">
        <Search
          size={16}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94918A]"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search English, Korean, or romanisation (e.g. water, taxi, 얼마, hotel)..."
          className="w-full rounded-xl border border-[#E6E3DC] bg-white py-3 pl-10 pr-4 text-sm text-[#141413] outline-none focus:border-[#141413]"
        />
      </div>

      {/* Category Filter Strip */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
            selectedCategory === 'all'
              ? 'border-[#141413] bg-[#141413] text-white'
              : 'border-[#E6E3DC] bg-white text-[#64625D] hover:text-[#141413]'
          }`}
        >
          All ({PHRASEBOOK.length})
        </button>

        <button
          type="button"
          onClick={() => setSelectedCategory('favorites')}
          className={`shrink-0 inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
            selectedCategory === 'favorites'
              ? 'border-[#D94832] bg-[#D94832] text-white'
              : 'border-[#E6E3DC] bg-white text-[#64625D] hover:text-[#141413]'
          }`}
        >
          <Bookmark size={12} fill="currentColor" />
          <span>Saved ({savedPhraseCount})</span>
        </button>

        {PHRASE_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              selectedCategory === cat.id
                ? 'border-[#141413] bg-[#141413] text-white'
                : 'border-[#E6E3DC] bg-white text-[#64625D] hover:text-[#141413]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Phrase Grid */}
      {filteredPhrases.length === 0 ? (
        <div className="surface-card p-10 text-center">
          <p className="text-sm font-semibold text-[#141413]">No matching phrases found.</p>
          <p className="mt-1 text-xs text-[#64625D]">
            {selectedCategory === 'favorites'
              ? 'Bookmark any phrase to pin it here for quick offline access.'
              : 'Try another search term or switch back to All.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredPhrases.map((phrase) => {
            const isFav = favorites.includes(phrase.id);
            return (
              <div
                key={phrase.id}
                className="surface-card p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-[#94918A]">
                      {phrase.category} · {phrase.formality}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setModalPhrase(phrase)}
                        title="Show large Korean card to a local"
                        aria-label="Show large Korean card"
                        className="rounded-md p-1.5 text-[#64625D] hover:bg-[#F2F0EB] hover:text-[#141413] cursor-pointer"
                      >
                        <Maximize2 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(phrase.id)}
                        aria-label={isFav ? 'Remove favourite' : 'Save favourite'}
                        className={`rounded-md p-1.5 transition cursor-pointer ${
                          isFav
                            ? 'text-[#D94832]'
                            : 'text-[#94918A] hover:text-[#141413]'
                        }`}
                      >
                        <Bookmark size={15} fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </div>

                  <p className="font-kr mt-2 text-2xl font-bold text-[#141413] leading-snug">
                    {phrase.korean}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-[#D94832]">{phrase.romanization}</p>
                  <p className="mt-2 text-sm font-semibold text-[#141413]">{phrase.english}</p>
                  <p className="mt-1 text-xs text-[#64625D] leading-relaxed">{phrase.usage}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E6E3DC] flex items-center justify-between">
                  <AudioButton text={phrase.korean} size="sm" showSlowOption label="Play" />
                  <button
                    type="button"
                    onClick={() => setModalPhrase(phrase)}
                    className="text-xs font-medium text-[#64625D] hover:text-[#141413] cursor-pointer"
                  >
                    Show local →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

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
