import { beforeAll, describe, expect, it } from 'vitest';
import { executeWillAndSuccession } from '../src/engine/dynastyEngine.ts';
import { createMemoryFlag } from '../src/engine/echoEngine.ts';
import { DeterministicRNG } from '../src/engine/rng.ts';
import { ALL_ECHO_RULES } from '../src/store/echoCatalog.ts';
import type { GameState } from '../src/types/index.ts';

const mem = new Map<string, string>();
const localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
};
let store: typeof import('../src/store/gameStore.ts').useGameStore;
beforeAll(async () => {
  Object.assign(globalThis, { window: { localStorage }, localStorage });
  store = (await import('../src/store/gameStore.ts')).useGameStore;
});

const game = () => store.getState().game!;
const start = (seed: number, slot: 1 | 2 | 3 = 1) =>
  store.getState().startNewGame({ firstName: 'Sri', lastName: 'Uji', gender: 'female', orientation: 'straight',
    country: 'ID', difficulty: 'easy', historyMode: 'historical', startYear: 1970, startingAge: 25,
    startingCashPPU: 500, worldSeed: seed } as never, slot);

function assertFinite(v: unknown, path = 'game'): void {
  if (typeof v === 'number') expect(Number.isFinite(v), path).toBe(true);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) assertFinite(x, `${path}.${k}`);
}

describe('lintas generasi', () => {
  it('1970 → 2130: angka sehat, era, redenominasi, almarhum, echo katalog', () => {
    const catalogIds = new Set(ALL_ECHO_RULES.slice(5).map((r) => r.id));
    const fired = new Set<string>();
    let redenominations = 0;
    let eras = 0;
    for (const seed of [11, 22, 33, 44]) {
      start(seed);
      const dead = new Map<string, number>();
      while (game().currentYear < 2130) {
        const g = game();
        const living = Object.values(g.characters).filter((c) => c.isAlive);
        if (!living.length) break;
        if (g.currentYear % 6 === 0 && living.length < 8) {
          const parent = living.filter((c) => c.age >= 20 && c.age <= 45).at(-1);
          if (parent) {
            // modal uji agar garis keturunan tidak putus
            const funded: GameState = { ...g, characters: { ...g.characters, [parent.id]: { ...parent, personalCashPPU: parent.personalCashPPU + 10 } } };
            store.setState({ game: funded });
            store.getState().haveOrAdoptChild(parent.id, 'bio');
          }
        }
        if (g.currentYear % 20 === 0) {
          const owner = living[0];
          const rng = new DeterministicRNG(seed, g.currentYear);
          const flags = { ...game().memoryFlags };
          for (const rule of ALL_ECHO_RULES.slice(5)) {
            const f = createMemoryFlag({ key: rule.triggerFlagKey, label: 'uji', description: 'uji', category: 'legacy',
              visibility: rule.requiredVisibility === 'secret' ? 'secret' : 'public', intensity: 3,
              originCharacter: owner, yearCreated: g.currentYear }, rng);
            flags[f.id] = f;
          }
          store.setState({ game: { ...game(), memoryFlags: flags } });
        }
        store.getState().advanceYear(1);
        for (const c of Object.values(game().characters)) {
          if (c.isAlive) continue;
          expect(c.personalCashPPU, `almarhum ${c.id} menerima uang`).toBe(0);
          expect(dead.get(c.id) ?? c.deathYear).toBe(c.deathYear);
          dead.set(c.id, c.deathYear!);
        }
        for (const f of Object.values(game().memoryFlags))
          for (const id of f.triggeredEchoIds) if (catalogIds.has(id)) fired.add(id);
      }
      assertFinite(game());
      redenominations += game().currency.redenominationHistory.length;
      eras = Math.max(eras, game().futureEras.length);
      console.log('seed', seed, 'tahun', game().currentYear, 'karakter', Object.keys(game().characters).length, 'wafat', dead.size);
      expect(game().currentYear).toBe(2130);
    }
    console.log({ redenominations, eras, echo: `${fired.size}/${catalogIds.size}` });
    expect(redenominations).toBeGreaterThan(0);
    expect(eras).toBeGreaterThan(2);
    expect(game().futureEras.every((e) => e.lifeExpectancyDelta !== 0 || e.productivityModifier !== 1)).toBe(true);
    expect(fired.size).toBeGreaterThan(0);
  }, 120_000);

  it('warisan tidak digandakan', () => {
    start(5);
    store.getState().haveOrAdoptChild(game().dynasty.focusedCharacterId, 'bio');
    const g = game();
    const parent = g.characters[g.dynasty.focusedCharacterId];
    const total = (chars: GameState['characters'], treasury: number) =>
      Object.values(chars).reduce((a, c) => a + c.personalCashPPU, treasury);
    const first = executeWillAndSuccession(parent, g.characters, g.dynasty, 1971, new DeterministicRNG(1, 0));
    expect(total(first.characters, first.dynasty.familyTreasuryPPU)).toBeLessThanOrEqual(total(g.characters, g.dynasty.familyTreasuryPPU) + 0.01);
  });

  it('aksi tidak berlaku untuk almarhum', () => {
    start(7);
    const g = game();
    const id = g.dynasty.focusedCharacterId;
    store.setState({ game: { ...g, characters: { ...g.characters, [id]: { ...g.characters[id], isAlive: false } } } });
    const before = JSON.stringify(game());
    const s = store.getState();
    const calls: [string, () => void][] = [
      ['anak', () => s.haveOrAdoptChild(id, 'bio')], ['quick', () => s.performQuickAction(id, 'study')],
      ['hustle', () => s.doSideHustle(id, 'x')], ['usaha', () => s.foundFamilyBusiness(id, 'a', 'b', 1)],
      ['karier', () => s.applyForCareer(id, 'x')], ['kerja', () => s.workHardAndTryPromotion(id)],
      ['kas', () => s.transferTreasury(id, 'withdraw', 1)], ['legacy', () => s.fundLegacyProject(id, 'x', 1, true)],
      ['wasiat', () => s.updateWill(id, g.characters[id].will)], ['auto', () => s.autoPilotCharacterThisYear(id)],
      ['pasar', () => s.buyAsset(id, g.marketAssets[0].id, 1)], ['flag', () => s.addTestSecretFlag(id)],
    ];
    for (const [name, call] of calls) {
      call();
      expect(JSON.stringify(game()), name).toBe(before);
    }
  });
});

