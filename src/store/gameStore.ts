import { yearExtras } from '../engine/lifeEvents.ts';
import { autoPromote } from '../engine/promotion.ts';
import { lifeMoments, snapshotOf, type Moment } from '../engine/lifecycle.ts';
import { applyYearlyMoney } from '../engine/activities.ts';
import { pendingRequired } from './extras.ts';
import { create } from 'zustand';
import {
  GAME_STATE_SCHEMA_VERSION,
  type Character,
  type EducationLevel,
  type GameState,
  type HouseholdArrangement,
  type MarketAsset,
  type NewGameConfig,
  type RelationshipLink,
  type SaveSlotSummary,
  type UnderworldVisibilityMode,
  type WillDocument,
} from '../types/index.ts';
import {
  applyTraitDrift,
  buyAssetForCharacter,
  clamp,
  createInitialGameState,
  createMemoryFlag,
  DeterministicRNG,
  generateInitialTraits,
  generateUniqueAvatarDNA,
  normalizeWillDocument,
  processYearTurn,
  promoteCharacterToActive,
  roundTo,
  runAutoPilotForCharacter,
  sellHoldingForCharacter,
  syncHoldingsAndPayYield,
  updatePolyHarmony,
  validateAndRepairGameState,
} from '../engine/index.ts';
import {
  ASSETS_DATA,
  CAREER_CATALOG,
  EDUCATION_DATA,
  LEGACY_PROJECT_TEMPLATES,
  type MarketInstrumentEntry,
} from '../data/index.ts';
import { ALL_ECHO_RULES } from './echoCatalog.ts';

import {
  appendYearSnapshotsAndEras,
  createEmptyUIMeta,
  type DatingCandidate,
  generateDatingPoolForCharacter,
  type GameUIMeta,
  getEducationRank,
  getEventById,
  pickRandomName,
  QUICK_ACTIONS,
  ACTIONS_PER_YEAR,
  SIDE_HUSTLES,
} from './uiHelpers.ts';
import { canInvest, KTP_EVENT, KTP_LOCK_TEXT, needsKtp } from './ktp.ts';
import { localizeEvent } from './story.ts';
import { soundEngine } from '../utils/soundEngine.ts';
import type { ThemeMode } from '../utils/decadeTheme.ts';

export type SaveSlotIndex = 1 | 2 | 3;

const STORAGE_PREFIX = 'jejak_masa_save_slot_';
const META_PREFIX = 'jejak_masa_meta_slot_';
const ACTIVE_SLOT_KEY = 'jejak_masa_active_slot';
const THEME_MODE_KEY = 'jejak_masa_theme_mode';

function getSlotStorageKey(slot: SaveSlotIndex): string {
  return `${STORAGE_PREFIX}${slot}`;
}

function getMetaStorageKey(slot: SaveSlotIndex): string {
  return `${META_PREFIX}${slot}`;
}

function canUseStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function readSlotFromStorage(slot: SaveSlotIndex): GameState | null {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(getSlotStorageKey(slot));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || typeof parsed !== 'object' || !parsed.characters || !parsed.dynasty) {
      return null;
    }
    return validateAndRepairGameState(parsed).state;
  } catch {
    return null;
  }
}

function readMetaFromStorage(slot: SaveSlotIndex): GameUIMeta {
  if (!canUseStorage()) return createEmptyUIMeta();
  try {
    const raw = window.localStorage.getItem(getMetaStorageKey(slot));
    if (!raw) return createEmptyUIMeta();
    const parsed = JSON.parse(raw) as Partial<GameUIMeta>;
    return { ...createEmptyUIMeta(), ...parsed };
  } catch {
    return createEmptyUIMeta();
  }
}

function writeSlotToStorage(slot: SaveSlotIndex, state: GameState, meta?: GameUIMeta): boolean {
  if (!canUseStorage()) return false;
  try {
    window.localStorage.setItem(getSlotStorageKey(slot), JSON.stringify(state));
    if (meta) {
      window.localStorage.setItem(getMetaStorageKey(slot), JSON.stringify(meta));
    }
    window.localStorage.setItem(ACTIVE_SLOT_KEY, String(slot));
    return true;
  } catch {
    return false;
  }
}

function buildSlotSummaries(): SaveSlotSummary[] {
  const slots: SaveSlotIndex[] = [1, 2, 3];
  return slots.map((slot) => {
    const state = readSlotFromStorage(slot);
    if (!state) {
      return { slot, isEmpty: true };
    }
    const era = state.futureEras.find((e) => e.id === state.currentFutureEraId);
    return {
      slot,
      isEmpty: false,
      familyName: state.dynasty.familyName,
      currentYear: state.currentYear,
      activeCount: state.dynasty.activeCharacterIds.length,
      totalCharacters: Object.keys(state.characters).length,
      updatedAtISO: state.updatedAtISO,
      futureEraName: era?.name,
    };
  });
}

function getInitialActiveSlot(): SaveSlotIndex {
  if (!canUseStorage()) return 1;
  const raw = Number(window.localStorage.getItem(ACTIVE_SLOT_KEY));
  if (raw === 1 || raw === 2 || raw === 3) return raw;
  return 1;
}

function getInitialThemeMode(): ThemeMode {
  if (!canUseStorage()) return 'auto';
  const raw = window.localStorage.getItem(THEME_MODE_KEY);
  if (raw === 'light' || raw === 'dark' || raw === 'auto') return raw;
  return 'auto';
}

export interface MarryOptions {
  asSpouse: boolean;
  receptionScale?: 'intimate' | 'modest' | 'grand' | 'royal';
  sharedSurname?: boolean;
  parentalBlessing?: boolean;
  arrangement?: HouseholdArrangement;
  partnerConsent?: boolean;
}

export interface GameStore {
  game: GameState | null;
  uiMeta: GameUIMeta;
  activeSlot: SaveSlotIndex;
  slots: SaveSlotSummary[];
  lastNotice: string | null;
  themeMode: ThemeMode;
  audioMuted: boolean;

  setThemeMode: (mode: ThemeMode) => void;
  toggleMute: () => void;

  startNewGame: (config: NewGameConfig, slot?: SaveSlotIndex) => void;
  advanceYear: (years?: number, autoPilotUnactedActive?: boolean, monthlyMoney?: boolean) => void;
  /** Maju satu tahun; tertahan bila ada task wajib. */
  advanceNextYear: () => boolean;
  setActiveSlot: (slot: SaveSlotIndex) => void;
  saveToSlot: (slot?: SaveSlotIndex) => boolean;
  loadFromSlot: (slot: SaveSlotIndex) => boolean;
  deleteSlot: (slot: SaveSlotIndex) => void;
  refreshSlots: () => void;

  focusCharacter: (characterId: string) => void;
  promoteToActive: (characterId: string, demoteCharacterId?: string) => void;
  buyAsset: (characterId: string, assetId: string, quantity: number, customLabel?: string) => void;
  sellHolding: (characterId: string, holdingId: string, quantity: number) => void;
  addTestSecretFlag: (characterId: string) => void;

  // Aksi Tab 1: Tahun, Event, Quick Actions, Auto-Pilot
  resolveActiveEvent: (characterId: string, optionId: string) => void;
  urusKtp: (characterId: string) => void;
  dismissEventOutcome: (characterId: string) => void;
  performQuickAction: (characterId: string, actionId: string) => void;
  autoPilotCharacterThisYear: (characterId: string) => void;
  autoPilotAllActiveThisYear: () => void;

  // Aksi Tab 2: Studi, Karier, Underworld 18+, Bisnis, Side Hustle
  enrollEducation: (
    characterId: string,
    level: EducationLevel,
    major: string,
    isNightClass: boolean,
    applyScholarship: boolean,
  ) => void;
  advanceOrGraduateEducation: (characterId: string) => void;
  earnCertification: (characterId: string, certId: string) => void;
  applyForCareer: (characterId: string, careerId: string, underworldMode?: UnderworldVisibilityMode) => void;
  workHardAndTryPromotion: (characterId: string) => void;
  resignOrRetireCareer: (characterId: string, retire?: boolean) => void;
  setUnderworldMode: (characterId: string, mode: UnderworldVisibilityMode) => void;
  launderDirtyCash: (characterId: string, amountPPU: number) => void;
  advanceExitStrategy: (characterId: string) => void;
  doSideHustle: (characterId: string, hustleId: string) => void;
  foundFamilyBusiness: (characterId: string, name: string, sector: string, capitalPPU: number) => void;
  recruitCeoToBusiness: (businessId: string, characterId: string) => void;

  // Aksi Tab 3: Cinta, Poligami, Keluarga, Anak/Adopsi, Wasiat
  refreshDatingCandidates: (characterId: string) => void;
  dateOrMarryCandidate: (characterId: string, candidate: DatingCandidate, options: MarryOptions) => void;
  updatePartnerLink: (characterId: string, partnerId: string, patch: Partial<RelationshipLink>) => void;
  divorceOrReconcile: (characterId: string, partnerId: string, action: 'divorce' | 'reconcile') => void;
  haveOrAdoptChild: (characterId: string, mode: 'bio' | 'adopt') => void;
  updateWill: (characterId: string, will: WillDocument) => void;

  // Aksi Tab 4: Pasar Lengkap, Properti, Kendaraan, Kas Keluarga, Legacy, Story
  buyCatalogInstrument: (characterId: string, entry: MarketInstrumentEntry, quantity: number) => void;
  buyCatalogProperty: (
    characterId: string,
    prop: { id: string; symbol: string; name: string; pricePPU: number; annualYieldRate: number; appreciationRate: number },
    customLabel?: string,
  ) => void;
  togglePropertyRented: (characterId: string, holdingId: string) => void;
  buyVehicle: (characterId: string, vehicleId: string) => void;
  buyStoryItem: (characterId: string, storyId: string) => void;
  transferTreasury: (characterId: string, direction: 'deposit' | 'withdraw', amountPPU: number) => void;
  fundLegacyProject: (characterId: string, templateId: string, amountPPU: number, useTreasury: boolean) => void;

