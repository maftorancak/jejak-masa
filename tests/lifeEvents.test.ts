import { describe, expect, it } from 'vitest';
import { yearExtras } from '../src/engine/lifeEvents.ts';
import type { Character } from '../src/types/index.ts';

const c = { id: 'a', age: 10, isAlive: true, country: 'ID', career: null, stats: { happiness: 50, health: 50, smarts: 50, stress: 50, reputation: 50 } } as unknown as Character;

describe('kejadian tahunan', () => {
  it('memuat sejarah dan teman sekolah', () => {
    const r = yearExtras(c, 1998);
    expect(r.events.map((e) => e.title)).toContain('Sejarah 1998');
    expect(r.character.circle?.[0]?.kind).toBe('Teman sekolah');
  });
  it('tidak ada kejadian untuk yang wafat', () => expect(yearExtras({ ...c, isAlive: false }, 1998).events).toHaveLength(0));
});
