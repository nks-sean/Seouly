// Procedural Web Audio API synthesizer + upbeat arcade BGM for Seouly Games
// Zero external audio assets — crisp SFX, directional move sounds, and dual BGM tracks.

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]; // C5 D5 E5 G5 A5 C6

// Upbeat 16-step Seoul Metro synth-pop melody & bass (Subway Run)
const SUBWAY_MELODY = [
  523.25, 0, 659.25, 783.99, 880.0, 0, 783.99, 659.25,
  587.33, 0, 659.25, 783.99, 1046.5, 0, 880.0, 783.99,
];
const SUBWAY_BASS = [
  130.81, 0, 130.81, 196.0, 164.81, 0, 164.81, 196.0,
  146.83, 0, 146.83, 220.0, 196.0, 0, 196.0, 164.81,
];

// Cozy 16-step Midnight Night-Market pentatonic groove (Pocha Rush)
const POCHA_MELODY = [
  392.0, 523.25, 0, 587.33, 659.25, 0, 587.33, 523.25,
  440.0, 523.25, 0, 659.25, 783.99, 0, 659.25, 587.33,
];
const POCHA_BASS = [
  130.81, 0, 196.0, 0, 164.81, 0, 196.0, 0,
  146.83, 0, 220.0, 0, 196.0, 0, 164.81, 0,
];

export type BgmTrack = 'subway' | 'pocha';

class PochaAudioSynth {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private bgmTrack: BgmTrack | null = null;
  private bgmStep = 0;
  private bgmTurbo = false;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  /** Crisp directional lane-switch / character dash SFX */
  playMove(direction: 'left' | 'right', enabled: boolean) {
    if (!enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';

      if (direction === 'left') {
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(480, now + 0.065);
      } else {
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(560, now + 0.065);
      }

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.075, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch {
      // Ignore restricted Web Audio errors
    }
  }

  playLevelUp(enabled: boolean) {
    if (!enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const start = now + i * 0.07;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.085, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.25);
      });
    } catch {
      // Ignore
    }
  }

  playSizzle(enabled: boolean) {
    if (!enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const duration = 0.09;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 3200;
      filter.Q.value = 1.2;

      const gain = ctx.createGain();
      gain.gain.value = 0.06;

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch {
      // Ignore
    }
  }

  playCatch(combo: number, enabled: boolean) {
    if (!enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;
    this.playSizzle(true);

    try {
      const now = ctx.currentTime;
      const freq = PENTATONIC_HZ[combo % PENTATONIC_HZ.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.09, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    } catch {
      // Ignore
    }
  }

  playFuse(enabled: boolean) {
    if (!enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      [659.25, 987.77].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.045);
        gain.gain.setValueAtTime(0.001, now + i * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.09, now + i * 0.045 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.045);
        osc.stop(now + i * 0.045 + 0.19);
      });
    } catch {
      // Ignore
    }
  }

  playServe(isVip: boolean, enabled: boolean) {
    if (!enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const notes = isVip ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.055;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.1, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.24);
      });
    } catch {
      // Ignore
    }
  }

  playFlip(enabled: boolean) {
    if (!enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(460, now + 0.09);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    } catch {
      // Ignore
    }
  }

  playBurn(enabled: boolean) {
    if (!enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.linearRampToValueAtTime(115, now + 0.22);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch {
      // Ignore
    }
  }

  // ================= PROCEDURAL ARCADE BGM =================
  startBgm(track: BgmTrack, enabled: boolean, turbo = false) {
    this.stopBgm();
    if (!enabled) return;
    this.bgmTrack = track;
    this.bgmTurbo = turbo;
    this.bgmStep = 0;

    const stepMs = track === 'subway' ? (turbo ? 195 : 225) : turbo ? 210 : 245;

    this.bgmTimer = window.setInterval(() => {
      const ctx = this.getContext();
      if (!ctx || !this.bgmTrack) return;

      try {
        const now = ctx.currentTime;
        const step = this.bgmStep % 16;
        this.bgmStep++;

        const melody = this.bgmTrack === 'subway' ? SUBWAY_MELODY : POCHA_MELODY;
        const bass = this.bgmTrack === 'subway' ? SUBWAY_BASS : POCHA_BASS;
        const pitchMult = this.bgmTurbo ? 1.122 : 1; // +2 semitones energy lift in Turbo/Fever

        // Lead voice (soft bright chime/synth)
        const mFreq = melody[step];
        if (mFreq > 0) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = this.bgmTrack === 'subway' ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(mFreq * pitchMult, now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(0.032, now + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.17);
        }

        // Bass voice (warm foundation)
        const bFreq = bass[step];
        if (bFreq > 0) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(bFreq * pitchMult, now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.exponentialRampToValueAtTime(0.038, now + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.18);
        }

        // Crisp hi-hat / shaker pulse on off-beats
        if (step % 2 === 1) {
          const dur = 0.025;
          const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < data.length; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.35));
          }
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.value = 6500;
          const nGain = ctx.createGain();
          nGain.gain.value = this.bgmTurbo ? 0.024 : 0.014;
          src.connect(hp);
          hp.connect(nGain);
          nGain.connect(ctx.destination);
          src.start(now);
        }
      } catch {
        // Ignore
      }
    }, stepMs);
  }

  setBgmTurbo(turbo: boolean, enabled: boolean) {
    if (!this.bgmTrack || this.bgmTurbo === turbo) return;
    this.startBgm(this.bgmTrack, enabled, turbo);
  }

  stopBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.bgmTrack = null;
    this.bgmTurbo = false;
  }

  // Keep Fever aliases mapped cleanly to Pocha BGM turbo mode
  startFeverLoop(enabled: boolean) {
    this.startBgm('pocha', enabled, true);
  }

  stopFeverLoop() {
    if (this.bgmTrack === 'pocha') {
      this.startBgm('pocha', true, false);
    }
  }
}

export const pochaAudio = new PochaAudioSynth();
