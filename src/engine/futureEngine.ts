import {
  FUTURE_START_YEAR,
  type CountryCode,
  type FutureEra,
  type HistoricalYearSnapshot,
} from '../types/index.ts';
import { clamp, DeterministicRNG, mixSeed, roundTo } from './rng.ts';

interface HistoricalCrisis {
  startYear: number;
  endYear: number;
  name: string;
  inflationShock: number;
  marketShock: number;
  severity: number;
  countries?: readonly CountryCode[];
  headline: string;
}

const HISTORICAL_CRISES: readonly HistoricalCrisis[] = [
  {
    startYear: 1965,
    endYear: 1966,
    name: 'Hiperinflasi Orde Lama',
    inflationShock: 0.55,
    marketShock: -0.25,
    severity: 0.9,
    countries: ['ID'],
    headline: 'Harga kebutuhan melonjak tajam; Rupiah mengalami tekanan berat dan sanering.',
  },
  {
    startYear: 1973,
    endYear: 1974,
    name: 'Krisis Minyak Global 1973',
    inflationShock: 0.08,
    marketShock: -0.18,
    severity: 0.65,
    headline: 'Embargo minyak mengguncang rantai pasok energi dan mendorong inflasi dunia.',
  },
  {
    startYear: 1997,
    endYear: 1998,
    name: 'Krisis Moneter 1998',
    inflationShock: 0.35,
    marketShock: -0.34,
    severity: 0.95,
    countries: ['ID'],
    headline: 'Krismon 1998 melanda Indonesia: nilai tukar jatuh, harga pangan naik, dan Reformasi dimulai.',
  },
  {
    startYear: 2008,
    endYear: 2009,
    name: 'Krisis Finansial Global 2008',
    inflationShock: 0.02,
    marketShock: -0.29,
    severity: 0.85,
    headline: 'Runtuhnya pasar kredit global menyeret bursa dunia dan memicu gelombang efisiensi.',
  },
  {
    startYear: 2020,
    endYear: 2021,
    name: 'Pandemi Global 2020',
    inflationShock: 0.01,
    marketShock: -0.14,
    severity: 0.8,
    headline: 'Pandemi mengubah pola kerja, pendidikan, dan mendorong akselerasi digital besar-besaran.',
  },
];

