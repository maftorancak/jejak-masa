export type AssetClass =
  | 'equity'
  | 'bond'
  | 'commodity'
  | 'crypto'
  | 'property'
  | 'future_tech';

export interface MarketAsset {
  id: string;
  symbol: string;
  name: string;
  assetClass: AssetClass;
  /** Tahun mulai tersedia di pasar. */
  launchYear: number;
  /** Tahun terakhir tersedia (undefined = masih aktif selamanya). */
  delistYear?: number;
  /** Harga unit dalam Purchasing Power Unit (PPU) — kebal overflow hingga 2150+. */
  pricePPU: number;
  /** Harga tahun lalu untuk menghitung perubahan %. */
  previousPricePPU: number;
  /** Imbal hasil tahunan yang diharapkan (dalam desimal, mis. 0.08 = 8%). */
  expectedAnnualReturn: number;
  /** Volatilitas tahunan (standar deviasi sederhana). */
  volatility: number;
  /** Rasio dividen atau sewa tahunan terhadap harga unit. */
  annualYieldRate: number;
  /** Apakah boleh dibeli berkali-kali tanpa batas (properti tidak dibatasi 2 unit). */
  unlimitedUnits: boolean;
  /** Riwayat harga terbaru (maks 30 titik terakhir untuk grafik/sparkline). */
  priceHistoryPPU: number[];
  /** Jika berasal dari FutureEra tertentu. */
  originFutureEraId?: string;
}

export interface Holding {
  id: string;
  assetId: string;
  symbol: string;
  assetClass: AssetClass;
  /** Jumlah unit yang dimiliki (properti juga boleh > 2 unit tanpa batas). */
  quantity: number;
  /** Harga beli rata-rata dalam PPU (diperbarui proporsional setiap pembelian tambahan). */
  avgBuyPricePPU: number;
  /** Harga pasar terkini dalam PPU (disinkronkan tiap tahun oleh marketEngine). */
  currentPricePPU: number;
  /** Nilai pasar total = quantity * currentPricePPU. */
  marketValuePPU: number;
  /** Keuntungan/kerugian belum terealisasi = (currentPricePPU - avgBuyPricePPU) * quantity. */
  unrealizedPnLPPU: number;
  /** Persentase unrealized P&L terhadap modal beli. */
  unrealizedPnLPct: number;
  /** Total dividen atau uang sewa kumulatif yang sudah diterima dari aset ini. */
  totalYieldEarnedPPU: number;
  /** Dividen / sewa tahunan terakhir. */
  lastAnnualYieldPPU: number;
  /** Label kustom untuk properti (mis. "Rumah Kos Kemang", "Villa Ubud"). */
  customLabel?: string;
  /** Tahun pertama aset ini dibeli. */
  acquiredYear: number;
  /** Apakah sedang disewakan (khusus properti). */
  isRented?: boolean;
}

export type LegacyProjectType = 'foundation' | 'school' | 'hospital' | 'family_tower';

export interface LegacyProject {
  id: string;
  type: LegacyProjectType;
  name: string;
  foundedYear: number;
  founderCharacterId: string;
  /** Total dana pembangunan yang telah disetor (PPU). */
  investedPPU: number;
  /** Target biaya pembangunan penuh (PPU). */
  targetCostPPU: number;
  level: number;
  isCompleted: boolean;
  /** Bonus reputasi keluarga per generasi. */
  prestigeBonus: number;
  /** Bonus harapan hidup anggota dinasti (mis. untuk Rumah Sakit). */
  lifeExpectancyBonus: number;
  /** Bonus pendidikan / smarts anak-anak (mis. untuk Sekolah / Yayasan). */
  educationBonus: number;
}

export interface FamilyBusiness {
  id: string;
  name: string;
  sector: string;
  foundedYear: number;
  valuationPPU: number;
  annualProfitPPU: number;
  /** Persentase kepemilikan dinasti (0..100). */
  familyOwnershipPct: number;
  /** ID karakter yang sedang menjabat pimpinan operasional. */
  ceoCharacterId?: string;
  isPubliclyListed: boolean;
  debtPPU: number;
  healthScore: number; // 0..100
}

export interface WillAllocation {
  beneficiaryCharacterId: string;
  /** Bobot/persentase warisan (0..100). Validator akan menormalkan jika != 100. */
  sharePct: number;
  receivesFamilyBusinessRole?: boolean;
}

export interface WillDocument {
  lastUpdatedYear: number;
  executorCharacterId?: string;
  allocations: WillAllocation[];
  charityDonationPct: number;
  notes: string;
}

export interface FireStatus {
  isAchieved: boolean;
  annualLivingExpensePPU: number;
  annualPassiveIncomePPU: number;
  totalNetWorthPPU: number;
  /** Target klasik 25x biaya hidup tahunan (rule 4%). */
  fireNumberPPU: number;
  progressPct: number;
  achievedYear?: number;
}
