export type SoundCue =
  | 'tap'
  | 'card'
  | 'stamp'
  | 'coin'
  | 'year'
  | 'happy'
  | 'crisis'
  | 'secret'
  | 'open'
  | 'close'
  | 'bad'
  | 'birth'
  | 'decade';

const MUTE_KEY = 'jejak_masa_audio_muted';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private music: ReturnType<typeof setInterval> | null = null;
  private root = 220;
  private beat = 0;

  /** Musik ambient prosedural: nada dasar mengikuti era, lebih rendah saat krisis. */
  public setMood(year: number, crisis: boolean): void {
    const era = year < 1980 ? 196 : year < 2000 ? 220 : year < 2027 ? 247 : 277;
    this.root = crisis ? era * 0.75 : era;
  }

  public startMusic(): void {
    if (this.music || this.muted) return;
    const step = () => {
      const ctx = this.getContext();
      if (!ctx) return;
      const ratio = [1, 1.25, 1.5, 1.125][this.beat++ % 4];
      for (const mult of [0.5, 1]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        osc.frequency.value = this.root * ratio * mult;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.016, now + 1.5);
        gain.gain.linearRampToValueAtTime(0.0001, now + 4);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 4);
      }
    };
    step();
    this.music = setInterval(step, 3500);
  }

  private stopMusic(): void {
    if (this.music) clearInterval(this.music);
    this.music = null;
  }

  public setHidden(hidden: boolean): void {
    if (hidden) {
      this.stopMusic();
      void this.ctx?.suspend();
    } else this.startMusic();
  }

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
    if (next) {
      this.stopMusic();
      void this.ctx?.suspend();
    } else this.startMusic();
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
      case 'open':
        tone(330, 520, 0.1, 'sine', 0.04);
        break;
      case 'close':
        tone(520, 330, 0.1, 'sine', 0.04);
        break;
      case 'bad':
        tone(247, 165, 0.25, 'triangle', 0.06);
        break;
      case 'birth':
      case 'decade':
        [523, 659, 784, 1047].forEach((f, n) => tone(f, f, 0.3, 'sine', 0.045, n * (cue === 'birth' ? 0.16 : 0.08)));
        break;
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
