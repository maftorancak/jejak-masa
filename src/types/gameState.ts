import type { Character } from './character.ts';
import type { FamilyBusiness, LegacyProject, MarketAsset } from './economy.ts';
import type { LifeLogEntry, MemoryFlag } from './memory.ts';
import type {
  CountryCode,
  CurrencyState,
  Difficulty,
  FutureEra,
  HistoryMode,
  IndonesianRegion,
} from './world.ts';

export const MAX_ACTIVE_CHARACTERS = 4;
export const HISTORY_END_YEAR = 2026;
export const FUTURE_START_YEAR = 2027;
export const SAVE_SLOT_COUNT = 3;
export const GAME_STATE_SCHEMA_VERSION = 1;

export interface IntegrityReport {
  checkedYear: number;
  isValid: boolean;
  fixesApplied: string[];
  warnings: string[];
  errors: string[];
}

export interface DynastyState {
  familyName: string;
  foundedYear: number;
  founderCharacterId: string;
  /** Kas bersama keluarga dalam PPU (terpisah dari Dompet Pribadi). */
  familyTreasuryPPU: number;
  treasuryLog?: string[];
  /** ID karakter yang menempati slot Aktif (maksimal 4). */
  activeCharacterIds: string[];
  /** Karakter fokus utama UI saat ini. */
  focusedCharacterId: string;
  /** Bisnis keluarga bersama. */
  businesses: FamilyBusiness[];
  /** Legacy Projects (Yayasan, Sekolah, RS, Menara Keluarga). */
  legacyProjects: LegacyProject[];
  /** Koleksi seluruh anggota dinasti (termasuk yang telah wafat sebagai arsip pohon keluarga). */
  totalGenerationsReached: number;
  familyPrestige: number; // 0..1000+
}

export interface WorldSettings {
  country: CountryCode;
  region?: IndonesianRegion;
  difficulty: Difficulty;
  historyMode: HistoryMode;
  startYear: number;
  worldSeed: number;
}

export interface GameState {
  schemaVersion: number;
  saveId: string;
  createdAtISO: string;
  updatedAtISO: string;

  settings: WorldSettings;
  currentYear: number;
  /** 1..12; save lama tanpa field ini dianggap 1. */
  /** Momen penting tahun ini, tampil di Cerita. */
  moments?: import('../engine/lifecycle.ts').Moment[];
  lifeSnapshots?: Record<string, import('../engine/lifecycle.ts').LifeSnapshot>;
  turnCount: number;
  /** Counter RNG deterministik yang naik setiap kali angka acak dikonsumsi. */
  rngCursor: number;

  /** Semua karakter yang pernah ada dalam pohon keluarga (record ID → Character). */
  characters: Record<string, Character>;
  /** Daftar seluruh DNA hash untuk menjamin tidak ada 2 karakter identik. */
  usedDnaHashes: string[];

  dynasty: DynastyState;
  currency: CurrencyState;
  marketAssets: MarketAsset[];

  /** Gelombang era masa depan 2027–∞ yang sudah dibangkitkan. */
  futureEras: FutureEra[];
  /** ID FutureEra yang sedang aktif (undefined jika tahun <= 2026). */
  currentFutureEraId?: string;
  /** Berita utama tahun berjalan. */
  currentHeadline: string;
  /** Nama krisis aktif tahun ini jika ada. */
  activeCrisisName?: string;

  /** Seluruh MemoryFlag yang pernah terjadi (public & secret) untuk Echoes lintas generasi. */
  memoryFlags: Record<string, MemoryFlag>;
  /** Riwayat log peristiwa tahunan (dibatasi agar localStorage tetap ramping). */
  lifeLog: LifeLogEntry[];

  /** Laporan validasi integritas akhir tahun terakhir. */
  lastIntegrityReport: IntegrityReport | null;
}

export interface NewGameConfig {
  firstName: string;
  lastName: string;
  gender: Character['gender'];
  orientation: Character['orientation'];
  country: CountryCode;
  region?: IndonesianRegion;
  originCity?: string;
  difficulty: Difficulty;
  historyMode: HistoryMode;
  startYear: number;
  worldSeed?: number;
  startingAge?: number;
  startingCashPPU?: number;
}

export interface SaveSlotSummary {
  slot: 1 | 2 | 3;
  isEmpty: boolean;
  familyName?: string;
  currentYear?: number;
  activeCount?: number;
  totalCharacters?: number;
  updatedAtISO?: string;
  futureEraName?: string;
}