const ERA_TEMPLATES: readonly {
  theme: FutureEra['theme'];
  names: readonly string[];
  taglines: readonly string[];
  lifeExpectancyRange: [number, number];
  inflationRange: [number, number];
  marketRange: [number, number];
  socialOpennessRange: [number, number];
  productivityRange: [number, number];
  careers: readonly { title: string; clusterId: number; baseIncomePPU: number; automationRisk: number }[];
  majors: readonly { title: string; tuitionPPU: number; incomeBoost: number }[];
  assets: readonly { symbol: string; name: string; basePricePPU: number; expectedReturn: number; volatility: number; yieldRate: number }[];
  crisisNames: readonly string[];
}[] = [
  {
    theme: 'ai_symbiosis',
    names: ['Era Simbiosis AI', 'Gelombang Agen Otonom', 'Zaman Ko-Kreasi Mesin'],
    taglines: ['Kecerdasan sintetis menyatu ke pekerjaan, hukum, dan rumah tangga harian.'],
    lifeExpectancyRange: [2, 6],
    inflationRange: [-0.015, 0.025],
    marketRange: [0.01, 0.05],
    socialOpennessRange: [0.05, 0.2],
    productivityRange: [1.06, 1.24],
    careers: [
      { title: 'Arsitek Agen Otonom', clusterId: 2, baseIncomePPU: 28, automationRisk: 0.08 },
      { title: 'Auditor Etika Algoritma', clusterId: 1, baseIncomePPU: 22, automationRisk: 0.1 },
    ],
    majors: [
      { title: 'Tata Kelola & Simbiosis AI', tuitionPPU: 18, incomeBoost: 1.32 },
    ],
    assets: [
      { symbol: 'AIND', name: 'Indeks Komputasi Otonom', basePricePPU: 42, expectedReturn: 0.11, volatility: 0.22, yieldRate: 0.015 },
    ],
    crisisNames: ['Krisis Dislokasi Kerja AI', 'Gangguan Grid Inferensi Global'],
  },
  {
    theme: 'climate_restoration',
    names: ['Era Restorasi Iklim', 'Abad Energi Hijau Nusantara', 'Gelombang Adaptasi Pesisir'],
    taglines: ['Kota-kota menata ulang garis pantai, karbon menjadi mata uang strategis.'],
    lifeExpectancyRange: [-2, 4],
    inflationRange: [0.01, 0.04],
    marketRange: [-0.01, 0.035],
    socialOpennessRange: [0.05, 0.15],
    productivityRange: [0.94, 1.1],
    careers: [
      { title: 'Insinyur Tangkap Karbon', clusterId: 3, baseIncomePPU: 24, automationRisk: 0.12 },
      { title: 'Perencana Kota Pesisir', clusterId: 7, baseIncomePPU: 20, automationRisk: 0.15 },
    ],
    majors: [
      { title: 'Rekayasa Geo-Ekologi', tuitionPPU: 16, incomeBoost: 1.25 },
    ],
    assets: [
      { symbol: 'CRBN', name: 'Kredit Karbon Berdaulat', basePricePPU: 28, expectedReturn: 0.09, volatility: 0.19, yieldRate: 0.03 },
    ],
    crisisNames: ['Gelombang Panas Rekord', 'Krisis Logistik Pangan Iklim'],
  },
  {
    theme: 'biotech_longevity',
    names: ['Era Bioteknologi & Umur Panjang', 'Gelombang Terapi Sel', 'Renaissance Medis Tropis'],
    taglines: ['Terapi regeneratif memperpanjang masa aktif dan mendefinisikan ulang pensiun.'],
    lifeExpectancyRange: [5, 12],
    inflationRange: [0.005, 0.03],
    marketRange: [0.015, 0.045],
    socialOpennessRange: [0.08, 0.25],
    productivityRange: [1.03, 1.16],
    careers: [
      { title: 'Spesialis Terapi Regeneratif', clusterId: 3, baseIncomePPU: 34, automationRisk: 0.06 },
      { title: 'Konselor Usia Panjang', clusterId: 5, baseIncomePPU: 19, automationRisk: 0.09 },
    ],
    majors: [
      { title: 'Biogerontologi Terapan', tuitionPPU: 22, incomeBoost: 1.38 },
    ],
    assets: [
      { symbol: 'BIOX', name: 'Dana Paten Longevity', basePricePPU: 55, expectedReturn: 0.105, volatility: 0.24, yieldRate: 0.02 },
    ],
    crisisNames: ['Polemik Ketimpangan Terapi', 'Wabah Mutasi Resisten'],
  },
  {
    theme: 'orbital_frontier',
    names: ['Era Perbatasan Orbit', 'Gelombang Industri Bulan', 'Zaman Satelit Nusantara'],
    taglines: ['Peluncuran murah membuka industri manufaktur mikrogravitasi dan wisata orbit.'],
    lifeExpectancyRange: [1, 5],
    inflationRange: [0.0, 0.035],
    marketRange: [0.02, 0.06],
    socialOpennessRange: [0.1, 0.25],
    productivityRange: [1.05, 1.2],
    careers: [
      { title: 'Operator Logistik Orbit', clusterId: 8, baseIncomePPU: 38, automationRisk: 0.14 },
      { title: 'Pengacara Hukum Antariksa', clusterId: 1, baseIncomePPU: 31, automationRisk: 0.07 },
    ],
    majors: [
      { title: 'Ekonomi & Teknik Orbit', tuitionPPU: 26, incomeBoost: 1.42 },
    ],
    assets: [
      { symbol: 'ORBT', name: 'Konsorsium Stasiun Orbit', basePricePPU: 68, expectedReturn: 0.125, volatility: 0.29, yieldRate: 0.01 },
    ],
    crisisNames: ['Sindrom Kessler Mini', 'Kejatuhan Harga Logam Asteroid'],
  },
  {
    theme: 'quantum_post_scarcity',
    names: ['Era Komputasi Kuantum', 'Gelombang Pasca-Kelangkaan', 'Zaman Enkripsi Baru'],
    taglines: ['Energi fusi awal dan jaringan kuantum merombak perbankan serta rantai pasok.'],
    lifeExpectancyRange: [3, 8],
    inflationRange: [-0.02, 0.015],
    marketRange: [0.015, 0.05],
    socialOpennessRange: [0.1, 0.25],
    productivityRange: [1.1, 1.28],
    careers: [
      { title: 'Kriptografer Pasca-Kuantum', clusterId: 2, baseIncomePPU: 36, automationRisk: 0.05 },
    ],
    majors: [
      { title: 'Rekayasa Sistem Kuantum', tuitionPPU: 24, incomeBoost: 1.4 },
    ],
    assets: [
      { symbol: 'QNET', name: 'Obligasi Jaringan Kuantum', basePricePPU: 48, expectedReturn: 0.095, volatility: 0.18, yieldRate: 0.032 },
    ],
    crisisNames: ['Krisis Keamanan Kriptografi', 'Deflasi Produktivitas Mendadak'],
  },
  {
    theme: 'oceanic_arcologies',
    names: ['Era Arkologi Laut', 'Gelombang Kota Terapung', 'Abad Maritim Baru'],
    taglines: ['Kepulauan seperti Indonesia memimpin inovasi permukiman dan akuakultur laut dalam.'],
    lifeExpectancyRange: [0, 5],
    inflationRange: [0.005, 0.03],
    marketRange: [0.005, 0.035],
    socialOpennessRange: [0.0, 0.2],
    productivityRange: [0.98, 1.14],
    careers: [
      { title: 'Arsitek Arkologi Terapung', clusterId: 7, baseIncomePPU: 27, automationRisk: 0.11 },
    ],
    majors: [
      { title: 'Teknologi Permukiman Maritim', tuitionPPU: 17, incomeBoost: 1.28 },
    ],
    assets: [
      { symbol: 'AQUA', name: 'REIT Kota Terapung', basePricePPU: 36, expectedReturn: 0.085, volatility: 0.16, yieldRate: 0.045 },
    ],
    crisisNames: ['Badai Super Maritim', 'Konflik Wilayah Laut Dalam'],
  },
  {
    theme: 'neural_commons',
    names: ['Era Antarmuka Saraf', 'Gelombang Memori Bersama', 'Zaman Kreativitas Langsung'],
    taglines: ['Belajar dan berkolaborasi lewat jaringan saraf menjadi tren sekaligus dilema privasi.'],
    lifeExpectancyRange: [2, 6],
    inflationRange: [-0.005, 0.025],
    marketRange: [0.01, 0.045],
    socialOpennessRange: [0.12, 0.3],
    productivityRange: [1.04, 1.2],
    careers: [
      { title: 'Desainer Pengalaman Memori', clusterId: 6, baseIncomePPU: 29, automationRisk: 0.13 },
    ],
    majors: [
      { title: 'Neuro-Desain & Privasi', tuitionPPU: 20, incomeBoost: 1.33 },
    ],
    assets: [
      { symbol: 'NEUR', name: 'Indeks Ekosistem Saraf', basePricePPU: 50, expectedReturn: 0.115, volatility: 0.26, yieldRate: 0.01 },
    ],
    crisisNames: ['Krisis Kebocoran Data Kognitif', 'Mogok Komunitas Analog'],
  },
  {
    theme: 'synthetic_renaissance',
    names: ['Era Renaissance Sintetis', 'Gelombang Neo-Tradisi', 'Zaman Keseimbangan Baru'],
    taglines: ['Kebangkitan kerajinan, budaya lokal, dan komunitas fisik di tengah dunia serba otomatis.'],
    lifeExpectancyRange: [2, 6],
    inflationRange: [0.0, 0.022],
    marketRange: [0.005, 0.03],
    socialOpennessRange: [-0.05, 0.2],
    productivityRange: [0.97, 1.12],
    careers: [
      { title: 'Kurator Budaya & Warisan Fisik', clusterId: 6, baseIncomePPU: 21, automationRisk: 0.04 },
    ],
    majors: [
      { title: 'Ekonomi Budaya Regeneratif', tuitionPPU: 14, incomeBoost: 1.22 },
    ],
    assets: [
      { symbol: 'ARTX', name: 'Dana Seni & Warisan Fisik', basePricePPU: 32, expectedReturn: 0.075, volatility: 0.14, yieldRate: 0.038 },
    ],
    crisisNames: ['Lesunya Konsumsi Global', 'Krisis Keaslian Identitas'],
  },
];

