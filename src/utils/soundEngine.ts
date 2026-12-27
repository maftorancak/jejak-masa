export type SoundCue =
  | 'tap'
  | 'card'
  | 'stamp'
  | 'coin'
  | 'year'
  | 'happy'
  | 'crisis'
  | 'secret';

const MUTE_KEY = 'jejak_masa_audio_muted';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        this.muted = window.localStorage.getItem(MUTE_KEY) === '1';
      }
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(MUTE_KEY, next ? '1' : '0');
      }
    } catch {
      // Abaikan jika storage penuh/diblokir
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public play(cue: SoundCue): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const tone = (
      freq: number,
      endFreq: number,
      duration: number,
      type: OscillatorType,
      gainPeak: number,
      offset = 0,
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + offset + duration);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(gainPeak, now + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + duration + 0.02);
    };

    switch (cue) {
      case 'tap':
        tone(520, 380, 0.05, 'triangle', 0.04);
        break;
      case 'card':
        tone(290, 440, 0.08, 'sine', 0.045);
        break;
      case 'stamp':
        tone(145, 58, 0.13, 'triangle', 0.11);
        tone(240, 120, 0.06, 'square', 0.025, 0.01);
        break;
      case 'coin':
        tone(880, 880, 0.09, 'sine', 0.055);
        tone(1174, 1174, 0.16, 'sine', 0.05, 0.07);
        break;
      case 'year':
        tone(392, 392, 0.12, 'triangle', 0.05);
        tone(523.25, 523.25, 0.18, 'triangle', 0.055, 0.08);
        break;
      case 'happy':
        tone(523.25, 523.25, 0.12, 'sine', 0.045);
        tone(659.25, 659.25, 0.14, 'sine', 0.045, 0.06);
        tone(783.99, 783.99, 0.2, 'sine', 0.05, 0.12);
        break;
      case 'crisis':
        tone(220, 155, 0.24, 'sawtooth', 0.04);
        tone(185, 130, 0.28, 'triangle', 0.045, 0.1);
        break;
      case 'secret':
        tone(311, 293, 0.16, 'sine', 0.045);
        tone(415, 392, 0.22, 'triangle', 0.035, 0.11);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
