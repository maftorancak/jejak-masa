import type { Character } from '../types/index.ts';

export interface Activity {
  id: string; label: string; hint: string; minAge: number; cost: number;
  health: number; happiness: number; smarts: number; stress: number; rep: number;
  risk?: { chance: number; payout: number };
}

const act = (id: string, label: string, minAge: number, cost: number, health: number, happiness: number, smarts: number, stress: number): Activity => ({
  id, label, minAge, cost, health, happiness, smarts, stress, rep: id === 'relawan' ? 3 : 0,
  hint: cost ? `Biaya ${cost} PPU` : 'Gratis',
});

export const ACTIVITIES: Activity[] = [
  act('olahraga', 'Olahraga Ringan', 3, 0, 6, 3, 0, -4),
  act('belajar', 'Belajar Mandiri', 6, 0, 0, 1, 4, 2),
  act('ngobrol', 'Silahturahmi Keluarga', 0, 0, 0, 5, 0, -3),
  act('istirahat', 'Istirahat / Meditasi', 0, 0, 3, 3, 0, -7),
  act('riset', 'Riset Pasar & Berita', 15, 0, 0, 0, 3, 1),
  act('bermain', 'Bermain', 0, 0, 2, 6, 1, -3),
  act('baca', 'Membaca Buku', 5, 0.01, 0, 2, 4, -2),
  act('gambar', 'Menggambar', 3, 0.01, 0, 4, 2, -3),
  act('musik', 'Latihan Musik', 6, 0.03, 0, 5, 2, -3),
  act('masak', 'Memasak', 10, 0.03, 2, 3, 1, -2),
  act('kebun', 'Berkebun', 7, 0.01, 2, 3, 1, -4),
  act('pancing', 'Memancing', 9, 0.03, 1, 4, 0, -6),
  act('renang', 'Berenang', 5, 0.04, 5, 4, 0, -4),
  act('silat', 'Latihan Pencak Silat', 7, 0.03, 5, 2, 0, -2),
  act('tari', 'Tari Tradisional', 5, 0.02, 3, 5, 1, -3),
  act('game', 'Main Game', 7, 0.02, -2, 6, 0, -4),
  act('relawan', 'Kerja Bakti / Relawan', 12, 0, 0, 4, 0, 1),
  act('pengajian', 'Kegiatan Rohani', 5, 0, 0, 4, 1, -5),
  act('jalan', 'Jalan-jalan', 5, 0.15, 1, 8, 1, -8),
  act('dokter', 'Periksa Kesehatan', 0, 0.1, 7, 0, 0, -1),
  { ...act('jualan', 'Jualan Kecil-kecilan', 12, 0.1, 0, 0, 1, 3), risk: { chance: 0.6, payout: 0.22 }, hint: 'Modal 0.1 PPU, bisa untung / rugi' },
  { ...act('tani', 'Tanam Cabai', 17, 0.3, 0, 0, 1, 3), risk: { chance: 0.55, payout: 0.75 }, hint: 'Modal 0.3 PPU, bisa untung / rugi' },
  { ...act('ternak', 'Ternak Lele', 17, 0.5, 0, 0, 1, 3), risk: { chance: 0.6, payout: 1.1 }, hint: 'Modal 0.5 PPU, bisa untung / rugi' },
  { ...act('saham', 'Coba Saham', 17, 0.5, 0, 0, 1, 3), risk: { chance: 0.45, payout: 1.15 }, hint: 'Modal 0.5 PPU, bisa untung / rugi' },
];

const round = (n: number) => Math.round(n * 1000) / 1000;

/** Balita tidak memegang uang; anak sekolah dapat uang saku; dewasa gaji dikurangi biaya hidup. */
export function applyMonthlyMoney(c: Character): Character {
  if (!c.isAlive || c.age < 7) return c;
  if (c.age < 17) return { ...c, personalCashPPU: round(c.personalCashPPU + 0.02) };
  const working = c.career && !c.career.isRetired && !c.underworld.isInPrison;
  const net = ((working ? c.career!.annualSalaryPPU : 0) - c.annualLivingExpensePPU) / 12;
  const cash = c.personalCashPPU + net;
  // Kekurangan tidak hilang begitu saja: menjadi utang.
  return { ...c, personalCashPPU: round(Math.max(0, cash)), personalDebtPPU: round(c.personalDebtPPU + Math.max(0, -cash)) };
}