/**
 * Mengambil snapshot sejarah nyata untuk tahun 1950–2026.
 */
export function getHistoricalYearSnapshot(
  year: number,
  country: CountryCode,
): HistoricalYearSnapshot {
  const safeYear = clamp(Math.floor(year), 1950, 2026);
  let inflationRate = country === 'ID' ? 0.07 : 0.032;

  if (country === 'ID') {
    if (safeYear >= 1961 && safeYear <= 1967) inflationRate = 0.28;
    else if (safeYear >= 1973 && safeYear <= 1979) inflationRate = 0.14;
    else if (safeYear >= 1980 && safeYear <= 1996) inflationRate = 0.082;
    else if (safeYear >= 1999 && safeYear <= 2007) inflationRate = 0.085;
    else if (safeYear >= 2008 && safeYear <= 2019) inflationRate = 0.048;
    else if (safeYear >= 2020) inflationRate = 0.032;
  } else if (country === 'BR' && safeYear >= 1985 && safeYear <= 1994) {
    inflationRate = 0.32;
  } else if (country === 'USSR' && safeYear >= 1991 && safeYear <= 1995) {
    inflationRate = 0.38;
  }

  let marketReturnBias = 0.065;
  let crisisName: string | undefined;
  let crisisSeverity: number | undefined;
  let headline = `Tahun ${safeYear}: Dinamika sosial dan ekonomi ${country} terus bergerak maju.`;

  const activeCrisis = HISTORICAL_CRISES.find(
    (c) =>
      safeYear >= c.startYear &&
      safeYear <= c.endYear &&
      (!c.countries || c.countries.includes(country)),
  );

  if (activeCrisis) {
    inflationRate += activeCrisis.inflationShock;
    marketReturnBias += activeCrisis.marketShock;
    crisisName = activeCrisis.name;
    crisisSeverity = activeCrisis.severity;
    headline = activeCrisis.headline;
  }

  let eraLabel = 'Pasca-Perang';
  let socialOpenness = 18;
  if (safeYear >= 1960 && safeYear < 1970) {
    eraLabel = 'Transisi & Dekolonisasi';
    socialOpenness = 24;
  } else if (safeYear >= 1970 && safeYear < 1980) {
    eraLabel = 'Industri & Minyak';
    socialOpenness = 32;
  } else if (safeYear >= 1980 && safeYear < 1990) {
    eraLabel = 'Globalisasi Awal';
    socialOpenness = 40;
  } else if (safeYear >= 1990 && safeYear < 2000) {
    eraLabel = 'Internet & Reformasi';
    socialOpenness = 50;
  } else if (safeYear >= 2000 && safeYear < 2010) {
    eraLabel = 'Digital & Telekomunikasi';
    socialOpenness = 60;
  } else if (safeYear >= 2010 && safeYear < 2020) {
    eraLabel = 'Media Sosial & Startup';
    socialOpenness = 72;
  } else if (safeYear >= 2020) {
    eraLabel = 'Pasca-Pandemi & AI Awal';
    socialOpenness = 78;
  }

  return {
    year: safeYear,
    inflationRate: roundTo(clamp(inflationRate, 0.005, 0.95), 4),
    marketReturnBias: roundTo(marketReturnBias, 4),
    crisisName,
    crisisSeverity,
    socialOpenness,
    eraLabel,
    headline,
  };
}

