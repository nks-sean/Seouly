import { useEffect } from 'react';
import { X } from 'lucide-react';
import { AudioButton } from './AudioButton';

interface ShowLocalModalProps {
  korean: string;
  romanization: string;
  english: string;
  usage?: string;
  onClose: () => void;
}

export function ShowLocalModal({
  korean,
  romanization,
  english,
  usage,
  onClose,
}: ShowLocalModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/75 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Show phrase to a local"
    >
      <div
        className="relative w-full max-w-xl rounded-2xl border border-[#E6E3DC] bg-white p-7 sm:p-10 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6E3DC] bg-[#F9F8F6] text-[#141413] hover:border-[#141413] cursor-pointer"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <p className="text-[11px] font-mono uppercase tracking-widest text-[#64625D]">
          Show to Local · 한국어
        </p>

        <p className="font-kr mt-6 text-4xl sm:text-5xl font-bold leading-snug text-[#141413] break-keep">
          {korean}
        </p>

        <p className="mt-3 text-base font-mono text-[#D94832]">{romanization}</p>

        <div className="my-6 h-px bg-[#E6E3DC]" />

        <p className="text-lg font-semibold text-[#141413]">{english}</p>
        {usage && <p className="mt-1.5 text-xs text-[#64625D]">{usage}</p>}

        <div className="mt-7 flex justify-center">
          <AudioButton text={korean} size="lg" showSlowOption label="Play Korean" />
        </div>
      </div>
    </div>
  );
}
