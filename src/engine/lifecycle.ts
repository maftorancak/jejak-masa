import type { Character, EducationLevel } from '../types/index.ts';

export interface Moment { characterId: string; title: string; text: string; tone: 'open' | 'good' | 'bad' | 'big' }
export interface LifeSnapshot { job: string; children: number; spouses: number }

const NAMES: Partial<Record<EducationLevel, string>> = { elementary: 'SD', junior_high: 'SMP', high_school: 'SMA', vocational_hs: 'SMK', diploma_d3: 'D3', bachelor_s1: 'S1', master_s2: 'S2', doctorate_s3: 'S3' };
const YEARS: Partial<Record<EducationLevel, number>> = { diploma_d3: 3, bachelor_s1: 4, master_s2: 2, doctorate_s3: 3 };

export const snapshotOf = (c: Character): LifeSnapshot => ({
  job: c.career && !c.career.isRetired ? c.career.title : '',
  children: c.childrenIds.length,
  spouses: c.relationships.filter((r) => r.role === 'spouse').length,
});

/** Momen wajib bulan ini. Menikah tetap pilihan pemain; di sini hanya diceritakan. */
export function lifeMoments(input: Character, month: number, before?: LifeSnapshot): { character: Character; moments: Moment[] } {
  let c = input;
  const moments: Moment[] = [];
  if (!c.isAlive) return { character: c, moments };
  const add = (title: string, text: string, tone: Moment['tone'] = 'big') => moments.push({ characterId: c.id, title, text: `${c.firstName}: ${text}`, tone });
  const edu = (patch: Partial<Character['education']>) => { c = { ...c, education: { ...c.education, ...patch } }; };

  const now = snapshotOf(c);
  if (before) {
    if (now.job && now.job !== before.job) add('Pekerjaan Baru', `mulai bekerja sebagai ${now.job}.`);
    if (now.spouses > before.spouses) add('Pernikahan', 'resmi menikah. Babak rumah tangga dimulai.');
    if (now.children > before.children) add('Anggota Keluarga Baru', 'kini punya anak. Rumah terasa berbeda.');
  }

  const level = c.education.currentLevel;
  const school: EducationLevel | null = c.age < 6 || c.age >= 18 ? null : c.age < 12 ? 'elementary' : c.age < 15 ? 'junior_high' : 'high_school';
  if (month === 7 && school) {
    const same = level === school || (school === 'high_school' && level === 'vocational_hs');
    if (!same || !c.education.isEnrolled) {
      edu({ currentLevel: school, isEnrolled: true, yearsInCurrentLevel: 0 });
      add(`Masuk ${NAMES[school]}`, `hari pertama di ${NAMES[school]}. Seragam baru, teman baru.`);
    } else add('Tahun Ajaran Baru', 'naik kelas. Buku dan jadwal baru menunggu.', 'open');
  }
  if ((month === 5 || month === 12) && c.education.isEnrolled) {
    const good = c.stats.smarts - c.stats.stress / 2 >= 45;
    edu({ gpa: Math.min(4, Math.max(2, c.education.gpa + (good ? 0.05 : -0.05))) });
    add(month === 5 ? 'Ujian Kenaikan' : 'Ujian Semester', good ? 'ujian berjalan lancar.' : 'ujian terasa berat dan nilainya turun.', good ? 'good' : 'bad');
  }
  if (month === 6 && c.education.isEnrolled) {
    const l = c.education.currentLevel;
    const higher = YEARS[l];
    const years = c.education.yearsInCurrentLevel + 1;
    const done = higher ? years >= higher
      : (l === 'elementary' && c.age >= 12) || (l === 'junior_high' && c.age >= 15) || ((l === 'high_school' || l === 'vocational_hs') && c.age >= 18);
    if (done) {
      edu({ isEnrolled: false, highestCompleted: l, yearsInCurrentLevel: years });
      add(`Lulus ${NAMES[l] ?? 'Sekolah'}`, c.age >= 18 ? 'lulus! Saatnya memilih kuliah atau kerja di tab Karir.' : 'lulus! Jenjang berikutnya mulai bulan Juli.');
      c = { ...c, milestones: [...c.milestones.slice(-30), `Lulus ${NAMES[l]} (usia ${c.age})`] };
    } else if (higher) edu({ yearsInCurrentLevel: years });
  }
  if (month === 1 && c.age === 17 && !c.hasKtp) add('Usia 17', 'sudah waktunya mengurus KTP.');
  if (month === 1 && c.age === 60 && now.job) add('Usia Pensiun', 'masa pensiun tiba. Putuskan di tab Karir.');

  if (c.career && !c.career.isRetired && c.age >= 18) {
    if (c.career.performance < 20) {
      add('Dipecat', `diberhentikan dari ${c.career.title} karena kinerja terlalu rendah.`, 'bad');
      c = { ...c, career: null };
    } else if (c.career.performance < 35) add('Surat Peringatan', 'kinerjamu disorot. Selesaikan task agar tidak dipecat.', 'bad');
  }
  return { character: c, moments };
}