/**
 * Membangkitkan satu gelombang FutureEra prosedural berdurasi 15–25 tahun
 * dengan minimal 1 (di sini seluruhnya aktif) rule modifier nyata.
 */
export function generateNextFutureEra(
  worldSeed: number,
  existingEras: readonly FutureEra[],
  startYear: number,
): FutureEra {
  const waveIndex = existingEras.length + 1;
  const rng = new DeterministicRNG(mixSeed(worldSeed, 202700 + waveIndex * 7919));

  const previousTheme = existingEras[existingEras.length - 1]?.theme;
  const candidates = ERA_TEMPLATES.filter((t) => t.theme !== previousTheme);
  const template = rng.pick(candidates.length > 0 ? candidates : ERA_TEMPLATES);

  const durationYears = rng.int(15, 25);
  const endYear = startYear + durationYears - 1;
  const name = rng.pick(template.names);
  const tagline = rng.pick(template.taglines);
  const crisisName = rng.pick(template.crisisNames);

  const lifeExpectancyDelta = rng.int(
    template.lifeExpectancyRange[0],
    template.lifeExpectancyRange[1],
  );
  const inflationModifier = roundTo(
    rng.float(template.inflationRange[0], template.inflationRange[1]),
    4,
  );
  const marketReturnModifier = roundTo(
    rng.float(template.marketRange[0], template.marketRange[1]),
    4,
  );
  const socialOpennessModifier = roundTo(
    rng.float(template.socialOpennessRange[0], template.socialOpennessRange[1]),
    3,
  );
  const productivityModifier = roundTo(
    rng.float(template.productivityRange[0], template.productivityRange[1]),
    3,
  );

  const eraId = `future_era_${waveIndex}_${template.theme}`;

  return {
    id: eraId,
    waveIndex,
    name: `${name} (${startYear}–${endYear})`,
    theme: template.theme,
    tagline,
    startYear,
    endYear,
    durationYears,
    lifeExpectancyDelta: lifeExpectancyDelta === 0 ? 1 : lifeExpectancyDelta,
    inflationModifier,
    marketReturnModifier,
    socialOpennessModifier,
    productivityModifier,
    newCareers: template.careers.map((c, idx) => ({
      id: `${eraId}_career_${idx + 1}`,
      title: c.title,
      clusterId: c.clusterId,
      baseIncomePPU: roundTo(c.baseIncomePPU * (1 + waveIndex * 0.08), 2),
      automationRisk: c.automationRisk,
    })),
    newMajors: template.majors.map((m, idx) => ({
      id: `${eraId}_major_${idx + 1}`,
      title: m.title,
      tuitionPPU: roundTo(m.tuitionPPU * (1 + waveIndex * 0.04), 2),
      incomeBoost: m.incomeBoost,
    })),
    newAssets: template.assets.map((a, idx) => ({
      id: `${eraId}_asset_${idx + 1}`,
      symbol: `${a.symbol}${waveIndex}`,
      name: `${a.name} (Gel. ${waveIndex})`,
      assetClass: 'future_tech',
      basePricePPU: roundTo(a.basePricePPU * (1 + waveIndex * 0.05), 2),
      expectedReturn: a.expectedReturn,
      volatility: a.volatility,
      yieldRate: a.yieldRate,
    })),
    crisis: {
      id: `${eraId}_crisis`,
      name: crisisName,
      description: `Guncangan sistemik pada ${name} yang menggoyahkan pasar dan ketenagakerjaan.`,
      triggerOffsetYears: rng.int(4, Math.max(5, durationYears - 5)),
      durationYears: rng.int(2, 3),
      marketShock: roundTo(rng.float(-0.28, -0.12), 3),
      inflationShock: roundTo(rng.float(0.02, 0.09), 3),
      layoffRiskDelta: roundTo(rng.float(0.08, 0.22), 3),
      happinessDelta: rng.int(-8, -3),
    },
    headlineTemplate: `Gelombang Era Baru dimulai: ${name} — ${tagline}`,
  };
}

