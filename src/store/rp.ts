import { formatPPUAsCurrency } from '../engine/marketEngine.ts';
import { useGameStore } from './gameStore.ts';

/** Semua "x PPU" di teks layar ditampilkan sebagai mata uang permainan. */
export function rp(text: string): string {
  const currency = useGameStore.getState().game?.currency;
  return currency ? text.replace(/(\d+(?:\.\d+)?) PPU/g, (_, n) => formatPPUAsCurrency(Number(n), currency)) : text;
}
