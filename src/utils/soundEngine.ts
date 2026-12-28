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
const MUSIC_BOOST = 3;
const VOLUME_KEY = 'jejak_masa_music_volume';

function readVolume(): number {
  try {
    const v = Number(window.localStorage.getItem(VOLUME_KEY) ?? 1);
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.8;
  } catch {
    return 0.8;
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private music: ReturnType<typeof setInterval> | null = null;
  private root = 262;
  private beat = 0;
  private bus: GainNode | null = null;
  private volume = readVolume();

  /** Nada dasar mengikuti era; sedikit turun saat krisis (tetap terdengar di speaker HP). */
  public setMood(year: number, crisis: boolean): void {
    const era = year < 1980 ? 262 : year < 2000 ? 294 : year < 2027 ? 330 : 349;
    this.root = crisis ? era * 0.85 : era;
  }

  public unlock(): void {
    const ctx = this.getContext();
    if (ctx?.state === 'suspended') void ctx.resume().catch(() => {});
    this.startMusic();
  }

  public isPlaying(): boolean {
    return !this.muted && this.volume > 0 && this.music !== null && this.ctx?.state === 'running';
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(v: number): void {
    this.volume = v;
    if (this.bus) this.bus.gain.value = v * MUSIC_BOOST;
    try {
      window.localStorage.setItem(VOLUME_KEY, String(v));
    } catch {
      // abaikan
    }
  }

  private pluck(freq: number, at: number, peak: number, length: number, type: OscillatorType = 'sine'): void {
    if (!this.ctx || !this.bus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(peak, at + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(this.bus);
    osc.start(at);
    osc.stop(at + length);
  }

  /** Loop kalimba + pad bertangga nada pentatonis. */
  public startMusic(): void {
    if (this.music || this.muted) return;
    const step = () => {
      const ctx = this.getContext();
      if (!ctx || ctx.state !== 'running') return;
      if (!this.bus) {
        this.bus = ctx.createGain();
        this.bus.gain.value = this.volume * MUSIC_BOOST;
        // Limiter mencegah suara pecah setelah dikuatkan.
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -6;
        limiter.ratio.value = 12;
        this.bus.connect(limiter).connect(ctx.destination);
      }
      const scale = [0, 2, 4, 7, 9, 12, 14];
      const phrase = [[0, 2, 3, 2], [4, 3, 2, 1], [2, 3, 5, 4], [3, 1, 2, 0]][this.beat++ % 4];
      const t = ctx.currentTime + 0.05;
      phrase.forEach((n, i) => {
        const f = this.root * 2 ** (scale[n] / 12);
        this.pluck(f, t + i * 0.8, 0.22, 1.6);
        this.pluck(f * 3, t + i * 0.8, 0.03, 0.35);
      });
      this.pluck(this.root, t, 0.09, 3.4, 'triangle');
      this.pluck(this.root * 1.5, t, 0.05, 3.4, 'triangle');
    };
    this.music = setInterval(step, 3200);
    step();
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