/**
 * Memastikan tahun >= 2027 selalu memiliki FutureEra aktif.
 * Jika tahun melampaui era terakhir, era baru otomatis dibangkitkan (2027–∞).
 */
export function ensureFutureEraForYear(
  worldSeed: number,
  existingEras: readonly FutureEra[],
  year: number,
): { eras: FutureEra[]; activeEra?: FutureEra; newlyGenerated: FutureEra[] } {
  if (year < FUTURE_START_YEAR) {
    return { eras: [...existingEras], activeEra: undefined, newlyGenerated: [] };
  }

  const eras = [...existingEras];
  const newlyGenerated: FutureEra[] = [];

  while (true) {
    const found = eras.find((e) => year >= e.startYear && year <= e.endYear);
    if (found) {
      return { eras, activeEra: found, newlyGenerated };
    }
    const nextStart =
      eras.length === 0
        ? FUTURE_START_YEAR
        : eras[eras.length - 1].endYear + 1;
    const generated = generateNextFutureEra(worldSeed, eras, nextStart);
    eras.push(generated);
    newlyGenerated.push(generated);
  }
}

export function isFutureCrisisActive(era: FutureEra | undefined, year: number): boolean {
  if (!era) return false;
  const start = era.startYear + era.crisis.triggerOffsetYears;
  return year >= start && year < start + era.crisis.durationYears;
}
