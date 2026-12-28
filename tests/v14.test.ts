import { beforeAll, describe, expect, it } from 'vitest';
import { QUICK_ACTIONS } from '../src/store/uiHelpers.ts';

const mem = new Map<string, string>();
const localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
};
let mod: typeof import('../src/store/gameStore.ts');
beforeAll(async () => {
  Object.assign(globalThis, { window: { localStorage }, localStorage });
  mod = await import('../src/store/gameStore.ts');
  mod.useGameStore.getState().startNewGame({ firstName: 'Sri', lastName: 'Uji', gender: 'female', orientation: 'straight',
    country: 'ID', difficulty: 'easy', historyMode: 'historical', startYear: 2015, startingAge: 25,
    startingCashPPU: 500, worldSeed: 7 } as never, 1);
});
const st = () => mod.useGameStore.getState();
const id = () => st().game!.dynasty.activeCharacterIds[0];
const me = () => st().game!.characters[id()];
const patch = (p: object) => mod.useGameStore.setState({ game: { ...st().game!, characters: { ...st().game!.characters, [id()]: { ...me(), ...p } } } });

describe('V1.4', () => {
  it('flush menyimpan timeline dan bisa dilanjutkan', () => {
    patch({ personalCashPPU: 1234 });
    mod.flushSave();
    expect(st().loadFromSlot(1)).toBe(true);
    expect(me().personalCashPPU).toBe(1234);
  });
  it('kuota 4 aksi per tahun', () => {
    for (const a of QUICK_ACTIONS) st().performQuickAction(id(), a.id);
    expect(st().uiMeta.quickActionsUsed[id()].length).toBe(Math.min(4, QUICK_ACTIONS.length));
  });
  it('fokus studi hanya 1x per tahun', () => {
    patch({ education: { ...me().education, isEnrolled: true, currentLevel: 'sma', yearsInCurrentLevel: 0 } });
    st().advanceOrGraduateEducation(id());
    const years = me().education.yearsInCurrentLevel;
    st().advanceOrGraduateEducation(id());
    expect(me().education.yearsInCurrentLevel).toBe(years);
    expect(st().lastNotice).toBe('Sudah fokus tahun ini.');
  });
  it('anak tidak bisa bekerja, 15-17 tidak bisa penuh waktu', () => {
    patch({ age: 12 });
    const cash = me().personalCashPPU;
    st().doSideHustle(id(), 'warung');
    expect(me().personalCashPPU).toBe(cash);
    patch({ age: 16 });
    st().doSideHustle(id(), 'warung');
    expect(me().personalCashPPU).toBeGreaterThan(cash);
    patch({ career: null, age: 16 });
    st().applyForCareer(id(), 'gov_civil_servant');
    expect(st().lastNotice).toContain('18');
    const career = me().career;
    expect(career ?? null).toBeNull();
  });
});
