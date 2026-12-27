import { create } from 'zustand';
import {
  GAME_STATE_SCHEMA_VERSION,
  type GameState,
  type NewGameConfig,
  type SaveSlotSummary,
} from '../types/index.ts';
import {
  buyAssetForCharacter,
  createInitialGameState,
  createMemoryFlag,
  DeterministicRNG,
  processYearTurn,
  promoteCharacterToActive,
  sellHoldingForCharacter,
  validateAndRepairGameState,
} from '../engine/index.ts';

export type SaveSlotIndex = 1 | 2 | 3;

const STORAGE_PREFIX = 'jejak_masa_save_slot_';
const ACTIVE_SLOT_KEY = 'jejak_masa_active_slot';

function getSlotStorageKey(slot: SaveSlotIndex): string {
  return `${STORAGE_PREFIX}${slot}`;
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

function writeSlotToStorage(slot: SaveSlotIndex, state: GameState): boolean {
  if (!canUseStorage()) return false;
  try {
    window.localStorage.setItem(getSlotStorageKey(slot), JSON.stringify(state));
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

export interface GameStore {
  game: GameState | null;
  activeSlot: SaveSlotIndex;
  slots: SaveSlotSummary[];
  lastNotice: string | null;

  startNewGame: (config: NewGameConfig, slot?: SaveSlotIndex) => void;
  advanceYear: (years?: number, autoPilotUnactedActive?: boolean) => void;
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

  exportSaveJSON: () => string | null;
  importSaveJSON: (rawJson: string, targetSlot?: SaveSlotIndex) => { ok: boolean; error?: string };
  clearNotice: () => void;
}

const bootSlot = getInitialActiveSlot();
const bootGame = readSlotFromStorage(bootSlot);

export const useGameStore = create<GameStore>((set, get) => ({
  game: bootGame,
  activeSlot: bootSlot,
  slots: buildSlotSummaries(),
  lastNotice: null,

  startNewGame: (config, slot) => {
    const targetSlot = slot ?? get().activeSlot;
    const nextGame = createInitialGameState(config);
    writeSlotToStorage(targetSlot, nextGame);
    set({
      game: nextGame,
      activeSlot: targetSlot,
      slots: buildSlotSummaries(),
      lastNotice: `Dinasti ${nextGame.dynasty.familyName} dibuat di Slot ${targetSlot}.`,
    });
  },

  advanceYear: (years = 1, autoPilotUnactedActive = true) => {
    const current = get().game;
    if (!current) return;
    const steps = Math.max(1, Math.min(100, Math.floor(years)));
    let next = current;
    for (let i = 0; i < steps; i += 1) {
      next = processYearTurn(next, { autoPilotUnactedActive });
    }
    const slot = get().activeSlot;
    writeSlotToStorage(slot, next);
    set({
      game: next,
      slots: buildSlotSummaries(),
      lastNotice:
        steps === 1
          ? `Maju ke tahun ${next.currentYear} (auto-save Slot ${slot}).`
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
    const ok = writeSlotToStorage(targetSlot, current);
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
    if (canUseStorage()) {
      window.localStorage.setItem(ACTIVE_SLOT_KEY, String(slot));
    }
    set({
      game: loaded,
      activeSlot: slot,
      slots: buildSlotSummaries(),
      lastNotice: `Berhasil memuat Slot ${slot} (${loaded.dynasty.familyName}, ${loaded.currentYear}).`,
    });
    return true;
  },

  deleteSlot: (slot) => {
    if (canUseStorage()) {
      window.localStorage.removeItem(getSlotStorageKey(slot));
    }
    const currentSlot = get().activeSlot;
    set({
      game: currentSlot === slot ? null : get().game,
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
    const next: GameState = {
      ...current,
      dynasty: { ...current.dynasty, focusedCharacterId: characterId },
    };
    writeSlotToStorage(get().activeSlot, next);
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
    const next = validateAndRepairGameState({
      ...current,
      characters: res.characters,
      dynasty: res.dynasty,
      updatedAtISO: new Date().toISOString(),
    }).state;
    writeSlotToStorage(get().activeSlot, next);
    set({ game: next, slots: buildSlotSummaries(), lastNotice: 'Slot aktif diperbarui.' });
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
    const next = validateAndRepairGameState({
      ...current,
      characters: { ...current.characters, [characterId]: res.character },
      updatedAtISO: new Date().toISOString(),
    }).state;
    writeSlotToStorage(get().activeSlot, next);
    set({
      game: next,
      slots: buildSlotSummaries(),
      lastNotice: `Beli ${quantity}x ${asset.symbol} berhasil.`,
    });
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
    const next = validateAndRepairGameState({
      ...current,
      characters: { ...current.characters, [characterId]: res.character },
      updatedAtISO: new Date().toISOString(),
    }).state;
    writeSlotToStorage(get().activeSlot, next);
    set({
      game: next,
      slots: buildSlotSummaries(),
      lastNotice: `Jual ${holding.symbol} selesai (Realized P&L: ${res.realizedPnLPPU.toFixed(2)} PPU).`,
    });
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
    const next: GameState = {
      ...current,
      rngCursor: rng.getCursor(),
      memoryFlags: { ...current.memoryFlags, [flag.id]: flag },
      characters: {
        ...current.characters,
        [characterId]: { ...char, memoryFlagIds: [...char.memoryFlagIds, flag.id] },
      },
      updatedAtISO: new Date().toISOString(),
    };
    writeSlotToStorage(get().activeSlot, next);
    set({ game: next, lastNotice: `MemoryFlag rahasia ditambahkan untuk ${char.firstName}.` });
  },

  exportSaveJSON: () => {
    const current = get().game;
    if (!current) return null;
    const payload = {
      format: 'jejak-masa-save',
      schemaVersion: GAME_STATE_SCHEMA_VERSION,
      exportedAtISO: new Date().toISOString(),
      state: current,
    };
    return JSON.stringify(payload, null, 2);
  },

  importSaveJSON: (rawJson, targetSlot) => {
    try {
      const parsed = JSON.parse(rawJson) as { state?: GameState } & Partial<GameState>;
      const candidate = parsed.state ?? (parsed as GameState);
      if (!candidate || !candidate.characters || !candidate.dynasty || !candidate.settings) {
        return { ok: false, error: 'Struktur JSON tidak valid untuk save Jejak Masa.' };
      }
      const repaired = validateAndRepairGameState(candidate).state;
      const slot = targetSlot ?? get().activeSlot;
      writeSlotToStorage(slot, repaired);
      set({
        game: repaired,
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
