import { beforeAll, describe, expect, it } from 'vitest';

const mem = new Map<string, string>();
const localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
let x: typeof import('../src/store/extras.ts');
let s: typeof import('../src/store/gameStore.ts').useGameStore;
beforeAll(async () => {
  Object.assign(globalThis, { window: { localStorage }, localStorage });
  s = (await import('../src/store/gameStore.ts')).useGameStore;
  x = await import('../src/store/extras.ts');
  s.getState().startNewGame({ firstName: 'Sri', lastName: 'Uji', gender: 'female', orientation: 'straight', country: 'ID',
    difficulty: 'easy', historyMode: 'historical', startYear: 2015, startingAge: 25, startingCashPPU: 500, worldSeed: 7 } as never, 1);
});
const me = () => s.getState().game!.characters[s.getState().game!.dynasty.activeCharacterIds[0]];

describe('tahap 2', () => {
  it('task menaikkan performa sekali per tahun', () => {
    const before = me().career!.performance;
    const task = x.tasksFor(me())[0];
    x.doTask(me().id, task);
    x.doTask(me().id, task);
    expect(me().career!.performance).toBe(Math.min(100, before + 6));
  });
  it('cerai di pengadilan membagi harta', () => {
    const g = s.getState().game!;
    const c = me();
    const partner = { ...c, id: 'p1', relationships: [] };
    const link = { targetCharacterId: 'p1', role: 'spouse' as const, closeness: 80, trust: 80 };
    s.setState({ game: { ...g, characters: { ...g.characters, p1: partner, [c.id]: { ...c, relationships: [link] } } } });
    const cash = me().personalCashPPU;
    x.endRelationship(c.id, 'p1', 'pengadilan');
    expect(me().relationships[0].role).toBe('ex_spouse');
    expect(me().personalCashPPU).toBeLessThan(cash);
  });
});
