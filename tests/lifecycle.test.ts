import { describe, expect, it } from 'vitest';
import { lifeMoments } from '../src/engine/lifecycle.ts';
import type { Character } from '../src/types/index.ts';

const c = (age: number, education: object) => ({ id: 'a', firstName: 'Sri', isAlive: true, age, hasKtp: true, career: null,
  childrenIds: [], relationships: [], milestones: [], stats: { smarts: 70, stress: 10 },
  education: { gpa: 3, yearsInCurrentLevel: 0, ...education } }) as unknown as Character;

describe('siklus hidup', () => {
  it('usia 6 masuk SD di bulan Juli', () => {
    const r = lifeMoments(c(6, { currentLevel: 'none', isEnrolled: false }), 7);
    expect(r.character.education.currentLevel).toBe('elementary');
    expect(r.moments[0].title).toBe('Masuk SD');
  });
  it('lulus SMA usia 18 di bulan Juni', () => {
    const r = lifeMoments(c(18, { currentLevel: 'high_school', isEnrolled: true }), 6);
    expect(r.character.education.highestCompleted).toBe('high_school');
  });
});
