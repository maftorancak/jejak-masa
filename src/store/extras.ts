import { relationCard } from './relations.ts';
import { needsPath } from './path.ts';
import type { Character, GameState } from '../types/index.ts';
import { flushSave, useGameStore } from './gameStore.ts';
import type { GameUIMeta } from './uiHelpers.ts';
import { needsKtp } from './ktp.ts';

const cap = (n: number) => Math.min(100, Math.max(0, n));

export function tasksFor(c: Character): string[] {
  if (c.career && !c.career.isRetired) {
    const t = `${c.career.careerId} ${c.career.title}`;
    if (/kurir|ojek|courier|driver/i.test(t)) return ['Antar paket tepat waktu', 'Rawat kendaraan', 'Kejar target harian'];
    if (/gov|pegawai|admin|staf/i.test(t)) return ['Layani antrean warga', 'Rapikan arsip', 'Susun laporan'];
    if (/tech|program|insinyur|engineer/i.test(t)) return ['Perbaiki gangguan', 'Rilis pekerjaan', 'Pelajari alat baru'];
    if (/med|dokter|perawat|health/i.test(t)) return ['Periksa pasien', 'Jaga malam', 'Baca jurnal'];
    return ['Selesaikan target', 'Rapat tim', 'Asah keahlian'];
  }
  if (!c.education.isEnrolled) return [];
  if (/sastra|bahasa/i.test(c.education.major ?? '')) return ['Kumpulkan esai', 'Baca buku wajib', 'Persiapan ujian'];
  return ['Kerjakan tugas', 'Belajar kelompok', 'Persiapan ujian'];
}

/** Task wajib tahun ini. Karakter wafat tidak pernah menahan tombol. */
export function pendingRequired(game: GameState, meta: GameUIMeta): string[] {
  return game.dynasty.activeCharacterIds.flatMap((id) => {
    const c = game.characters[id];
    if (!c?.isAlive || c.underworld.isInPrison) return [];
    const list: string[] = [];
    if (needsKtp(c)) list.push(`${c.firstName}: Urus KTP`);
    if (needsPath(c) && !meta.quickActionsUsed[id]?.includes('path:tunda')) list.push(`${c.firstName}: Pilih jalan hidup`);
    if (!meta.quickActionsUsed[id]?.includes('rel:done') && relationCard(c, game)) list.push(`${c.firstName}: Kabar hati dan keluarga`);
    const task = tasksFor(c)[0];
    if (task && !meta.quickActionsUsed[id]?.includes(`task:${task}`)) list.push(`${c.firstName}: ${task} (tab Karir)`);
    return list;
  });
}

function save(c: Character, notice: string) {
  const g = useGameStore.getState().game!;
  useGameStore.setState({ game: { ...g, characters: { ...g.characters, [c.id]: c } }, lastNotice: notice });
  flushSave();
}

export function doTask(id: string, task: string) {
  const { game, uiMeta } = useGameStore.getState();
  const c = game?.characters[id];
  if (!c || !tasksFor(c).includes(task)) return;
  const used = uiMeta.quickActionsUsed[id] ?? [];
  const key = `task:${task}`;
  if (used.includes(key)) {
    useGameStore.setState({ lastNotice: 'Task sudah dikerjakan tahun ini.' });
    return;
  }
  useGameStore.setState({ uiMeta: { ...uiMeta, quickActionsUsed: { ...uiMeta.quickActionsUsed, [id]: [...used, key] } } });
  const next = c.career && !c.career.isRetired
    ? { ...c, career: { ...c.career, performance: cap(c.career.performance + 6) } }
    : { ...c, education: { ...c.education, gpa: Math.min(4, c.education.gpa + 0.05) } };
  save(next, `${task} selesai.`);
}

// [label, narasi, reputasi, bahagia, porsi harta yang hilang]
export const BREAKUPS = {
  baik: ['Putus baik-baik', 'Kalian bicara jujur lalu berpisah dengan tenang.', 0, -8, 0],
  selingkuh: ['Selingkuh', 'Rahasiamu terbongkar. Kepercayaan runtuh dan orang-orang membicarakanmu.', -15, -12, 0],
  amarah: ['Meluapkan amarah', 'Pertengkaran meledak di depan tetangga. Banyak yang menjauh.', -20, -15, 0],
} as const;
export const DIVORCES = {
  pengadilan: ['Cerai di pengadilan', 'Hakim mengesahkan perceraian, membagi harta, dan mengatur pengasuhan.', -3, -12, 0.4],
  sepihak: ['Pergi tanpa pengadilan', 'Kamu pindah diam-diam. Keluarga besar marah dan tuntutan mengancam.', -18, -15, 0.1],
} as const;

export function endRelationship(id: string, partnerId: string, way: keyof typeof BREAKUPS | keyof typeof DIVORCES) {
  const [, story, rep, happy, share] = { ...BREAKUPS, ...DIVORCES }[way];
  useGameStore.getState().divorceOrReconcile(id, partnerId, 'divorce');
  const c = useGameStore.getState().game?.characters[id];
  if (!c) return;
  save({ ...c, personalCashPPU: c.personalCashPPU - Math.max(0, c.personalCashPPU) * share,
    stats: { ...c.stats, reputation: cap(c.stats.reputation + rep), happiness: cap(c.stats.happiness + happy) } }, story);
}
