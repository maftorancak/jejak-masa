import type { AvatarDNA, Gender, SexualOrientation } from './avatar.ts';
import type { CareerState, EducationState, UnderworldState } from './career.ts';
import type { FireStatus, Holding, WillDocument } from './economy.ts';
import type { CountryCode, IndonesianRegion } from './world.ts';

/**
 * 24 Traits dibagi menjadi 4 kategori (3 pasangan berlawanan per kategori = 12 pasang kutub).
 * Skor setiap pasang disimpan di axis -100..+100 atau sebagai skor trait 0..100.
 */
export type TraitCategory = 'temperament' | 'mindset' | 'social' | 'values';

export type TraitId =
  // Kategori 1: Temperament (6 traits = 3 pasang)
  | 'calm' | 'volatile'
  | 'optimistic' | 'cynical'
  | 'brave' | 'cautious'
  // Kategori 2: Mindset (6 traits = 3 pasang)
  | 'analytical' | 'intuitive'
  | 'disciplined' | 'impulsive'
  | 'ambitious' | 'content'
  // Kategori 3: Social (6 traits = 3 pasang)
  | 'extrovert' | 'introvert'
  | 'empathetic' | 'detached'
  | 'loyal' | 'opportunistic'
  // Kategori 4: Values (6 traits = 3 pasang)
  | 'traditional' | 'progressive'
  | 'frugal' | 'extravagant'
  | 'altruistic' | 'pragmatic';

export type TraitScoreMap = Record<TraitId, number>; // Setiap trait 0..100; pasangan lawan berjumlah 100

export interface TraitSummaryAt18 {
  yearSummarized: number;
  yourThing: TraitId[];     // 2–3 keunggulan dominan
  hardGoing: TraitId[];     // 2–3 tantangan utama
  summaryNote: string;
}

export type ParentingStyle = 'warm' | 'authoritative' | 'permissive' | 'strict' | 'neglectful';

export type RelationshipRole =
  | 'parent'
  | 'child'
  | 'adopted_child'
  | 'sibling'
  | 'spouse'
  | 'partner'
  | 'ex_spouse'
  | 'ex_partner'
  | 'friend'
  | 'rival'
  | 'business_partner';

export type HouseholdArrangement = 'together' | 'separate_home';

export interface RelationshipLink {
  targetCharacterId: string;
  role: RelationshipRole;
  /** Kedekatan emosional 0..100. */
  closeness: number;
  /** Kepercayaan 0..100. */
  trust: number;
  /** Khusus pasangan: apakah hubungan sudah mendapat restu mertua. */
  parentalBlessing?: boolean;
  /** Khusus hubungan multi-pasangan (poligami/poliamori). */
  partnerConsent?: boolean;
  arrangement?: HouseholdArrangement;
  /** Alokasi nafkah bulanan/tahunan dalam PPU. */
  allowanceSharePPU?: number;
  /** Alokasi waktu 0..100. */
  timeAllocation?: number;
  /** Tahun mulai hubungan / pernikahan / perpisahan. */
  sinceYear: number;
  endedYear?: number;
  /** Apakah pasangan pernah bercerai lalu rujuk. */
  reconciledCount?: number;
  /** Apakah pernikahan menggunakan marga/nama keluarga bersama. */
  sharedSurname?: boolean;
  receptionScale?: 'intimate' | 'modest' | 'grand' | 'royal';
}

export interface PolyHarmonyState {
  /** Bar keharmonisan antar-pasangan (0..100). */
  harmonyScore: number;
  isActive: boolean;
  partnerCount: number;
  arrangement: HouseholdArrangement;
}

export interface CharacterStats {
  health: number;      // 0..100
  happiness: number;   // 0..100
  smarts: number;      // 0..100
  looks: number;       // 0..100
  reputation: number;  // 0..100
  stigma: number;      // 0..100 (naik dari rahasia terbongkar / underworld publik)
  stress: number;      // 0..100
}

export type CharacterSlotMode = 'active' | 'passive';

export interface Character {
  id: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  orientation: SexualOrientation;
  country: CountryCode;
  region?: IndonesianRegion;
  /** Latar wilayah asal (karakter Indonesia) untuk nama, kota, dan narasi. */
  originRegion?: IndonesianRegion;
  originCity?: string;
  /** Sudah punya KTP (syarat investasi). */
  hasKtp: boolean;
  birthYear: number;
  deathYear?: number;
  causeOfDeath?: string;
  isAlive: boolean;
  age: number;
  generation: number;

  /** Maksimal 4 karakter dapat berada di slot 'active' secara bersamaan. */
  slotMode: CharacterSlotMode;
  /** Penanda apakah pemain sudah menyelesaikan aksi utama tahun ini untuk karakter aktif. */
  actedThisYear: boolean;

  dna: AvatarDNA;
  stats: CharacterStats;
  traits: TraitScoreMap;
  traitSummaryAt18?: TraitSummaryAt18;
  parentingReceived: ParentingStyle;

  /** Dompet pribadi karakter dalam PPU (terpisah dari Kas Keluarga). */
  personalCashPPU: number;
  personalDebtPPU: number;
  annualLivingExpensePPU: number;
  /** Portofolio investasi & properti pribadi (tanpa batas 2 unit properti). */
  holdings: Holding[];
  fireStatus: FireStatus;

  education: EducationState;
  career: CareerState | null;
  underworld: UnderworldState;

  parentIds: string[];
  circle?: { name: string; kind: string; since: number }[];
  childrenIds: string[];
  relationships: RelationshipLink[];
  polyHarmony: PolyHarmonyState;

  /** ID surat wasiat milik karakter ini. */
  will: WillDocument;
  /** Daftar ID MemoryFlag yang dimiliki karakter ini. */
  memoryFlagIds: string[];
  /** Ringkasan pencapaian hidup. */
  milestones: string[];
  /** Jika pasangan mandiri yang dipromosikan ke slot Aktif. */
  isPromotedSpouse: boolean;
  /** Bonus harapan hidup pribadi (pengobatan, gaya hidup, dsb.). */
  personalLifeExpectancyBonus: number;
}
