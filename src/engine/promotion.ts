import { CAREER_CATALOG } from '../data/index.ts';
import type { Character } from '../types/index.ts';

/** Promosi otomatis: dievaluasi tiap 5 tahun di jabatan yang sama. */
export function autoPromote(c: Character): { character: Character; title?: string } {
  const job = c.career;
  if (!c.isAlive || !job || job.isRetired || c.underworld.isInPrison) return { character: c };
  const years = (job.yearsInCurrentRank ?? 0) + 1;
  const next = CAREER_CATALOG.find((d) => d.id === job.careerId)?.levels.find((l) => l.level === job.level + 1);
  if (years % 5 !== 0 || job.performance < 55 || !next) return { character: { ...c, career: { ...job, yearsInCurrentRank: years } } };
  return { title: next.title, character: { ...c, career: { ...job, level: next.level, title: next.title, annualSalaryPPU: next.salaryPPU, yearsInCurrentRank: 0 } } };
}
