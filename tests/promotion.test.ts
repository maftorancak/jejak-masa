import { describe, expect, it } from 'vitest';
import { autoPromote } from '../src/engine/promotion.ts';
import { CAREER_CATALOG } from '../src/data/index.ts';
import type { Character } from '../src/types/index.ts';

describe('promosi otomatis', () => {
  it('naik tepat pada tahun ke-5', () => {
    let c = { isAlive: true, underworld: { isInPrison: false }, career: { careerId: CAREER_CATALOG[0]!.id, level: 1, performance: 80, isRetired: false } } as unknown as Character;
    for (let i = 0; i < 4; i += 1) c = autoPromote(c).character;
    expect(c.career?.level).toBe(1);
    expect(autoPromote(c).character.career?.level).toBe(2);
  });
});
