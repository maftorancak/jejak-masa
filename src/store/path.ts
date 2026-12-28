import { CAREER_CATALOG, EDUCATION_DATA } from '../data/index.ts';
import type { Character, EducationLevel } from '../types/index.ts';
import { useGameStore } from './gameStore.ts';

const RANK: string[] = ['none', 'elementary', 'junior_high', 'high_school', 'vocational_hs', 'diploma_d3', 'bachelor_s1', 'master_s2', 'doctorate_s3'];
const rank = (l: string) => (l === 'vocational_hs' ? 3 : RANK.indexOf(l));

/** Sudah waktunya memilih: dewasa, tidak kuliah, tidak bekerja. */
export const needsPath = (c: Character) =>
  c.isAlive && c.age >= 18 && c.age < 56 && !c.career && !c.education.isEnrolled && !c.underworld.isInPrison;

export function pathOptions(c: Character, year: number) {
  const jobs = CAREER_CATALOG.filter((j) => !j.isUnderworld && c.age >= j.minAge && (!j.minStartYear || year >= j.minStartYear)
    && rank(c.education.highestCompleted) >= rank(j.minEducation))
    .sort((a, b) => rank(b.minEducation) - rank(a.minEducation));
  const start = jobs.length ? (year + c.firstName.length) % jobs.length : 0;
  const picks = [...new Set([jobs[0], jobs[start], jobs[(start + 1) % jobs.length]].filter(Boolean))];
  const list = picks.map((j) => ({ id: j.id, label: `Kerja: ${j.title}`, run: () => useGameStore.getState().applyForCareer(c.id, j.id) }));
  const s1 = EDUCATION_DATA.levels.find((l) => l.id === 'bachelor_s1');
  if (s1 && 'majors' in s1 && s1.majors && rank(c.education.highestCompleted) >= 3 && rank(c.education.highestCompleted) < 6) {
    const major = s1.majors[(year + c.firstName.length) % Math.min(4, s1.majors.length)].name;
    if (c.personalCashPPU >= s1.annualTuitionPPU)
      list.unshift({ id: 'kuliah', label: `Kuliah S1 ${major}`, run: () => useGameStore.getState().enrollEducation(c.id, s1.id as EducationLevel, major, false, true) });
  }
  return list;
}
