import { describe, expect, it } from 'vitest';
import { ACTIVITIES, applyYearlyMoney } from '../src/engine/activities.ts';
import type { Character } from '../src/types/index.ts';

const c = (age: number, cost = 6.5) => ({ age, isAlive: true, career: null, underworld: { isInPrison: false },
  personalCashPPU: 0, personalDebtPPU: 0, annualLivingExpensePPU: cost }) as unknown as Character;

describe('uang tahunan', () => {
  it('anak tidak pernah berutang', () => {
    for (let age = 0; age < 18; age += 1) expect(applyYearlyMoney(c(age)).personalDebtPPU).toBe(0);
  });
  it('dewasa tanpa gaji berutang setahun penuh', () => expect(applyYearlyMoney(c(30)).personalDebtPPU).toBe(6.5));
  it('bayi punya aktivitas gratis', () => expect(ACTIVITIES.some((a) => a.minAge === 0 && a.cost === 0)).toBe(true));
});