  exportSaveJSON: () => string | null;
  importSaveJSON: (rawJson: string, targetSlot?: SaveSlotIndex) => { ok: boolean; error?: string };
  clearNotice: () => void;
}

const bootSlot = getInitialActiveSlot();
const bootGame = readSlotFromStorage(bootSlot);
const bootMeta = bootGame ? readMetaFromStorage(bootSlot) : createEmptyUIMeta();

function commitGameAndMeta(
  set: (partial: Partial<GameStore>) => void,
  slot: SaveSlotIndex,
  nextGame: GameState,
  nextMeta: GameUIMeta,
  notice?: string | null,
) {
  const repaired = validateAndRepairGameState({
    ...nextGame,
    updatedAtISO: new Date().toISOString(),
  }).state;
  writeSlotToStorage(slot, repaired, nextMeta);
  set({
    game: repaired,
    uiMeta: nextMeta,
    slots: buildSlotSummaries(),
    ...(notice !== undefined ? { lastNotice: notice } : {}),
  });
}

export const useGameStore = create<GameStore>((set, get) => ({
  game: bootGame,
  uiMeta: bootMeta,
  activeSlot: bootSlot,
  slots: buildSlotSummaries(),
  lastNotice: null,
  themeMode: getInitialThemeMode(),
  audioMuted: soundEngine.isMuted(),

  setThemeMode: (mode) => {
    if (canUseStorage()) window.localStorage.setItem(THEME_MODE_KEY, mode);
    set({ themeMode: mode });
  },

  toggleMute: () => {
    const next = !get().audioMuted;
    soundEngine.setMuted(next);
    set({ audioMuted: next });
    if (!next) soundEngine.play('tap');
  },

  startNewGame: (config, slot) => {
    const targetSlot = slot ?? get().activeSlot;
    const nextGame = createInitialGameState(config);
    const rng = new DeterministicRNG(nextGame.settings.worldSeed, nextGame.rngCursor + 17);
    const freshMeta = appendYearSnapshotsAndEras(nextGame, createEmptyUIMeta(), rng);
    writeSlotToStorage(targetSlot, nextGame, freshMeta);
    soundEngine.play('stamp');
    set({
      game: nextGame,
      uiMeta: freshMeta,
      activeSlot: targetSlot,
      slots: buildSlotSummaries(),
      lastNotice: `Dinasti ${nextGame.dynasty.familyName} dimulai di Slot ${targetSlot}.`,
    });
  },

  advanceNextYear: () => {
    const game = get().game;
    if (!game) return false;
    const pending = pendingRequired(game, get().uiMeta);
    if (pending.length) {
      set({ lastNotice: `${pending.length} hal mendesak belum selesai: ${pending.join(', ')}` });
      return false;
    }
    const characters = { ...game.characters };
    for (const id of game.dynasty.activeCharacterIds) {
      if (characters[id]) characters[id] = applyYearlyMoney(characters[id]);
    }
    set({ game: { ...game, characters }, uiMeta: { ...get().uiMeta, quickActionsUsed: {} } });
    get().advanceYear(1, true, true);
    const after = get().game!;
    const updated = { ...after.characters };
    const moments: Moment[] = [];
    for (const id of after.dynasty.activeCharacterIds) {
      if (!updated[id]) continue;
      const result = lifeMoments(updated[id], game.lifeSnapshots?.[id] ?? (game.characters[id] && snapshotOf(game.characters[id])));
      const promo = autoPromote(result.character);
      const extra = yearExtras(promo.character, after.currentYear);
      updated[id] = extra.character;
      moments.push(...extra.events.map((e) => ({ characterId: id, ...e })));
      if (promo.title) moments.push({ ...result.moments[0], id: `promo-${id}-${after.currentYear}`, characterId: id, title: 'Promosi Jabatan', text: `Lima tahun kerjamu dinilai. ${result.character.firstName} kini ${promo.title}.`, tone: 'good' } as Moment);
      moments.push(...result.moments);
    }
    const lifeSnapshots = Object.fromEntries(after.dynasty.activeCharacterIds.filter((id) => updated[id]).map((id) => [id, snapshotOf(updated[id])]));
    commitGameAndMeta(set, get().activeSlot, { ...after, characters: updated, moments, lifeSnapshots }, get().uiMeta, `Tahun ${after.currentYear}.`);
    return true;
  },

  advanceYear: (years = 1, autoPilotUnactedActive = true, monthlyMoney = false) => {
    const current = get().game;
    if (!current) return;
    const steps = Math.max(1, Math.min(100, Math.floor(years)));
    let next = current;
    let nextMeta = get().uiMeta;
    for (let i = 0; i < steps; i += 1) {
      next = processYearTurn(next, { autoPilotUnactedActive, monthlyMoney, echoRules: ALL_ECHO_RULES });
      const rng = new DeterministicRNG(next.settings.worldSeed, next.rngCursor + i * 19 + 5);
      nextMeta = appendYearSnapshotsAndEras(next, nextMeta, rng);
    }
    const slot = get().activeSlot;
    writeSlotToStorage(slot, next, nextMeta);
    soundEngine.play(next.activeCrisisName ? 'crisis' : 'year');
    set({
      game: next,
      uiMeta: nextMeta,
      slots: buildSlotSummaries(),
      lastNotice:
        steps === 1
          ? `Tahun ${next.currentYear} dimulai (auto-save Slot ${slot}).`
          : `Maju ${steps} tahun ke ${next.currentYear} (auto-save Slot ${slot}).`,
    });
  },

  setActiveSlot: (slot) => {
    set({ activeSlot: slot, lastNotice: `Slot aktif dipindah ke Slot ${slot}.` });
  },

  saveToSlot: (slot) => {
    const current = get().game;
    if (!current) return false;
    const targetSlot = slot ?? get().activeSlot;
    const ok = writeSlotToStorage(targetSlot, current, get().uiMeta);
    soundEngine.play('tap');
    set({
      activeSlot: targetSlot,
      slots: buildSlotSummaries(),
      lastNotice: ok ? `Tersimpan di Slot ${targetSlot}.` : 'Gagal menyimpan ke localStorage.',
    });
    return ok;
  },

  loadFromSlot: (slot) => {
    const loaded = readSlotFromStorage(slot);
    if (!loaded) {
      set({ lastNotice: `Slot ${slot} masih kosong atau data rusak.` });
      return false;
    }
    const meta = readMetaFromStorage(slot);
    const rng = new DeterministicRNG(loaded.settings.worldSeed, loaded.rngCursor + 3);
    const syncedMeta =
      Object.keys(meta.lifeSnapshots).length === 0
        ? appendYearSnapshotsAndEras(loaded, meta, rng)
        : meta;
    if (canUseStorage()) {
      window.localStorage.setItem(ACTIVE_SLOT_KEY, String(slot));
    }
    soundEngine.play('card');
    set({
      game: loaded,
      uiMeta: syncedMeta,
      activeSlot: slot,
      slots: buildSlotSummaries(),
      lastNotice: `Memuat Slot ${slot} (${loaded.dynasty.familyName}, ${loaded.currentYear}).`,
    });
    return true;
  },

  deleteSlot: (slot) => {
    if (canUseStorage()) {
      window.localStorage.removeItem(getSlotStorageKey(slot));
      window.localStorage.removeItem(getMetaStorageKey(slot));
    }
    const currentSlot = get().activeSlot;
    set({
      game: currentSlot === slot ? null : get().game,
      uiMeta: currentSlot === slot ? createEmptyUIMeta() : get().uiMeta,
      slots: buildSlotSummaries(),
      lastNotice: `Slot ${slot} dihapus.`,
    });
  },

  refreshSlots: () => {
    set({ slots: buildSlotSummaries() });
  },

  focusCharacter: (characterId) => {
    const current = get().game;
    if (!current || !current.characters[characterId]) return;
    soundEngine.play('tap');
    const next: GameState = {
      ...current,
      dynasty: { ...current.dynasty, focusedCharacterId: characterId },
    };
    writeSlotToStorage(get().activeSlot, next, get().uiMeta);
    set({ game: next });
  },

  promoteToActive: (characterId, demoteCharacterId) => {
    const current = get().game;
    if (!current) return;
    const res = promoteCharacterToActive(
      current.characters,
      current.dynasty,
      characterId,
      demoteCharacterId,
    );
    if (!res.ok) {
      set({ lastNotice: res.error ?? 'Tidak bisa mempromosikan karakter.' });
      return;
    }
    soundEngine.play('happy');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, characters: res.characters, dynasty: res.dynasty },
      get().uiMeta,
      'Slot aktif diperbarui.',
    );
  },

  buyAsset: (characterId, assetId, quantity, customLabel) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    const asset = current.marketAssets.find((a) => a.id === assetId);
    if (!char || !asset) return;
    const res = buyAssetForCharacter(char, asset, quantity, current.currentYear, customLabel);
    if (!res.ok) {
      set({ lastNotice: res.error ?? 'Pembelian gagal.' });
      return;
    }
    soundEngine.play('coin');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, characters: { ...current.characters, [characterId]: res.character } },
      get().uiMeta,
      `Beli ${quantity}x ${asset.symbol} berhasil.`,
    );
  },

  sellHolding: (characterId, holdingId, quantity) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char) return;
    const holding = char.holdings.find((h) => h.id === holdingId);
    if (!holding) return;
    const asset = current.marketAssets.find((a) => a.id === holding.assetId);
    if (!asset) return;
    const res = sellHoldingForCharacter(char, holdingId, asset, quantity);
    if (!res.ok) {
      set({ lastNotice: res.error ?? 'Penjualan gagal.' });
      return;
    }
    soundEngine.play('coin');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, characters: { ...current.characters, [characterId]: res.character } },
      get().uiMeta,
      `Jual ${holding.symbol} selesai (Realized P&L: ${res.realizedPnLPPU >= 0 ? '+' : ''}${res.realizedPnLPPU.toFixed(2)} PPU).`,
    );
  },

  addTestSecretFlag: (characterId) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char) return;
    const rng = new DeterministicRNG(current.settings.worldSeed, current.rngCursor);
    const flag = createMemoryFlag(
      {
        key: 'secret_affair',
        label: 'Hubungan Rahasia Lama',
        description: `Jejak hubungan tersembunyi ${char.firstName} pada tahun ${current.currentYear}.`,
        category: 'romance',
        visibility: 'secret',
        intensity: 2,
        originCharacter: char,
        yearCreated: current.currentYear,
        tags: ['test', 'echo'],
      },
      rng,
    );
    soundEngine.play('secret');
    commitGameAndMeta(
      set,
      get().activeSlot,
      {
        ...current,
        rngCursor: rng.getCursor(),
        memoryFlags: { ...current.memoryFlags, [flag.id]: flag },
        characters: {
          ...current.characters,
          [characterId]: { ...char, memoryFlagIds: [...char.memoryFlagIds, flag.id] },
        },
      },
      get().uiMeta,
      `MemoryFlag rahasia ditambahkan untuk ${char.firstName}.`,
    );
  },

  // ── Tab 1: Event Bercabang, Quick Action & Auto-Pilot ──────────────────────
  resolveActiveEvent: (characterId, optionId) => {
    const current = get().game;
    const meta = get().uiMeta;
    if (!current) return;
    const char = current.characters[characterId];
    const eventId = meta.pendingEvents[characterId];
    const rawEvent = getEventById(eventId);
    if (!char || !rawEvent) return;
    const ev = localizeEvent(rawEvent, char);
    const opt = ev.options.find((o) => o.id === optionId);
    if (!opt) return;

    const eff = opt.effects;
    const rng = new DeterministicRNG(current.settings.worldSeed, current.rngCursor + 11);
    const nextStats = {
      ...char.stats,
      health: clamp(char.stats.health + (eff.stats?.health ?? 0), 0, 100),
      happiness: clamp(char.stats.happiness + (eff.stats?.happiness ?? 0), 0, 100),
      smarts: clamp(char.stats.smarts + (eff.stats?.smarts ?? 0), 0, 100),
      looks: clamp(char.stats.looks + (eff.stats?.looks ?? 0), 0, 100),
      reputation: clamp(char.stats.reputation + (eff.stats?.reputation ?? 0), 0, 100),
      stigma: clamp(char.stats.stigma + (eff.stats?.stigma ?? 0), 0, 100),
      stress: clamp(char.stats.stress + (eff.stats?.stress ?? 0), 0, 100),
    };

    const nextFlags = { ...current.memoryFlags };
    let nextFlagIds = char.memoryFlagIds;
    if (eff.spawnFlag) {
      const created = createMemoryFlag(
        {
          ...eff.spawnFlag,
          originCharacter: char,
          yearCreated: current.currentYear,
        },
        rng,
      );
      nextFlags[created.id] = created;
      nextFlagIds = [...nextFlagIds, created.id];
      soundEngine.play('secret');
    } else {
      soundEngine.play('stamp');
    }

    const updatedChar: Character = {
      ...char,
      actedThisYear: true,
      hasKtp: char.hasKtp || Boolean(eff.grantKtp),
      stats: nextStats,
      traits: eff.traitDrift ? applyTraitDrift(char.traits, eff.traitDrift) : char.traits,
      personalCashPPU: roundTo(Math.max(0, char.personalCashPPU + (eff.cashDeltaPPU ?? 0)), 3),
      personalLifeExpectancyBonus: char.personalLifeExpectancyBonus + (eff.personalLifeExpectancyBonus ?? 0),
      parentingReceived: eff.parentingHint ?? char.parentingReceived,
      career:
        char.career && eff.salaryMultiplier
          ? { ...char.career, annualSalaryPPU: roundTo(char.career.annualSalaryPPU * eff.salaryMultiplier, 2) }
          : char.career,
      underworld: {
        ...char.underworld,
        dirtyCashPPU: roundTo(Math.max(0, char.underworld.dirtyCashPPU + (eff.dirtyCashDeltaPPU ?? 0)), 3),
        heatLevel: clamp(char.underworld.heatLevel + (eff.heatDelta ?? 0), 0, 100),
        exitStrategyProgress: clamp(char.underworld.exitStrategyProgress + (eff.exitProgressDelta ?? 0), 0, 100),
        prisonYearsRemaining: Math.max(0, char.underworld.prisonYearsRemaining + (eff.prisonYearsDelta ?? 0)),
        isInPrison: Math.max(0, char.underworld.prisonYearsRemaining + (eff.prisonYearsDelta ?? 0)) > 0,
        hasCriminalRecord: char.underworld.hasCriminalRecord || (eff.prisonYearsDelta ?? 0) > 0,
      },
      relationships:
        eff.relationshipDelta !== undefined
          ? char.relationships.map((r) => ({
              ...r,
              closeness: clamp(r.closeness + (eff.relationshipDelta ?? 0), 0, 100),
            }))
          : char.relationships,
      memoryFlagIds: nextFlagIds,
      milestones: [...char.milestones.slice(-30), `${current.currentYear}: ${ev.title} — ${opt.label}`],
    };

    const nextPending = { ...meta.pendingEvents };
    delete nextPending[characterId];
    const resolvedList = ev.oneTime
      ? [...(meta.resolvedOneTimeEvents[characterId] ?? []), ev.id]
      : meta.resolvedOneTimeEvents[characterId] ?? [];

    const nextMeta: GameUIMeta = {
      ...meta,
      pendingEvents: nextPending,
      resolvedOneTimeEvents: { ...meta.resolvedOneTimeEvents, [characterId]: resolvedList },
      recentOutcomes: {
        ...meta.recentOutcomes,
        [characterId]: { eventId: ev.id, title: ev.title, outcomeText: opt.outcomeText, year: current.currentYear },
      },
    };

    const logEntry = {
      id: rng.id('log'),
      year: current.currentYear,
      characterId,
      characterName: `${char.firstName} ${char.lastName}`,
      category: eff.spawnFlag?.category ?? 'family',
      severity: (eff.spawnFlag?.visibility === 'secret' ? 'secret' : 'info') as 'secret' | 'info',
      title: ev.title,
      detail: `${opt.label}: ${opt.outcomeText}`,
    };

    commitGameAndMeta(
      set,
      get().activeSlot,
      {
        ...current,
        rngCursor: rng.getCursor(),
        characters: { ...current.characters, [characterId]: updatedChar },
        dynasty: {
          ...current.dynasty,
          familyTreasuryPPU: roundTo(Math.max(0, current.dynasty.familyTreasuryPPU + (eff.familyTreasuryDeltaPPU ?? 0)), 3),
        },
        memoryFlags: nextFlags,
        lifeLog: [logEntry, ...current.lifeLog].slice(0, 160),
      },
      nextMeta,
      `${char.firstName} memilih "${opt.label}".`,
    );
  },

  urusKtp: (characterId) => {
    const current = get().game;
    const char = current?.characters[characterId];
    if (!current || !char || !needsKtp(char)) return;
    const meta = get().uiMeta;
    const pendingEvents = { ...meta.pendingEvents };
    if (pendingEvents[characterId] === KTP_EVENT.id) delete pendingEvents[characterId];
    soundEngine.play('stamp');
    commitGameAndMeta(
      set,
      get().activeSlot,
      {
        ...current,
        characters: {
          ...current.characters,
          [characterId]: {
            ...char,
            hasKtp: true,
            milestones: [...char.milestones.slice(-30), `${current.currentYear}: Menerima KTP pertama`],
          },
        },
      },
      { ...meta, pendingEvents },
      `${char.firstName} antre di kelurahan, difoto, dan menerima KTP pertamanya.`,
    );
  },

  dismissEventOutcome: (characterId) => {
    const meta = get().uiMeta;
    const nextOutcomes = { ...meta.recentOutcomes };
    delete nextOutcomes[characterId];
    const nextMeta = { ...meta, recentOutcomes: nextOutcomes };
    const current = get().game;
    if (current) writeSlotToStorage(get().activeSlot, current, nextMeta);
    set({ uiMeta: nextMeta });
  },

  performQuickAction: (characterId, actionId) => {
    const current = get().game;
    const meta = get().uiMeta;
    if (!current) return;
    const char = current.characters[characterId];
    const def = QUICK_ACTIONS.find((a) => a.id === actionId);
    if (!char || !def) return;
    const used = meta.quickActionsUsed[characterId] ?? [];
    if (used.includes(actionId)) {
      set({ lastNotice: `${def.label} sudah dilakukan tahun ini.` });
      return;
    }
    if (used.filter((k) => !k.includes(':')).length >= ACTIONS_PER_YEAR) {
      set({ lastNotice: 'Kuota aksi tahun ini sudah habis.' });
      return;
    }
    if (char.age < def.minAge || char.personalCashPPU < def.cost) {
      set({ lastNotice: char.age < def.minAge ? `${def.label}: usia belum cukup.` : `Uang tidak cukup untuk ${def.label}.` });
      return;
    }
    let cash = char.personalCashPPU - def.cost;
    let result = def.hint;
    if (def.risk) {
      const won = new DeterministicRNG(current.settings.worldSeed, current.rngCursor).int(1, 100) <= def.risk.chance * 100;
      if (won) cash += def.risk.payout;
      result = won ? `untung ${roundTo(def.risk.payout - def.cost, 3)} PPU` : `rugi ${def.cost} PPU`;
    }
    const updated: Character = {
      ...char,
      personalCashPPU: roundTo(cash, 3),
      stats: {
        ...char.stats,
        health: clamp(char.stats.health + def.health, 0, 100),
        happiness: clamp(char.stats.happiness + def.happiness, 0, 100),
        smarts: clamp(char.stats.smarts + def.smarts, 0, 100),
        stress: clamp(char.stats.stress + def.stress, 0, 100),
        reputation: clamp(char.stats.reputation + def.rep, 0, 100),
      },
    };
    soundEngine.play('happy');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, rngCursor: current.rngCursor + (def.risk ? 1 : 0), characters: { ...current.characters, [characterId]: updated } },
      { ...meta, quickActionsUsed: { ...meta.quickActionsUsed, [characterId]: [...used, actionId] } },
      `${char.firstName}: ${def.label} (${result}).`,
    );
  },

  autoPilotCharacterThisYear: (characterId) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char || !char.isAlive) return;
    const rng = new DeterministicRNG(current.settings.worldSeed, current.rngCursor + 23);
    const updated = runAutoPilotForCharacter(char, rng);
    const nextPending = { ...get().uiMeta.pendingEvents };
    delete nextPending[characterId];
    soundEngine.play('card');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, rngCursor: rng.getCursor(), characters: { ...current.characters, [characterId]: updated } },
      { ...get().uiMeta, pendingEvents: nextPending },
      `Auto-pilot selesai untuk ${char.firstName} tahun ini.`,
    );
  },

  autoPilotAllActiveThisYear: () => {
    const current = get().game;
    if (!current) return;
    const rng = new DeterministicRNG(current.settings.worldSeed, current.rngCursor + 41);
    const nextChars = { ...current.characters };
    const nextPending = { ...get().uiMeta.pendingEvents };
    let count = 0;
    for (const id of current.dynasty.activeCharacterIds) {
      const c = nextChars[id];
      if (!c || !c.isAlive || c.actedThisYear) continue;
      nextChars[id] = runAutoPilotForCharacter(c, rng);
      delete nextPending[id];
      count += 1;
    }
    soundEngine.play('card');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, rngCursor: rng.getCursor(), characters: nextChars },
      { ...get().uiMeta, pendingEvents: nextPending },
      count > 0 ? `${count} karakter aktif diselesaikan otomatis tahun ini.` : 'Semua karakter aktif sudah bertindak.',
    );
  },

  // ── Tab 2: Studi, Karier, Underworld 18+, Bisnis, Side Hustle ─────────────
  enrollEducation: (characterId, level, major, isNightClass, applyScholarship) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    const lvlDef = EDUCATION_DATA.levels.find((l) => l.id === level);
    if (!char || !lvlDef) return;
    if (char.age < lvlDef.minAge) {
      set({ lastNotice: `Minimal usia ${lvlDef.minAge} th untuk ${lvlDef.label}.` });
      return;
    }
    const hasScholarship = applyScholarship && (char.stats.smarts >= 62 || char.education.gpa >= 3.2);
    const discount = (isNightClass ? 0.9 : 1) * (hasScholarship ? 0.2 : 1);
    const cost = roundTo(lvlDef.annualTuitionPPU * discount, 2);
    if (char.personalCashPPU < cost) {
      set({ lastNotice: `Dana tidak cukup (butuh ${cost.toFixed(1)} PPU).` });
      return;
    }
    const updated: Character = {
      ...char,
      personalCashPPU: roundTo(char.personalCashPPU - cost, 3),
      actedThisYear: true,
      education: {
        ...char.education,
        currentLevel: level,
        major,
        isEnrolled: true,
        isNightClass,
        hasScholarship,
        yearsInCurrentLevel: 0,
      },
      stats: {
        ...char.stats,
        smarts: clamp(char.stats.smarts + 3, 0, 100),
        stress: clamp(char.stats.stress + (isNightClass ? 10 : 4), 0, 100),
      },
    };
    soundEngine.play('happy');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, characters: { ...current.characters, [characterId]: updated } },
      get().uiMeta,
      `${char.firstName} terdaftar di ${lvlDef.label} (${major})${hasScholarship ? ' + Beasiswa!' : ''}.`,
    );
  },

  advanceOrGraduateEducation: (characterId) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char || !char.education.isEnrolled) return;
    if (get().uiMeta.educationFocusYear?.[characterId] === current.currentYear) {
      set({ lastNotice: 'Sudah fokus tahun ini.' });
      return;
    }
    set({ uiMeta: { ...get().uiMeta, educationFocusYear: { ...get().uiMeta.educationFocusYear, [characterId]: current.currentYear } } });
    const lvlDef = EDUCATION_DATA.levels.find((l) => l.id === char.education.currentLevel);
    const required = Math.max(1, Math.ceil((lvlDef?.durationYears ?? 2) * (char.education.isNightClass ? 1.25 : 1)));
    const nextYears = char.education.yearsInCurrentLevel + 1;
    const graduated = nextYears >= required;
    const highest = graduated && getEducationRank(char.education.currentLevel) > getEducationRank(char.education.highestCompleted)
      ? char.education.currentLevel
      : char.education.highestCompleted;
    const updated: Character = {
      ...char,
      actedThisYear: true,
      education: {
        ...char.education,
        yearsInCurrentLevel: nextYears,
        isEnrolled: !graduated,
        highestCompleted: highest,
        gpa: roundTo(clamp(char.education.gpa + (char.stats.smarts > 65 ? 0.1 : 0.02), 2.0, 4.0), 2),
      },
      stats: {
        ...char.stats,
        smarts: clamp(char.stats.smarts + (graduated ? 6 : 3), 0, 100),
        happiness: clamp(char.stats.happiness + (graduated ? 8 : 1), 0, 100),
      },
      milestones: graduated
        ? [...char.milestones.slice(-30), `${current.currentYear}: Lulus ${lvlDef?.label ?? char.education.currentLevel} (${char.education.major ?? 'Umum'})`]
        : char.milestones,
    };
    soundEngine.play(graduated ? 'happy' : 'card');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, characters: { ...current.characters, [characterId]: updated } },
      get().uiMeta,
      graduated ? `Selamat! ${char.firstName} lulus ${lvlDef?.label}.` : `Belajar giat (${nextYears}/${required} th).`,
    );
  },

  earnCertification: (characterId, certId) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    const cert = EDUCATION_DATA.blkAndCertifications.find((c) => c.id === certId);
    if (!char || !cert) return;
    if (char.education.certifications.some((c) => c.id === cert.id)) {
      set({ lastNotice: 'Sertifikasi ini sudah dimiliki.' });
      return;
    }
    if (char.personalCashPPU < cert.costPPU) {
      set({ lastNotice: `Biaya tidak cukup (butuh ${cert.costPPU.toFixed(1)} PPU).` });
      return;
    }
    const salaryBoost = 1 + cert.incomeBoostPct / 100;
    const updated: Character = {
      ...char,
      personalCashPPU: roundTo(char.personalCashPPU - cert.costPPU, 3),
      education: {
        ...char.education,
        certifications: [
          ...char.education.certifications,
          {
            id: cert.id,
            name: cert.name,
            provider: cert.provider as Character['education']['certifications'][number]['provider'],
            yearEarned: current.currentYear,
            incomeBoostPct: cert.incomeBoostPct,
          },
        ],
      },
      career: char.career ? { ...char.career, annualSalaryPPU: roundTo(char.career.annualSalaryPPU * salaryBoost, 2) } : null,
      stats: { ...char.stats, smarts: clamp(char.stats.smarts + 4, 0, 100) },
    };
    soundEngine.play('stamp');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, characters: { ...current.characters, [characterId]: updated } },
      get().uiMeta,
      `Sertifikasi ${cert.name} diraih (+${cert.incomeBoostPct}% gaji).`,
    );
  },

  applyForCareer: (characterId, careerId, underworldMode = 'secret') => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    const def = CAREER_CATALOG.find((c) => c.id === careerId);
    if (!char || !def) return;
    if (char.age < 18) {
      set({ lastNotice: 'Pekerjaan penuh waktu baru terbuka di usia 18 tahun.' });
      return;
    }
    if (char.age < def.minAge) {
      set({ lastNotice: `Usia minimal ${def.minAge} th untuk ${def.title}.` });
      return;
    }
    if (def.minStartYear && current.currentYear < def.minStartYear) {
      set({ lastNotice: `Karier ${def.title} baru tersedia mulai ${def.minStartYear}.` });
      return;
    }
    if (!def.isUnderworld && getEducationRank(char.education.highestCompleted) < getEducationRank(def.minEducation)) {
      set({ lastNotice: `Pendidikan minimal belum terpenuhi untuk ${def.title}.` });
      return;
    }
    if (def.isUnderworld && char.age < 18) {
      set({ lastNotice: 'Jalur 18+ terkunci sebelum usia 18 tahun.' });
      return;
    }
    const lv1 = def.levels[0];
    const certMult = char.education.certifications.reduce((acc, c) => acc + c.incomeBoostPct / 100, 1);
    const rng = new DeterministicRNG(current.settings.worldSeed, current.rngCursor + 71);
    const nextFlags = { ...current.memoryFlags };
    let flagIds = char.memoryFlagIds;
    if (def.isUnderworld) {
      const f = createMemoryFlag(
        {
          key: 'underworld_activity',
          label: `Terlibat ${def.title}`,
          description: `${char.firstName} masuk ke jalur ${def.title} (${underworldMode === 'secret' ? 'rahasia' : 'terbuka'}).`,
          category: 'underworld',
          visibility: underworldMode,
          intensity: 3,
          originCharacter: char,
          yearCreated: current.currentYear,
        },
        rng,
      );
      nextFlags[f.id] = f;
      flagIds = [...flagIds, f.id];
    }

    const updated: Character = {
      ...char,
      actedThisYear: true,
      career: {
        careerId: def.id,
        title: lv1.title,
        clusterId: def.clusterId,
        level: 1,
        yearsInCareer: 0,
        annualSalaryPPU: roundTo(lv1.salaryPPU * certMult, 2),
        performance: 62,
        stress: lv1.stress,
        isRemote: def.clusterId === 2 && current.currentYear >= 2018,
        isUnderworld: Boolean(def.isUnderworld),
        isRetired: false,
      },
      underworld: def.isUnderworld
        ? {
            ...char.underworld,
            isActive: true,
            profession: def.underworldProfession,
            mode: underworldMode,
            heatLevel: clamp(char.underworld.heatLevel + 18, 0, 100),
            exposureRiskAnnual: underworldMode === 'secret' ? 0.14 : 0.9,
          }
        : { ...char.underworld, isActive: false },
      stats: {
        ...char.stats,
        stigma: clamp(char.stats.stigma + (def.isUnderworld && underworldMode === 'public' ? def.stigmaDelta : 0), 0, 100),
      },
      memoryFlagIds: flagIds,
      milestones: [...char.milestones.slice(-30), `${current.currentYear}: Bekerja sebagai ${lv1.title}`],
    };
    soundEngine.play(def.isUnderworld ? 'secret' : 'happy');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, rngCursor: rng.getCursor(), memoryFlags: nextFlags, characters: { ...current.characters, [characterId]: updated } },
      get().uiMeta,
      `${char.firstName} diterima sebagai ${lv1.title}!`,
    );
  },

  workHardAndTryPromotion: (characterId) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char || !char.career || char.career.isRetired) return;
    const def = CAREER_CATALOG.find((c) => c.id === char.career?.careerId);
    const nextPerf = clamp(char.career.performance + 14, 0, 100);
    const canPromote = false as boolean;
    const nextLevel = (canPromote ? char.career.level + 1 : char.career.level) as 1 | 2 | 3 | 4 | 5;
    const lvDef = def?.levels.find((l) => l.level === nextLevel);
    const salary = canPromote && lvDef ? lvDef.salaryPPU : char.career.annualSalaryPPU;
    const bonusPPU = roundTo(salary * (canPromote ? 0.25 : 0.08), 2);
    const dirtyGain = char.underworld.isActive ? roundTo(bonusPPU * 0.7, 2) : 0;

    const updated: Character = {
      ...char,
      actedThisYear: true,
      personalCashPPU: roundTo(char.personalCashPPU + bonusPPU, 3),
      career: {
        ...char.career,
        level: nextLevel,
        title: lvDef?.title ?? char.career.title,
        annualSalaryPPU: salary,
        performance: canPromote ? 68 : nextPerf,
        stress: clamp(char.career.stress + 6, 0, 100),
      },
      underworld: char.underworld.isActive
        ? {
            ...char.underworld,
            dirtyCashPPU: roundTo(char.underworld.dirtyCashPPU + dirtyGain, 2),
            heatLevel: clamp(char.underworld.heatLevel + 8, 0, 100),
            yearsActive: char.underworld.yearsActive + 1,
          }
        : char.underworld,
      stats: {
        ...char.stats,
        happiness: clamp(char.stats.happiness + (canPromote ? 9 : 1), 0, 100),
        stress: clamp(char.stats.stress + 8, 0, 100),
        reputation: clamp(char.stats.reputation + (canPromote ? 6 : 2), 0, 100),
      },
    };
    soundEngine.play(canPromote ? 'happy' : 'coin');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, characters: { ...current.characters, [characterId]: updated } },
      get().uiMeta,
      canPromote
        ? `Promosi! Kini Level ${nextLevel}: ${lvDef?.title} (+bonus ${bonusPPU.toFixed(1)} PPU).`
        : `Kinerja meningkat (${nextPerf}/100) + bonus ${bonusPPU.toFixed(1)} PPU.`,
    );
  },

  resignOrRetireCareer: (characterId, retire = false) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char || !char.career) return;
    const updated: Character = {
      ...char,
      career: retire
        ? { ...char.career, isRetired: true, retiredYear: current.currentYear, stress: 5 }
        : null,
      underworld: { ...char.underworld, isActive: false },
    };
    soundEngine.play('card');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, characters: { ...current.characters, [characterId]: updated } },
      get().uiMeta,
      retire ? `${char.firstName} resmi pensiun.` : `${char.firstName} mengundurkan diri dari pekerjaan.`,
    );
  },

  setUnderworldMode: (characterId, mode) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char) return;
    const updated: Character = {
      ...char,
      underworld: { ...char.underworld, mode, exposureRiskAnnual: mode === 'secret' ? 0.14 : 0.9 },
      stats: {
        ...char.stats,
        stigma: mode === 'public' ? clamp(char.stats.stigma + 15, 0, 100) : char.stats.stigma,
      },
    };
    soundEngine.play('secret');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, characters: { ...current.characters, [characterId]: updated } },
      get().uiMeta,
      `Mode dunia bawah diubah ke ${mode === 'secret' ? 'Rahasia' : 'Terbuka'}.`,
    );
  },

  launderDirtyCash: (characterId, amountPPU) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char || char.underworld.dirtyCashPPU <= 0) return;
    const amt = Math.min(amountPPU, char.underworld.dirtyCashPPU);
    const clean = roundTo(amt * 0.78, 2);
    const updated: Character = {
      ...char,
      personalCashPPU: roundTo(char.personalCashPPU + clean, 3),
      underworld: {
        ...char.underworld,
        dirtyCashPPU: roundTo(char.underworld.dirtyCashPPU - amt, 2),
        launderedPPU: roundTo(char.underworld.launderedPPU + clean, 2),
        heatLevel: clamp(char.underworld.heatLevel + 10, 0, 100),
      },
    };
    soundEngine.play('coin');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, characters: { ...current.characters, [characterId]: updated } },
      get().uiMeta,
      `Berhasil mencuci ${clean.toFixed(1)} PPU ke dompet bersih (potongan 22%).`,
    );
  },

  advanceExitStrategy: (characterId) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char || !char.underworld.isActive) return;
    const cost = 5;
    if (char.personalCashPPU < cost) {
      set({ lastNotice: `Butuh ${cost} PPU untuk menyiapkan Exit Strategy.` });
      return;
    }
    const nextProg = clamp(char.underworld.exitStrategyProgress + 34, 0, 100);
    const exited = nextProg >= 100;
    const updated: Character = {
      ...char,
      personalCashPPU: roundTo(char.personalCashPPU - cost, 3),
      career: exited
        ? {
            careerId: 'biz_entrepreneur',
            title: 'Pemilik Usaha Sah',
            clusterId: 4,
            level: 1,
            yearsInCareer: 0,
            annualSalaryPPU: 16,
            performance: 65,
            stress: 30,
            isRemote: false,
            isUnderworld: false,
            isRetired: false,
          }
        : char.career,
      underworld: {
        ...char.underworld,
        exitStrategyProgress: nextProg,
        isActive: !exited,
        heatLevel: exited ? Math.max(0, char.underworld.heatLevel - 40) : Math.max(0, char.underworld.heatLevel - 10),
      },
    };
    soundEngine.play(exited ? 'happy' : 'stamp');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, characters: { ...current.characters, [characterId]: updated } },
      get().uiMeta,
      exited ? `${char.firstName} berhasil keluar ke kehidupan sah!` : `Progres Exit Strategy: ${nextProg}%.`,
    );
  },

  doSideHustle: (characterId, hustleId) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    const hustle = SIDE_HUSTLES.find((h) => h.id === hustleId);
    if (!char || !hustle) return;
    if (char.age < 15) {
      set({ lastNotice: 'Usia di bawah 15 tahun belum boleh bekerja.' });
      return;
    }
    if (char.age < hustle.minAge || current.currentYear < hustle.minYear) {
      set({ lastNotice: `${hustle.label} belum tersedia untuk usia/era ini.` });
      return;
    }
    const updated: Character = {
      ...char,
      personalCashPPU: roundTo(char.personalCashPPU + hustle.payPPU, 3),
      stats: {
        ...char.stats,
        stress: clamp(char.stats.stress + hustle.stress, 0, 100),
        health: clamp(char.stats.health + hustle.health, 0, 100),
      },
    };
    soundEngine.play('coin');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, characters: { ...current.characters, [characterId]: updated } },
      get().uiMeta,
      `${hustle.label}: +${hustle.payPPU.toFixed(1)} PPU ke dompet pribadi.`,
    );
  },

  foundFamilyBusiness: (characterId, name, sector, capitalPPU) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char) return;
    if (char.personalCashPPU < capitalPPU || capitalPPU < 10) {
      set({ lastNotice: 'Modal minimal 10 PPU dan saldo harus cukup.' });
      return;
    }
    const biz = {
      id: `biz_${Date.now().toString(36)}`,
      name: name.trim() || `Usaha Keluarga ${current.dynasty.familyName}`,
      sector,
      foundedYear: current.currentYear,
      valuationPPU: roundTo(capitalPPU * 1.15, 2),
      annualProfitPPU: roundTo(capitalPPU * 0.14, 2),
      familyOwnershipPct: 100,
      ceoCharacterId: characterId,
      isPubliclyListed: false,
      debtPPU: 0,
      healthScore: 80,
    };
    soundEngine.play('happy');
    commitGameAndMeta(
      set,
      get().activeSlot,
      {
        ...current,
        characters: {
          ...current.characters,
          [characterId]: { ...char, personalCashPPU: roundTo(char.personalCashPPU - capitalPPU, 3) },
        },
        dynasty: { ...current.dynasty, businesses: [...current.dynasty.businesses, biz] },
      },
      get().uiMeta,
      `Bisnis "${biz.name}" berdiri dengan modal ${capitalPPU.toFixed(1)} PPU!`,
    );
  },

  recruitCeoToBusiness: (businessId, characterId) => {
    const current = get().game;
    if (!current || !current.characters[characterId]) return;
    const businesses = current.dynasty.businesses.map((b) =>
      b.id === businessId ? { ...b, ceoCharacterId: characterId } : b,
    );
    soundEngine.play('tap');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, dynasty: { ...current.dynasty, businesses } },
      get().uiMeta,
      `${current.characters[characterId].firstName} ditunjuk sebagai pimpinan bisnis.`,
    );
  },

  // ── Tab 3: Keluarga, Cinta, Poligami, Anak/Adopsi & Wasiat ─────────────────
  refreshDatingCandidates: (characterId) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char) return;
    const pool = generateDatingPoolForCharacter(char, current);
    const nextMeta = { ...get().uiMeta, datingPools: { ...get().uiMeta.datingPools, [characterId]: pool } };
    writeSlotToStorage(get().activeSlot, current, nextMeta);
    soundEngine.play('card');
    set({ uiMeta: nextMeta, lastNotice: '3 kandidat baru ditemukan sesuai orientasi & era.' });
  },

  dateOrMarryCandidate: (characterId, candidate, options) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char) return;
    const receptionCost =
      options.asSpouse
        ? options.receptionScale === 'royal'
          ? 35
          : options.receptionScale === 'grand'
          ? 18
          : options.receptionScale === 'modest'
          ? 8
          : 2
        : 0;
    if (char.personalCashPPU < receptionCost) {
      set({ lastNotice: `Biaya resepsi butuh ${receptionCost} PPU.` });
      return;
    }

    const rng = new DeterministicRNG(current.settings.worldSeed, current.rngCursor + 88);
    const partnerId = rng.id('char');
    const partnerLast = options.sharedSurname ? char.lastName : candidate.lastName;
    const partner: Character = {
      id: partnerId,
      firstName: candidate.firstName,
      lastName: partnerLast,
      gender: candidate.gender,
      orientation: candidate.orientation,
      country: candidate.country,
      region: candidate.region,
      originRegion: candidate.region,
      hasKtp: true,
      birthYear: current.currentYear - candidate.age,
      isAlive: true,
      age: candidate.age,
      generation: char.generation,
      slotMode: 'passive',
      actedThisYear: false,
      dna: candidate.dna,
      stats: {
        health: rng.int(72, 92),
        happiness: rng.int(68, 90),
        smarts: rng.int(54, 86),
        looks: candidate.charmScore,
        reputation: 55,
        stigma: 0,
        stress: 18,
      },
      traits: generateInitialTraits(rng),
      parentingReceived: 'warm',
      personalCashPPU: candidate.wealthPPU,
      personalDebtPPU: 0,
      annualLivingExpensePPU: 5.5,
      holdings: [],
      fireStatus: {
        isAchieved: false,
        annualLivingExpensePPU: 5.5,
        annualPassiveIncomePPU: 0,
        totalNetWorthPPU: candidate.wealthPPU,
        fireNumberPPU: 137.5,
        progressPct: roundTo((candidate.wealthPPU / 137.5) * 100, 1),
      },
      education: {
        currentLevel: 'bachelor_s1',
        highestCompleted: 'high_school',
        isEnrolled: false,
        isNightClass: false,
        hasScholarship: false,
        yearsInCurrentLevel: 0,
        gpa: 3.3,
        certifications: [],
      },
      career: {
        careerId: 'starter_partner',
        title: candidate.jobTitle,
        clusterId: 4,
        level: 1,
        yearsInCareer: 2,
        annualSalaryPPU: 12,
        performance: 70,
        stress: 26,
        isRemote: false,
        isUnderworld: false,
        isRetired: false,
      },
      underworld: {
        isActive: false,
        mode: 'secret',
        heatLevel: 0,
        exposureRiskAnnual: 0,
        launderedPPU: 0,
        dirtyCashPPU: 0,
        yearsActive: 0,
        exitStrategyProgress: 0,
        isInPrison: false,
        prisonYearsRemaining: 0,
        hasCriminalRecord: false,
      },
      parentIds: [],
      childrenIds: [],
      relationships: [
        {
          targetCharacterId: characterId,
          role: options.asSpouse ? 'spouse' : 'partner',
          closeness: 76,
          trust: options.partnerConsent !== false ? 78 : 52,
          parentalBlessing: options.parentalBlessing ?? candidate.parentalBlessingLikely,
          partnerConsent: options.partnerConsent ?? true,
          arrangement: options.arrangement ?? 'together',
          allowanceSharePPU: 2.5,
          timeAllocation: 50,
          sinceYear: current.currentYear,
          sharedSurname: options.sharedSurname,
          receptionScale: options.receptionScale,
        },
      ],
      polyHarmony: { harmonyScore: 100, isActive: false, partnerCount: 1, arrangement: 'together' },
      will: { lastUpdatedYear: current.currentYear, allocations: [], charityDonationPct: 0, notes: 'Surat wasiat awal.' },
      memoryFlagIds: [],
      milestones: [`${current.currentYear}: ${options.asSpouse ? 'Menikah' : 'Berpacaran'} dengan ${char.firstName}.`],
      isPromotedSpouse: false,
      personalLifeExpectancyBonus: 0,
    };

    const updatedChar = updatePolyHarmony({
      ...char,
      personalCashPPU: roundTo(char.personalCashPPU - receptionCost, 3),
      relationships: [
        ...char.relationships,
        {
          targetCharacterId: partnerId,
          role: options.asSpouse ? 'spouse' : 'partner',
          closeness: 78,
          trust: options.partnerConsent !== false ? 78 : 52,
          parentalBlessing: options.parentalBlessing ?? candidate.parentalBlessingLikely,
          partnerConsent: options.partnerConsent ?? true,
          arrangement: options.arrangement ?? 'together',
          allowanceSharePPU: 2.5,
          timeAllocation: 50,
          sinceYear: current.currentYear,
          sharedSurname: options.sharedSurname,
          receptionScale: options.receptionScale,
        },
      ],
      stats: { ...char.stats, happiness: clamp(char.stats.happiness + 14, 0, 100) },
      milestones: [
        ...char.milestones.slice(-30),
        `${current.currentYear}: ${options.asSpouse ? 'Menikah' : 'Mulai berkencan'} dengan ${partner.firstName} ${partner.lastName}.`,
      ],
    });

    const nextPools = { ...get().uiMeta.datingPools };
    delete nextPools[characterId];
    soundEngine.play('happy');
    commitGameAndMeta(
      set,
      get().activeSlot,
      {
        ...current,
        rngCursor: rng.getCursor(),
        usedDnaHashes: [...current.usedDnaHashes, candidate.dna.dnaHash],
        characters: { ...current.characters, [characterId]: updatedChar, [partnerId]: partner },
      },
      { ...get().uiMeta, datingPools: nextPools },
      options.asSpouse
        ? `Selamat! ${char.firstName} & ${partner.firstName} resmi menikah!`
        : `${char.firstName} mulai menjalin hubungan dengan ${partner.firstName}.`,
    );
  },

  updatePartnerLink: (characterId, partnerId, patch) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char) return;
    const updated = updatePolyHarmony({
      ...char,
      relationships: char.relationships.map((r) =>
        r.targetCharacterId === partnerId ? { ...r, ...patch } : r,
      ),
    });
    soundEngine.play('tap');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, characters: { ...current.characters, [characterId]: updated } },
      get().uiMeta,
      'Pengaturan hubungan diperbarui.',
    );
  },

  divorceOrReconcile: (characterId, partnerId, action) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    const partner = current.characters[partnerId];
    if (!char || !partner) return;
    const updateLinks = (c: Character, targetId: string) =>
      updatePolyHarmony({
        ...c,
        relationships: c.relationships.map((r) => {
          if (r.targetCharacterId !== targetId) return r;
          if (action === 'divorce') {
            return { ...r, role: r.role === 'spouse' ? 'ex_spouse' : 'ex_partner', endedYear: current.currentYear, closeness: clamp(r.closeness - 25, 0, 100) };
          }
          return { ...r, role: 'spouse', endedYear: undefined, reconciledCount: (r.reconciledCount ?? 0) + 1, closeness: clamp(r.closeness + 22, 0, 100), trust: clamp(r.trust + 12, 0, 100) };
        }),
      });
    soundEngine.play(action === 'divorce' ? 'crisis' : 'happy');
    commitGameAndMeta(
      set,
      get().activeSlot,
      {
        ...current,
        characters: {
          ...current.characters,
          [characterId]: updateLinks(char, partnerId),
          [partnerId]: updateLinks(partner, characterId),
        },
      },
      get().uiMeta,
      action === 'divorce' ? `${char.firstName} berpisah dengan ${partner.firstName}.` : `${char.firstName} rujuk kembali dengan ${partner.firstName}!`,
    );
  },

  haveOrAdoptChild: (characterId, mode) => {
    const current = get().game;
    if (!current) return;
    const parent = current.characters[characterId];
    if (!parent) return;
    const adoptCost = mode === 'adopt' ? 6 : 1.5;
    if (parent.personalCashPPU < adoptCost) {
      set({ lastNotice: `Biaya ${mode === 'adopt' ? 'adopsi' : 'persalinan'} butuh ${adoptCost} PPU.` });
      return;
    }
    const rng = new DeterministicRNG(current.settings.worldSeed, current.rngCursor + 113);
    const partnerLink = parent.relationships.find((r) => r.role === 'spouse' || r.role === 'partner');
    const partner = partnerLink ? current.characters[partnerLink.targetCharacterId] : undefined;
    const childGender = rng.pick(['male', 'female'] as const);
    const { firstName } = pickRandomName(rng, childGender, parent.country, parent.region);
    const usedHashes = new Set(current.usedDnaHashes);
    const childAge = mode === 'adopt' ? rng.int(1, 7) : 0;
    const childDna = generateUniqueAvatarDNA({
      baseSeed: current.settings.worldSeed + current.currentYear * 53 + parent.childrenIds.length * 101,
      birthYear: current.currentYear - childAge,
      country: parent.country,
      gender: childGender,
      generation: parent.generation + 1,
      usedDnaHashes: usedHashes,
      parentDNAs: mode === 'bio' ? [parent.dna, partner?.dna] : undefined,
      siblingSalt: parent.childrenIds.length + 1,
    });
    const childId = rng.id('char');
    const child: Character = {
      id: childId,
      firstName,
      lastName: parent.lastName,
      gender: childGender,
      orientation: rng.chance(0.84) ? 'heterosexual' : rng.pick(['bisexual', 'homosexual']),
      country: parent.country,
      region: parent.region,
      originRegion: parent.originRegion,
      originCity: parent.originCity,
      hasKtp: false,
      birthYear: current.currentYear - childAge,
      isAlive: true,
      age: childAge,
      generation: parent.generation + 1,
      slotMode: 'passive',
      actedThisYear: false,
      dna: childDna,
      stats: {
        health: rng.int(80, 96),
        happiness: rng.int(75, 95),
        smarts: rng.int(50, 82),
        looks: childDna.geneticAttractiveness,
        reputation: 50,
        stigma: 0,
        stress: 5,
      },
      traits: generateInitialTraits(rng),
      parentingReceived: 'warm',
      personalCashPPU: 0,
      personalDebtPPU: 0,
      annualLivingExpensePPU: 1.5,
      holdings: [],
      fireStatus: { isAchieved: false, annualLivingExpensePPU: 1.5, annualPassiveIncomePPU: 0, totalNetWorthPPU: 0, fireNumberPPU: 37.5, progressPct: 0 },
      education: {
        currentLevel: childAge >= 6 ? 'elementary' : 'none',
        highestCompleted: 'none',
        isEnrolled: childAge >= 6,
        isNightClass: false,
        hasScholarship: false,
        yearsInCurrentLevel: 0,
        gpa: 3.4,
        certifications: [],
      },
      career: null,
      underworld: { isActive: false, mode: 'secret', heatLevel: 0, exposureRiskAnnual: 0, launderedPPU: 0, dirtyCashPPU: 0, yearsActive: 0, exitStrategyProgress: 0, isInPrison: false, prisonYearsRemaining: 0, hasCriminalRecord: false },
      parentIds: partner ? [parent.id, partner.id] : [parent.id],
      childrenIds: [],
      relationships: [parent, ...(partner ? [partner] : [])].map((p) => ({ targetCharacterId: p.id, role: 'parent' as const, closeness: 90, trust: 90, sinceYear: current.currentYear })),
      polyHarmony: { harmonyScore: 100, isActive: false, partnerCount: 0, arrangement: 'together' },
      will: { lastUpdatedYear: current.currentYear, allocations: [], charityDonationPct: 0, notes: '' },
      memoryFlagIds: [],
      milestones: [`${current.currentYear}: ${mode === 'adopt' ? 'Diadopsi' : 'Lahir'} dalam keluarga ${parent.lastName}.`],
      isPromotedSpouse: false,
      personalLifeExpectancyBonus: 0,
    };

    const nextChars: Record<string, Character> = {
      ...current.characters,
      [childId]: child,
      [parent.id]: {
        ...parent,
        personalCashPPU: roundTo(parent.personalCashPPU - adoptCost, 3),
        childrenIds: [...parent.childrenIds, childId],
        relationships: [
          ...parent.relationships,
          { targetCharacterId: childId, role: mode === 'adopt' ? 'adopted_child' : 'child', closeness: 92, trust: 90, sinceYear: current.currentYear },
        ],
        stats: { ...parent.stats, happiness: clamp(parent.stats.happiness + 16, 0, 100) },
      },
    };
    if (partner) {
      nextChars[partner.id] = {
        ...partner,
        childrenIds: [...partner.childrenIds, childId],
        relationships: [
          ...partner.relationships,
          { targetCharacterId: childId, role: mode === 'adopt' ? 'adopted_child' : 'child', closeness: 90, trust: 90, sinceYear: current.currentYear },
        ],
      };
    }

    soundEngine.play('happy');
    commitGameAndMeta(
      set,
      get().activeSlot,
      {
        ...current,
        rngCursor: rng.getCursor(),
        usedDnaHashes: Array.from(usedHashes),
        characters: nextChars,
        dynasty: {
          ...current.dynasty,
          totalGenerationsReached: Math.max(current.dynasty.totalGenerationsReached, child.generation),
        },
      },
      get().uiMeta,
      mode === 'adopt'
        ? `${child.firstName} resmi diadopsi ke keluarga ${parent.lastName}!`
        : `Kelahiran bahagia! ${child.firstName} ${child.lastName} lahir (Gen ${child.generation}).`,
    );
  },

  updateWill: (characterId, will) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char) return;
    const normalized = normalizeWillDocument({ ...will, lastUpdatedYear: current.currentYear }, current.characters);
    soundEngine.play('stamp');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, characters: { ...current.characters, [characterId]: { ...char, will: normalized } } },
      get().uiMeta,
      'Surat wasiat diperbarui & dinormalisasi (total 100%).',
    );
  },

  // ── Tab 4: Investasi, Properti Tanpa Batas, Kendaraan, Legacy, Story ───────
  buyCatalogInstrument: (characterId, entry, quantity) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char) return;
    let assets = current.marketAssets;
    let target = assets.find((a) => a.id === entry.id || a.symbol === entry.symbol);
    if (!target) {
      target = {
        id: entry.id,
        symbol: entry.symbol,
        name: entry.name,
        assetClass: entry.assetClass,
        launchYear: entry.launchYear,
        pricePPU: entry.basePricePPU,
        previousPricePPU: entry.basePricePPU,
        expectedAnnualReturn: entry.expectedAnnualReturn,
        volatility: entry.volatility,
        annualYieldRate: entry.annualYieldRate,
        unlimitedUnits: true,
        priceHistoryPPU: [entry.basePricePPU],
      };
      assets = [...assets, target];
    }
    const res = buyAssetForCharacter(char, target, quantity, current.currentYear);
    if (!res.ok) {
      set({ lastNotice: res.error ?? 'Pembelian gagal.' });
      return;
    }
    const synced = syncHoldingsAndPayYield(res.character, assets);
    soundEngine.play('coin');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, marketAssets: assets, characters: { ...current.characters, [characterId]: synced.character } },
      get().uiMeta,
      `Beli ${quantity}x ${target.symbol} berhasil.`,
    );
  },

  buyCatalogProperty: (characterId, prop, customLabel) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char) return;
    let assets = current.marketAssets;
    let target: MarketAsset | undefined = assets.find((a) => a.id === prop.id);
    if (!target) {
      target = {
        id: prop.id,
        symbol: prop.symbol,
        name: prop.name,
        assetClass: 'property',
        launchYear: 1950,
        pricePPU: prop.pricePPU,
        previousPricePPU: prop.pricePPU,
        expectedAnnualReturn: prop.appreciationRate,
        volatility: 0.08,
        annualYieldRate: prop.annualYieldRate,
        unlimitedUnits: true,
        priceHistoryPPU: [prop.pricePPU],
      };
      assets = [...assets, target];
    }
    const res = buyAssetForCharacter(char, target, 1, current.currentYear, customLabel || prop.name);
    if (!res.ok) {
      set({ lastNotice: res.error ?? 'Pembelian properti gagal.' });
      return;
    }
    soundEngine.play('stamp');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, marketAssets: assets, characters: { ...current.characters, [characterId]: res.character } },
      get().uiMeta,
      `Properti "${customLabel || prop.name}" dibeli (tanpa batas 2 unit!).`,
    );
  },

  togglePropertyRented: (characterId, holdingId) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    if (!char) return;
    const holdings = char.holdings.map((h) =>
      h.id === holdingId ? { ...h, isRented: h.isRented === false ? true : false } : h,
    );
    soundEngine.play('tap');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, characters: { ...current.characters, [characterId]: { ...char, holdings } } },
      get().uiMeta,
      'Status sewa properti diperbarui.',
    );
  },

  buyVehicle: (characterId, vehicleId) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    const veh = ASSETS_DATA.vehicles.find((v) => v.id === vehicleId);
    if (!char || !veh) return;
    if (char.personalCashPPU < veh.pricePPU) {
      set({ lastNotice: `Saldo tidak cukup untuk ${veh.name}.` });
      return;
    }
    const record = {
      id: `veh_${Date.now().toString(36)}`,
      vehicleId: veh.id,
      name: veh.name,
      ownerId: characterId,
      acquiredYear: current.currentYear,
      pricePPU: veh.pricePPU,
      happinessBonus: veh.happinessBonus,
      looksBonus: veh.looksBonus,
    };
    const updated: Character = {
      ...char,
      personalCashPPU: roundTo(char.personalCashPPU - veh.pricePPU, 3),
      stats: {
        ...char.stats,
        happiness: clamp(char.stats.happiness + veh.happinessBonus, 0, 100),
        looks: clamp(char.stats.looks + veh.looksBonus, 0, 100),
      },
    };
    soundEngine.play('coin');
    commitGameAndMeta(
      set,
      get().activeSlot,
      { ...current, characters: { ...current.characters, [characterId]: updated } },
      { ...get().uiMeta, ownedVehicles: [...get().uiMeta.ownedVehicles, record] },
      `${veh.name} masuk garasi!`,
    );
  },

  buyStoryItem: (characterId, storyId) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    const item = ASSETS_DATA.thingsWithAStory.find((s) => s.id === storyId);
    if (!char || !item) return;
    if (char.personalCashPPU < item.pricePPU) {
      set({ lastNotice: `Saldo tidak cukup untuk ${item.name}.` });
      return;
    }
    const rng = new DeterministicRNG(current.settings.worldSeed, current.rngCursor + 127);
    const flag = createMemoryFlag(
      {
        key: item.echoFlagKey,
        label: item.name,
        description: item.description,
        category: 'legacy',
        visibility: 'public',
        intensity: 2,
        originCharacter: char,
        yearCreated: current.currentYear,
        tags: ['story_item', item.origin],
      },
      rng,
    );
    const record = {
      id: `story_${Date.now().toString(36)}`,
      storyId: item.id,
      name: item.name,
      origin: item.origin,
      ownerId: characterId,
      acquiredYear: current.currentYear,
      prestigeBonus: item.prestigeBonus,
      description: item.description,
      echoFlagKey: item.echoFlagKey,
    };
    soundEngine.play('stamp');
    commitGameAndMeta(
      set,
      get().activeSlot,
      {
        ...current,
        rngCursor: rng.getCursor(),
        memoryFlags: { ...current.memoryFlags, [flag.id]: flag },
        dynasty: { ...current.dynasty, familyPrestige: current.dynasty.familyPrestige + item.prestigeBonus },
        characters: {
          ...current.characters,
          [characterId]: {
            ...char,
            personalCashPPU: roundTo(char.personalCashPPU - item.pricePPU, 3),
            memoryFlagIds: [...char.memoryFlagIds, flag.id],
          },
        },
      },
      { ...get().uiMeta, ownedStories: [...get().uiMeta.ownedStories, record] },
      `Pusaka "${item.name}" ditambahkan ke arsip dinasti (+${item.prestigeBonus} prestise).`,
    );
  },

  transferTreasury: (characterId, direction, amountPPU) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    const amt = roundTo(Math.max(0, amountPPU), 2);
    if (!char || amt <= 0) return;
    if (direction === 'deposit' && char.personalCashPPU < amt) {
      set({ lastNotice: 'Saldo dompet pribadi tidak cukup.' });
      return;
    }
    if (direction === 'withdraw' && current.dynasty.familyTreasuryPPU < amt) {
      set({ lastNotice: 'Saldo Kas Keluarga tidak cukup.' });
      return;
    }
    const delta = direction === 'deposit' ? -amt : amt;
    soundEngine.play('coin');
    commitGameAndMeta(
      set,
      get().activeSlot,
      {
        ...current,
        characters: {
          ...current.characters,
          [characterId]: { ...char, personalCashPPU: roundTo(char.personalCashPPU + delta, 3) },
        },
        dynasty: {
          ...current.dynasty,
          familyTreasuryPPU: roundTo(current.dynasty.familyTreasuryPPU - delta, 3),
        },
      },
      get().uiMeta,
      direction === 'deposit' ? `Setor ${amt} PPU ke Kas Keluarga.` : `Tarik ${amt} PPU ke Dompet Pribadi.`,
    );
  },

  fundLegacyProject: (characterId, templateId, amountPPU, useTreasury) => {
    const current = get().game;
    if (!current) return;
    const char = current.characters[characterId];
    const tpl = LEGACY_PROJECT_TEMPLATES.find((t) => t.id === templateId);
    if (!char || !tpl) return;
    const amt = roundTo(Math.max(1, amountPPU), 2);
    if (useTreasury ? current.dynasty.familyTreasuryPPU < amt : char.personalCashPPU < amt) {
      set({ lastNotice: 'Dana tidak mencukupi untuk menyetor proyek legacy.' });
      return;
    }
    const existing = current.dynasty.legacyProjects.find((p) => p.type === tpl.type);
    const projects = existing
      ? current.dynasty.legacyProjects.map((p) =>
          p.type === tpl.type
            ? { ...p, investedPPU: roundTo(p.investedPPU + amt, 2), isCompleted: p.investedPPU + amt >= p.targetCostPPU }
            : p,
        )
      : [
          ...current.dynasty.legacyProjects,
          {
            id: `leg_${tpl.type}_${current.currentYear}`,
            type: tpl.type,
            name: tpl.name,
            foundedYear: current.currentYear,
            founderCharacterId: characterId,
            investedPPU: amt,
            targetCostPPU: tpl.targetCostPPU,
            level: 1,
            isCompleted: amt >= tpl.targetCostPPU,
            prestigeBonus: tpl.prestigeBonus,
            lifeExpectancyBonus: tpl.lifeExpectancyBonus,
            educationBonus: tpl.educationBonus,
          },
        ];
    soundEngine.play('happy');
    commitGameAndMeta(
      set,
      get().activeSlot,
      {
        ...current,
        characters: useTreasury
          ? current.characters
          : { ...current.characters, [characterId]: { ...char, personalCashPPU: roundTo(char.personalCashPPU - amt, 3) } },
        dynasty: {
          ...current.dynasty,
          familyTreasuryPPU: useTreasury ? roundTo(current.dynasty.familyTreasuryPPU - amt, 3) : current.dynasty.familyTreasuryPPU,
          legacyProjects: projects,
          familyPrestige: current.dynasty.familyPrestige + (amt >= tpl.targetCostPPU ? tpl.prestigeBonus : 4),
        },
      },
      get().uiMeta,
      `Setor ${amt} PPU ke ${tpl.name}.`,
    );
  },

  exportSaveJSON: () => {
    const current = get().game;
    if (!current) return null;
    const payload = {
      format: 'jejak-masa-save',
      schemaVersion: GAME_STATE_SCHEMA_VERSION,
      exportedAtISO: new Date().toISOString(),
      state: current,
      uiMeta: get().uiMeta,
    };
    return JSON.stringify(payload, null, 2);
  },

  importSaveJSON: (rawJson, targetSlot) => {
    try {
      const parsed = JSON.parse(rawJson) as { state?: GameState; uiMeta?: Partial<GameUIMeta> } & Partial<GameState>;
      const candidate = parsed.state ?? (parsed as GameState);
      if (!candidate || !candidate.characters || !candidate.dynasty || !candidate.settings) {
        return { ok: false, error: 'Struktur JSON tidak valid untuk save Jejak Masa.' };
      }
      const repaired = validateAndRepairGameState(candidate).state;
      const meta: GameUIMeta = parsed.uiMeta ? { ...createEmptyUIMeta(), ...parsed.uiMeta } : createEmptyUIMeta();
      const slot = targetSlot ?? get().activeSlot;
      writeSlotToStorage(slot, repaired, meta);
      set({
        game: repaired,
        uiMeta: meta,
        activeSlot: slot,
        slots: buildSlotSummaries(),
        lastNotice: `Import JSON berhasil ke Slot ${slot} (${repaired.dynasty.familyName}, ${repaired.currentYear}).`,
      });
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membaca JSON.';
      return { ok: false, error: msg };
    }
  },

  clearNotice: () => set({ lastNotice: null }),
}));

