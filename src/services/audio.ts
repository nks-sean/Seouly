export interface AudioStatus {
  supported: boolean;
  hasKoreanVoice: boolean;
  voiceName: string | null;
}

class KoreanAudioService {
  private voices: SpeechSynthesisVoice[] = [];
  private koreanVoice: SpeechSynthesisVoice | null = null;
  private audioCtx: AudioContext | null = null;
  private listeners: Set<() => void> = new Set();

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.loadVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => {
        this.loadVoices();
      });
    }
  }

  private loadVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const all = window.speechSynthesis.getVoices();
    this.voices = all;
    const koVoices = all.filter(
      (v) => v.lang.toLowerCase().startsWith('ko')
    );

    // Prefer higher-quality natural Korean voices when available
    const preferredOrder = [
      'google 한국의',
      'sunhi',
      'injoon',
      'yuna',
      'sora',
      'heami',
      'korean',
    ];

    this.koreanVoice =
      koVoices.sort((a, b) => {
        const aName = a.name.toLowerCase();
        const bName = b.name.toLowerCase();
        const aIdx = preferredOrder.findIndex((p) => aName.includes(p));
        const bIdx = preferredOrder.findIndex((p) => bName.includes(p));
        const aScore = aIdx === -1 ? 99 : aIdx;
        const bScore = bIdx === -1 ? 99 : bIdx;
        return aScore - bScore;
      })[0] ?? null;

    this.listeners.forEach((cb) => cb());
  }

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  getStatus(): AudioStatus {
    const supported =
      typeof window !== 'undefined' && 'speechSynthesis' in window;
    if (supported && this.voices.length === 0) {
      this.loadVoices();
    }
    return {
      supported,
      hasKoreanVoice: Boolean(this.koreanVoice),
      voiceName: this.koreanVoice?.name ?? null,
    };
  }

  speak(
    text: string,
    options: { slow?: boolean; onStart?: () => void; onEnd?: () => void; onError?: () => void } = {}
  ): boolean {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      options.onError?.();
      return false;
    }

    if (this.voices.length === 0) {
      this.loadVoices();
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'ko-KR';
      if (this.koreanVoice) {
        utterance.voice = this.koreanVoice;
      }
      utterance.rate = options.slow ? 0.66 : 0.92;
      utterance.pitch = 1.0;

      utterance.onstart = () => options.onStart?.();
      utterance.onend = () => options.onEnd?.();
      utterance.onerror = () => options.onError?.();

      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      options.onError?.();
      return false;
    }
  }

  stop() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  playFeedbackTone(type: 'correct' | 'incorrect' | 'complete', enabled = true) {
    if (!enabled || typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!this.audioCtx) {
        this.audioCtx = new AudioCtx();
      }
      const ctx = this.audioCtx;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const now = ctx.currentTime;
      const playNote = (freq: number, start: number, duration: number, gainPeak = 0.08) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + duration);
      };

      if (type === 'correct') {
        playNote(523.25, now, 0.14); // C5
        playNote(659.25, now + 0.09, 0.2); // E5
      } else if (type === 'incorrect') {
        playNote(280, now, 0.16, 0.06);
        playNote(235, now + 0.1, 0.18, 0.06);
      } else if (type === 'complete') {
        playNote(523.25, now, 0.14);
        playNote(659.25, now + 0.1, 0.14);
        playNote(783.99, now + 0.2, 0.28);
      }
    } catch {
      // Ignore Web Audio errors on restricted devices
    }
  }
}

export const koreanAudio = new KoreanAudioService();
