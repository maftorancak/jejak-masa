import { describe, expect, it } from 'vitest';
import { ACTIVITIES, applyMonthlyMoney } from '../src/engine/monthly.ts';
import type { Character } from '../src/types/index.ts';

const c = (age: number, cash = 0) => ({ isAlive: true, age, personalCashPPU: cash, personalDebtPPU: 0,
  annualLivingExpensePPU: 12, career: null, underworld: { isInPrison: false } }) as unknown as Character;

describe('uang bulanan', () => {
  it('bayi tidak memperoleh uang atau utang', () => expect(applyMonthlyMoney(c(0))).toEqual(c(0)));
  it('dewasa tanpa gaji berutang', () => expect(applyMonthlyMoney(c(30, 0.5)).personalDebtPPU).toBe(0.5));
  it('bayi tidak punya aktivitas berbiaya', () => expect(ACTIVITIES.filter((a) => a.minAge === 0 && a.cost > 0 && a.id !== 'dokter')).toEqual([]));
});
