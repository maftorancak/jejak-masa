/**
 * PRNG deterministik berbasis Mulberry32 dengan cursor serializable
 * sehingga seluruh timeline & hasil save/load 100% dapat direproduksi.
 */
export class DeterministicRNG {
  private readonly seed: number;
  private cursor: number;

  constructor(seed: number, initialCursor = 0) {
    this.seed = seed >>> 0;
    this.cursor = initialCursor >>> 0;
  }

  public getCursor(): number {
    return this.cursor;
  }

  /** Menghasilkan angka acak float pada rentang [0, 1). */
  public next(): number {
    this.cursor = (this.cursor + 1) >>> 0;
    let t = (this.seed + Math.imul(this.cursor, 0x6d2b79f5)) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Menghasilkan bilangan bulat pada rentang inklusif [min, max]. */
  public int(min: number, max: number): number {
    const lo = Math.ceil(Math.min(min, max));
    const hi = Math.floor(Math.max(min, max));
    return lo + Math.floor(this.next() * (hi - lo + 1));
  }

  /** Menghasilkan angka float pada rentang [min, max). */
  public float(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /** Pendekatan distribusi normal (Box-Muller clamped ke [-3, 3]). */
  public normal(mean = 0, stdDev = 1): number {
    const u1 = Math.max(1e-7, this.next());
    const u2 = this.next();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const clampedZ = clamp(z, -3, 3);
    return mean + clampedZ * stdDev;
  }

  /** True dengan probabilitas p (0..1). */
  public chance(probability: number): boolean {
    if (probability <= 0) return false;
    if (probability >= 1) return true;
    return this.next() < probability;
  }

  /** Mengambil 1 elemen acak dari array tidak kosong. */
  public pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error('Cannot pick from an empty array.');
    }
    return items[Math.floor(this.next() * items.length)];
  }

  /** Membuat ID pendek deterministik berawalan prefix. */
  public id(prefix: string): string {
    const a = Math.floor(this.next() * 0xffffffff).toString(36).padStart(7, '0');
    const b = this.cursor.toString(36);
    return `${prefix}_${a}_${b}`;
  }
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function roundTo(value: number, decimals: number): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/** Hash FNV-1a 32-bit menjadi string heksadesimal 8 karakter. */
export function hashString(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function mixSeed(baseSeed: number, salt: number): number {
  let h = (baseSeed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