describe('simpan', () => {
  it('3 slot terpisah dan Export/Import utuh', () => {
    for (const slot of [1, 2, 3] as const) start(100 + slot, slot);
    for (const slot of [1, 2, 3] as const) {
      expect(store.getState().loadFromSlot(slot)).toBe(true);
      expect(game().settings.worldSeed).toBe(100 + slot);
    }
    store.getState().advanceYear(3);
    const json = store.getState().exportSaveJSON()!;
    const year = game().currentYear;
    expect(store.getState().importSaveJSON(json, 2).ok).toBe(true);
    store.getState().loadFromSlot(2);
    expect(game().currentYear).toBe(year);
    expect(game().settings.worldSeed).toBe(103);
    expect(store.getState().importSaveJSON('{rusak').ok).toBe(false);
  });
});

describe('mulai dari bayi', () => {
  it('usia 0–5 punya kejadian, aksi dewasa terkunci', () => {
    store.getState().startNewGame({ firstName: 'Ayu', lastName: 'Uji', gender: 'female', orientation: 'heterosexual',
      country: 'ID', difficulty: 'normal', historyMode: 'historical_realistic', startYear: 1980, startingAge: 0, worldSeed: 9 } as never, 1);
    const id = game().dynasty.focusedCharacterId;
    const before = JSON.stringify(game());
    store.getState().haveOrAdoptChild(id, 'bio');
    store.getState().applyForCareer(id, 'x');
    store.getState().buyAsset(id, game().marketAssets[0].id, 1);
    expect(JSON.stringify(game())).toBe(before);
    for (let age = 0; age <= 5; age++) {
      expect(store.getState().uiMeta.pendingEvents[id]).toBe(`inf_${age}`);
      store.getState().advanceYear(1);
    }
  });
});

describe('silsilah', () => {
  it('bayi punya orang tua; anak terhubung ke orang tua', async () => {
    const { getAncestors } = await import('../src/store/ancestors.ts');
    start(12);
    const founder = game().characters[game().dynasty.focusedCharacterId];
    const family = getAncestors(founder);
    expect(family.slice(0, 2).map((a) => a.role)).toEqual(['Ayah', 'Ibu']);
    expect(getAncestors(founder).map((a) => a.name)).toEqual(family.map((a) => a.name));
    store.getState().haveOrAdoptChild(founder.id, 'bio');
    const parent = game().characters[founder.id];
    const child = game().characters[parent.childrenIds[0]];
    expect(child.parentIds).toContain(founder.id);
    expect(getAncestors(child)).toEqual([]);
  });
});
