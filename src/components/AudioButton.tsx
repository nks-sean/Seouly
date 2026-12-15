import { useEffect, useState } from 'react';
import { Volume2, Snail, VolumeX } from 'lucide-react';
import { koreanAudio } from '../services/audio';

interface AudioButtonProps {
  text: string;
  size?: 'sm' | 'md' | 'lg';
  showSlowOption?: boolean;
  label?: string;
  className?: string;
}

export function AudioButton({
  text,
  size = 'md',
  showSlowOption = false,
  label,
  className = '',
}: AudioButtonProps) {
  const [playingMode, setPlayingMode] = useState<'normal' | 'slow' | null>(null);
  const [audioStatus, setAudioStatus] = useState(() => koreanAudio.getStatus());

  useEffect(() => {
    return koreanAudio.subscribe(() => {
      setAudioStatus(koreanAudio.getStatus());
    });
  }, []);

  const handlePlay = (slow: boolean) => {
    if (!audioStatus.supported) return;
    setPlayingMode(slow ? 'slow' : 'normal');
    koreanAudio.speak(text, {
      slow,
      onEnd: () => setPlayingMode(null),
      onError: () => setPlayingMode(null),
    });
  };

  const sizeClasses = {
    sm: 'h-8 px-2.5 text-xs gap-1.5',
    md: 'h-9 px-3 text-xs gap-1.5',
    lg: 'h-11 px-4 text-sm gap-2',
  }[size];

  const iconSize = size === 'sm' ? 14 : size === 'md' ? 15 : 17;

  if (!audioStatus.supported) {
    return (
      <span
        className={`inline-flex items-center rounded-lg border border-[#E6E3DC] bg-[#F2F0EB] text-[#64625D] ${sizeClasses} ${className}`}
        title="Speech synthesis is not supported in this browser. Use the romanisation guide."
      >
        <VolumeX size={iconSize} />
        <span>Audio N/A</span>
      </span>
    );
  }

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handlePlay(false);
        }}
        className={`inline-flex items-center justify-center rounded-lg border font-medium transition active:translate-y-px cursor-pointer ${sizeClasses} ${
          playingMode === 'normal'
            ? 'border-[#D94832] bg-[#D94832] text-white'
            : 'border-[#E6E3DC] bg-white text-[#141413] hover:border-[#141413]/40 hover:bg-[#F9F8F6]'
        }`}
        aria-label={`Listen to ${text}`}
        title={
          audioStatus.hasKoreanVoice
            ? `Korean voice: ${audioStatus.voiceName}`
            : 'Playing via system speech synthesis'
        }
      >
        <Volume2 size={iconSize} />
        {label && <span>{label}</span>}
      </button>

      {showSlowOption && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handlePlay(true);
          }}
          className={`inline-flex items-center justify-center rounded-lg border font-medium transition active:translate-y-px cursor-pointer ${sizeClasses} ${
            playingMode === 'slow'
              ? 'border-[#141413] bg-[#141413] text-white'
              : 'border-[#E6E3DC] bg-[#F9F8F6] text-[#64625D] hover:border-[#141413]/30 hover:text-[#141413]'
          }`}
          aria-label={`Listen slowly to ${text}`}
          title="Play slower for pronunciation practice"
        >
          <Snail size={iconSize} />
          <span className="hidden sm:inline">0.65×</span>
        </button>
      )}
    </div>
  );
}
