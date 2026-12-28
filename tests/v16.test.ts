import { beforeAll, describe, expect, it } from 'vitest';
import { REGIONS, REGION_IDS } from '../src/data/regions.ts';
import { validateAndRepairGameState } from '../src/engine/integrityValidator.ts';
import { buildYearCards, localizeText } from '../src/store/story.ts';
import type { Character, IndonesianRegion } from '../src/types/index.ts';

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
});

const st = () => mod.useGameStore.getState();
const id = () => st().game!.dynasty.focusedCharacterId;
const me = () => st().game!.characters[id()];
const patch = (p: Partial<Character>) =>
  mod.useGameStore.setState({ game: { ...st().game!, characters: { ...st().game!.characters, [id()]: { ...me(), ...p } } } });
const start = (startingAge: number, region: IndonesianRegion = 'jawa', names = true) =>
  st().startNewGame({ firstName: names ? 'Sri' : '', lastName: names ? 'Uji' : '', gender: 'female', orientation: 'heterosexual',
    country: 'ID', region, difficulty: 'easy', historyMode: 'historical_realistic', startYear: 2000, startingAge,
    startingCashPPU: 100000, worldSeed: 21 }, 1);

const buyAll = () => {
  st().buyAsset(id(), st().game!.marketAssets[0].id, 1);
  for (const symbol of ['emas', 'deposito', 'saham']) {
    const asset = st().game!.marketAssets[0];
    st().buyCatalogInstrument(id(), { ...asset, id: `uji_${symbol}`, symbol, basePricePPU: 1 } as never, 1);
  }
  st().buyCatalogProperty(id(), { id: 'uji_kos', symbol: 'KOS', name: 'Kos', pricePPU: 5, annualYieldRate: 0.05, appreciationRate: 0.03 });
};

describe('KTP & investasi', () => {
  it.each([[16, true], [30, false]])('ditolak: usia %i, hasKtp %s', (age, hasKtp) => {
    start(age);
    patch({ hasKtp });
    const cash = me().personalCashPPU;
    buyAll();
    expect(me().holdings).toEqual([]);
    expect(me().personalCashPPU).toBe(cash);
    expect(st().lastNotice).toContain('setelah membuat KTP');
  });

  it('Urus KTP membuka investasi; ditolak sebelum 17', () => {
    start(16);
    st().urusKtp(id());
    expect(me().hasKtp).toBe(false);
    start(17);
    expect(me().hasKtp).toBe(false);
    st().urusKtp(id());
    expect(me().hasKtp).toBe(true);
    buyAll();
    expect(me().holdings.length).toBeGreaterThanOrEqual(4);
  });

  it('kejadian usia 17 memberi KTP', () => {
    start(16);
    st().advanceYear(1);
    expect(me().age).toBe(17);
    expect(st().uiMeta.pendingEvents[id()]).toBe('ktp_17');
    st().resolveActiveEvent(id(), 'sendiri');
    expect(me().hasKtp).toBe(true);
    buyAll();
    expect(me().holdings.length).toBeGreaterThan(0);
  });

  it('save lama: otomatis punya KTP hanya bila >= 17 dan sudah berinvestasi', () => {
    const migrate = (age: number, invested: boolean) => {
      start(age);
      patch({ hasKtp: true });
      if (invested) buyAll();
      const game = structuredClone(st().game!);
      const old = game.characters[id()] as Partial<Character>;
      delete old.hasKtp;
      delete old.originRegion;
      delete old.originCity;
      return validateAndRepairGameState(game).state.characters[id()];
    };
    expect(migrate(25, true).hasKtp).toBe(true);
    expect(migrate(25, false).hasKtp).toBe(false);
    expect(migrate(10, false)).toMatchObject({ hasKtp: false, originRegion: 'jawa' });
    expect(REGIONS.jawa.cities).toContain(migrate(10, false).originCity);
  });
});

describe('empat wilayah', () => {
  it('kota, nama, dan narasi awal berbeda serta ikut tersimpan', () => {
    const seen = REGION_IDS.map((region) => {
      start(0, region, false);
      const c = me();
      const r = REGIONS[region];
      expect(c.originRegion).toBe(region);
      expect(r.cities).toContain(c.originCity);
      expect(r.female).toContain(c.firstName);
      const intro = buildYearCards(st().game!, c)[0].text;
      expect(intro).toContain(c.originCity);
      expect(st().loadFromSlot(1)).toBe(true);
      expect(me()).toMatchObject({ originRegion: region, originCity: c.originCity });
      return { city: c.originCity, name: c.firstName, intro, home: localizeText('ibumu dan ayah', c) };
    });
    expect(REGION_IDS).toEqual(['jawa', 'sunda', 'bali', 'papua']);
    for (const key of ['city', 'name', 'intro', 'home'] as const) expect(new Set(seen.map((s) => s[key])).size, key).toBe(4);
  });

  it('anak mewarisi latar orang tua dan lahir tanpa KTP', () => {
    start(30, 'sunda');
    st().haveOrAdoptChild(id(), 'bio');
    const child = st().game!.characters[me().childrenIds[0]];
    expect(child).toMatchObject({ originRegion: 'sunda', originCity: me().originCity, hasKtp: false });
  });
});