// Penjaga terpusat: aksi karakter diabaikan bila targetnya sudah wafat.
const GUARDED_ACTIONS = [
  'promoteToActive', 'buyAsset', 'sellHolding', 'addTestSecretFlag', 'resolveActiveEvent', 'performQuickAction',
  'autoPilotCharacterThisYear', 'enrollEducation', 'advanceOrGraduateEducation', 'earnCertification',
  'applyForCareer', 'workHardAndTryPromotion', 'resignOrRetireCareer', 'setUnderworldMode', 'launderDirtyCash',
  'advanceExitStrategy', 'doSideHustle', 'foundFamilyBusiness', 'recruitCeoToBusiness', 'refreshDatingCandidates',
  'dateOrMarryCandidate', 'updatePartnerLink', 'divorceOrReconcile', 'haveOrAdoptChild', 'updateWill',
  'buyCatalogInstrument', 'buyCatalogProperty', 'togglePropertyRented', 'buyVehicle', 'buyStoryItem',
  'transferTreasury', 'fundLegacyProject', 'urusKtp',
] as const;

const INVEST_ACTIONS: readonly string[] = ['buyAsset', 'buyCatalogInstrument', 'buyCatalogProperty'];

const MIN_AGE: Partial<Record<(typeof GUARDED_ACTIONS)[number], number>> = {
  performQuickAction: 4, earnCertification: 15, buyVehicle: 17, applyForCareer: 18, workHardAndTryPromotion: 18,
  setUnderworldMode: 18, launderDirtyCash: 18, foundFamilyBusiness: 18, refreshDatingCandidates: 18,
  dateOrMarryCandidate: 18, haveOrAdoptChild: 18, updateWill: 18, transferTreasury: 18, fundLegacyProject: 18,
};

useGameStore.setState(
  Object.fromEntries(
    GUARDED_ACTIONS.map((name) => {
      const action = useGameStore.getState()[name] as (...args: unknown[]) => void;
      const guarded = (...args: unknown[]) => {
        const id = args[name === 'recruitCeoToBusiness' ? 1 : 0] as string;
        const target = useGameStore.getState().game?.characters[id];
        if (target?.isAlive === false) return;
        if (target && INVEST_ACTIONS.includes(name) && !canInvest(target)) {
          useGameStore.setState({ lastNotice: `${KTP_LOCK_TEXT}.` });
          return;
        }
        const minAge = MIN_AGE[name];
        if (target && minAge && target.age < minAge) {
          useGameStore.setState({
            lastNotice: `${target.firstName} masih ${target.age} tahun. Itu urusan nanti, saat usianya ${minAge}.`,
          });
          return;
        }
        action(...args);
      };
      return [name, guarded];
    }),
  ),
);

/** Simpan paksa saat aplikasi disembunyikan/ditutup (termasuk `pause` Android). */
export function flushSave(): void {
  const { game, uiMeta, activeSlot } = useGameStore.getState();
  if (game) writeSlotToStorage(activeSlot, game, uiMeta);
}
