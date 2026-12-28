export type CountryCode = 'ID' | 'US' | 'DE' | 'USSR' | 'BR';

export type IndonesianRegion = 'jawa' | 'sunda' | 'bali' | 'papua';

export type Difficulty = 'easy' | 'normal' | 'harsh';

export type HistoryMode = 'historical_realistic' | 'free';

export type CurrencyCode = 'IDR' | 'USD' | 'DEM' | 'EUR' | 'SUR' | 'RUB' | 'BRL';

export interface CrisisModifier {
  id: string;
  name: string;
  description: string;
  /** Tahun relatif dari startYear era (0 = tahun pertama era). */
  triggerOffsetYears: number;
  durationYears: number;
  /** Pengali pertumbuhan pasar tahunan saat krisis aktif (mis. -0.22). */
  marketShock: number;
  /** Tambahan inflasi tahunan saat krisis aktif (mis. +0.08). */
  inflationShock: number;
  /** Tambahan risiko PHK saat krisis aktif (0..0.5). */
  layoffRiskDelta: number;
  /** Modifikator kebahagiaan tahunan. */
  happinessDelta: number;
}

export interface FutureEraCareerDef {
  id: string;
  title: string;
  clusterId: number;
  baseIncomePPU: number;
  automationRisk: number;
}

export interface FutureEraMajorDef {
  id: string;
  title: string;
  tuitionPPU: number;
  incomeBoost: number;
}

export interface FutureEraAssetDef {
  id: string;
  symbol: string;
  name: string;
  assetClass: 'equity' | 'bond' | 'commodity' | 'crypto' | 'property' | 'future_tech';
  basePricePPU: number;
  expectedReturn: number;
  volatility: number;
  yieldRate: number;
}

export interface FutureEra {
  id: string;
  /** Indeks gelombang era masa depan (1 = era pertama setelah 2026). */
  waveIndex: number;
  name: string;
  theme:
    | 'ai_symbiosis'
    | 'climate_restoration'
    | 'biotech_longevity'
    | 'orbital_frontier'
    | 'quantum_post_scarcity'
    | 'oceanic_arcologies'
    | 'neural_commons'
    | 'synthetic_renaissance';
  tagline: string;
  startYear: number;
  /** Durasi 15–25 tahun (inklusif sampai endYear). */
  endYear: number;
  durationYears: number;

  /** Rule modifier nyata (minimal 1 aktif per era, seluruhnya eksplisit). */
  lifeExpectancyDelta: number;   // Contoh: +3 s/d +12 tahun, atau -2 pada krisis iklim
  inflationModifier: number;     // Tambahan/pengurangan inflasi dasar tahunan
  marketReturnModifier: number;  // Tambahan/pengurangan return pasar tahunan
  socialOpennessModifier: number;// Mempengaruhi penerimaan LGBT, karier non-tradisional, dll. (-1..+1)
  productivityModifier: number;  // Pengali pendapatan kerja (mis. 0.92..1.25)

  newCareers: FutureEraCareerDef[];
  newMajors: FutureEraMajorDef[];
  newAssets: FutureEraAssetDef[];
  crisis: CrisisModifier;
  headlineTemplate: string;
}

export interface HistoricalYearSnapshot {
  year: number;
  inflationRate: number;
  marketReturnBias: number;
  crisisName?: string;
  crisisSeverity?: number; // 0..1
  socialOpenness: number;  // 0..100
  eraLabel: string;
  headline: string;
}

export interface RedenominationEvent {
  year: number;
  factor: number;        // Misalnya 1000 berarti Rp 1.000 lama → Rp 1 baru
  previousExponent: number;
  newExponent: number;
  reason: string;
}

export interface CurrencyState {
  code: CurrencyCode;
  symbol: string;
  /** Indeks harga kumulatif relatif terhadap basis 1950 = 1.0 (di-rescale saat redenominasi). */
  nominalPerPPU: number;
  /** Eksponen redenominasi kumulatif (mis. 3 berarti 10^3 = 1.000x telah dipangkas). */
  denomExponent: number;
  /** Inflasi tahunan terakhir yang diterapkan. */
  lastInflationRate: number;
  /** Riwayat redenominasi otomatis agar pemain bisa melihat jejak ekonomi. */
  redenominationHistory: RedenominationEvent[];
}
