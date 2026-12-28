import { INFANT_EVENTS } from './story.ts';
import type {
  AvatarDNA,
  Character,
  CountryCode,
  GameState,
  Gender,
  IndonesianRegion,
  SexualOrientation,
} from '../types/index.ts';
import {
  ALL_BRANCHED_EVENTS,
  type BranchedEventDef,
  CAREER_CATALOG,
  EVENT_MODULES,
  FUTURE_TEMPLATES,
  getEligibleEventsForAge,
} from '../data/index.ts';
import { DeterministicRNG, generateUniqueAvatarDNA } from '../engine/index.ts';

export interface DatingCandidate {
  id: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  orientation: SexualOrientation;
  age: number;
  country: CountryCode;
  region?: IndonesianRegion;
  dna: AvatarDNA;
  jobTitle: string;
  charmScore: number;
  wealthPPU: number;
  parentalBlessingLikely: boolean;
  eraNote: string;
  meetMethod: string;
}

export interface OwnedVehicleRecord {
  id: string;
  vehicleId: string;
  name: string;
  ownerId: string;
  acquiredYear: number;
  pricePPU: number;
  happinessBonus: number;
  looksBonus: number;
}

export interface OwnedStoryItem {
  id: string;
  storyId: string;
  name: string;
  origin: string;
  ownerId: string;
  acquiredYear: number;
  prestigeBonus: number;
  description: string;
  echoFlagKey: string;
}

export interface LifeSnapshotPoint {
  year: number;
  age: number;
  health: number;
  happiness: number;
  netWorthPPU: number;
}

export interface VisitedEraStamp {
  id: string;
  label: string;
  year: number;
  kind: 'history' | 'future' | 'crisis';
}

export interface GameUIMeta {
  pendingEvents: Record<string, string>;
  resolvedOneTimeEvents: Record<string, string[]>;
  recentOutcomes: Record<string, { eventId: string; title: string; outcomeText: string; year: number }>;
  ownedVehicles: OwnedVehicleRecord[];
  ownedStories: OwnedStoryItem[];
  lifeSnapshots: Record<string, LifeSnapshotPoint[]>;
  visitedEras: VisitedEraStamp[];
  datingPools: Record<string, DatingCandidate[]>;
  quickActionsUsed: Record<string, string[]>;
  /** characterId -> tahun terakhir Fokus Studi dipakai */
  educationFocusYear?: Record<string, number>;
  luckyYear: boolean;
}

export function createEmptyUIMeta(): GameUIMeta {
  return {
    pendingEvents: {},
    resolvedOneTimeEvents: {},
    recentOutcomes: {},
    ownedVehicles: [],
    ownedStories: [],
    lifeSnapshots: {},
    visitedEras: [],
    datingPools: {},
    quickActionsUsed: {},
    luckyYear: false,
  };
}

const NAMES_ID_M = ['Raka', 'Bima', 'Arya', 'Bagus', 'Galih', 'Dimas', 'Gede', 'Made', 'Putu', 'Fajar', 'Rendra', 'Surya', 'Taufik', 'Wira', 'Aditya'];
const NAMES_ID_F = ['Sari', 'Ayu', 'Nadia', 'Rani', 'Putri', 'Dewi', 'Luh', 'Komang', 'Kadek', 'Tika', 'Citra', 'Kirana', 'Wulan', 'Ratna', 'Maya'];
const NAMES_LAST_ID = ['Pratama', 'Santoso', 'Wijaya', 'Kusuma', 'Saputra', 'Mahendra', 'Hidayat', 'Nugroho', 'Suryawan', 'Pramana', 'Setiawan', 'Dharma'];
const NAMES_LAST_BALI = ['Wirawan', 'Surya', 'Astawa', 'Sudarma', 'Mahendra', 'Wiguna', 'Pradana'];
const NAMES_GLOBAL_M = ['Daniel', 'Lucas', 'Anton', 'Marco', 'Jonas', 'David', 'Mateo', 'Ivan'];
const NAMES_GLOBAL_F = ['Clara', 'Sofia', 'Elena', 'Anna', 'Nora', 'Hanna', 'Julia', 'Katya'];
const NAMES_GLOBAL_LAST = ['Miller', 'Weber', 'Petrov', 'Silva', 'Santos', 'Klein', 'Bauer', 'Costa'];

export function pickRandomName(
  rng: DeterministicRNG,
  gender: Gender,
  country: CountryCode,
  region?: IndonesianRegion,
): { firstName: string; lastName: string } {
  if (country === 'ID') {
    const firstPool =
      gender === 'female' ? NAMES_ID_F : gender === 'male' ? NAMES_ID_M : [...NAMES_ID_F, ...NAMES_ID_M];
    const lastPool = region === 'bali' ? NAMES_LAST_BALI : NAMES_LAST_ID;
    return { firstName: rng.pick(firstPool), lastName: rng.pick(lastPool) };
  }
  const firstPool =
    gender === 'female' ? NAMES_GLOBAL_F : gender === 'male' ? NAMES_GLOBAL_M : [...NAMES_GLOBAL_F, ...NAMES_GLOBAL_M];
  return { firstName: rng.pick(firstPool), lastName: rng.pick(NAMES_GLOBAL_LAST) };
}

export function getMeetMethodsForYear(year: number): string[] {
  if (year < 1975) return ['Pesta Kampung / Banjar', 'Dikenalkan Keluarga', 'Pasar & Pengajian / Pura'];
  if (year < 1995) return ['Kampus / Reuni SMA', 'Kawan Kerja Kantor', 'Surat Menyurat / Klub Musik'];
  if (year < 2012) return ['Warnet / Milis Komunitas', 'SMS & Sahabat Dekat', 'Komunitas Hobi'];
  if (year < 2030) return ['Aplikasi Kencan', 'Media Sosial', 'Rekan Kerja / Kafe'];
  return ['Algoritma Kecocokan AI', 'Komunitas Arkologi', 'Festival Budaya Hibrida'];
}

export function generateDatingPoolForCharacter(
  char: Character,
  game: GameState,
): DatingCandidate[] {
  const rng = new DeterministicRNG(game.settings.worldSeed, game.rngCursor + game.currentYear * 13 + char.age * 7);
  const usedHashes = new Set(game.usedDnaHashes);
  const isHistorical = game.settings.historyMode === 'historical_realistic';
  const meetMethods = getMeetMethodsForYear(game.currentYear);

  const pickGender = (): Gender => {
    if (char.orientation === 'homosexual') return char.gender;
    if (char.orientation === 'bisexual') return rng.pick(['male', 'female', 'nonbinary']);
    if (char.orientation === 'asexual') return rng.pick(['male', 'female', 'nonbinary']);
    // heterosexual
    if (char.gender === 'male') return 'female';
    if (char.gender === 'female') return 'male';
    return rng.pick(['male', 'female']);
  };

  const candidates: DatingCandidate[] = [];
  for (let i = 0; i < 3; i += 1) {
    const gender = pickGender();
    const { firstName, lastName } = pickRandomName(rng, gender, char.country, char.region);
    const ageDelta = rng.int(-4, 5);
    const age = Math.max(18, char.age + ageDelta);
    const birthYear = game.currentYear - age;
    const dna = generateUniqueAvatarDNA({
      baseSeed: game.settings.worldSeed + game.currentYear * 31 + i * 997 + char.id.length * 17,
      birthYear,
      country: char.country,
      gender,
      generation: char.generation,
      usedDnaHashes: usedHashes,
      siblingSalt: i + 1,
    });
    const jobs = CAREER_CATALOG.filter((c) => !c.isUnderworld && (!c.minStartYear || c.minStartYear <= game.currentYear));
    const job = rng.pick(jobs);

    let eraNote = 'Hubungan diterima terbuka di era ini.';
    if (char.orientation === 'homosexual' && isHistorical && game.currentYear < 2015) {
      eraNote = 'Mode Realistis Sejarah: perlu kehati-hatian & privasi terhadap norma sosial era ini.';
    } else if (!isHistorical) {
      eraNote = 'Mode Bebas: orientasi & pernikahan bebas tanpa hambatan norma era.';
    }

    candidates.push({
      id: `cand_${game.currentYear}_${char.id}_${i}_${rng.int(100, 999)}`,
      firstName,
      lastName,
      gender,
      orientation: char.orientation === 'homosexual' ? 'homosexual' : char.orientation === 'asexual' ? 'asexual' : 'heterosexual',
      age,
      country: char.country,
      region: char.region,
      dna,
      jobTitle: job?.title ?? 'Pekerja Mandiri',
      charmScore: rng.int(52, 95),
      wealthPPU: Number(rng.float(4, 38).toFixed(1)),
      parentalBlessingLikely: isHistorical && char.orientation === 'homosexual' && game.currentYear < 2015 ? rng.chance(0.28) : rng.chance(0.72),
      eraNote,
      meetMethod: rng.pick(meetMethods),
    });
  }
  return candidates;
}

export function getEventById(eventId: string | undefined): BranchedEventDef | undefined {
  if (!eventId) return undefined;
  return (
    INFANT_EVENTS.find((e) => e.id === eventId) ??
    ALL_BRANCHED_EVENTS.find((e) => e.id === eventId) ??
    FUTURE_TEMPLATES.eventTemplates.find((e) => e.id === eventId)
  );
}

export function pickPendingEventForCharacter(
  char: Character,
  game: GameState,
  meta: GameUIMeta,
  rng: DeterministicRNG,
): BranchedEventDef | undefined {
  if (!char.isAlive || char.slotMode !== 'active') return undefined;
  const resolved = new Set(meta.resolvedOneTimeEvents[char.id] ?? []);
  const infant = INFANT_EVENTS.find((e) => e.minAge === char.age && !resolved.has(e.id));
  if (infant) return infant;

  // Gunakan future template jika 2027+ dan sedang ada era masa depan
  const activeEra = game.futureEras.find((e) => e.id === game.currentFutureEraId);
  const pool: BranchedEventDef[] = [
    ...getEligibleEventsForAge(char.age, { includeUnderworld: char.age >= 18 && char.underworld.isActive }),
  ];
  if (activeEra && char.age >= 16) {
    for (const fe of FUTURE_TEMPLATES.eventTemplates) {
      if (fe.theme === 'any' || fe.theme === activeEra.theme) {
        pool.push(fe);
      }
    }
  }

  const filtered = pool.filter((ev) => {
    if (ev.oneTime && resolved.has(ev.id)) return false;
    if (ev.crisisOnly && !game.activeCrisisName) return false;
    if (ev.yearRange) {
      if (game.currentYear < ev.yearRange[0] || game.currentYear > ev.yearRange[1]) return false;
    }
    if (ev.clusterIds && char.career && !ev.clusterIds.includes(char.career.clusterId)) return false;
    if (ev.underworldProfession && char.underworld.profession !== ev.underworldProfession) return false;
    // Prioritaskan event 18+ hanya jika karakter sudah >= 18
    const isUnderworld = EVENT_MODULES.underworld_18plus.some((u) => u.id === ev.id);
    if (isUnderworld && (char.age < 18 || !char.underworld.isActive)) return false;
    return true;
  });

  if (filtered.length === 0) return undefined;
  // Bobot sederhana
  return rng.pick(filtered);
}

export function getCharacterNetWorthPPU(char: Character): number {
  const holdingsValue = char.holdings.reduce((acc, h) => acc + h.marketValuePPU, 0);
  return Math.max(0, Number((char.personalCashPPU + holdingsValue - char.personalDebtPPU).toFixed(2)));
}

export function appendYearSnapshotsAndEras(
  game: GameState,
  prevMeta: GameUIMeta,
  rng: DeterministicRNG,
): GameUIMeta {
  const lifeSnapshots = { ...prevMeta.lifeSnapshots };
  for (const char of Object.values(game.characters)) {
    if (!char.isAlive) continue;
    const prev = lifeSnapshots[char.id] ?? [];
    const last = prev[prev.length - 1];
    if (!last || last.year !== game.currentYear) {
      lifeSnapshots[char.id] = [
        ...prev.slice(-80),
        {
          year: game.currentYear,
          age: char.age,
          health: char.stats.health,
          happiness: char.stats.happiness,
          netWorthPPU: getCharacterNetWorthPPU(char),
        },
      ];
    }
  }

  const visitedEras = [...prevMeta.visitedEras];
  const pushStamp = (stamp: VisitedEraStamp) => {
    if (!visitedEras.some((e) => e.id === stamp.id)) {
      visitedEras.push(stamp);
    }
  };

  const decadeStart = Math.floor(game.currentYear / 10) * 10;
  if (game.currentYear <= 2026) {
    pushStamp({
      id: `hist_${decadeStart}`,
      label: `Dekade ${decadeStart}an`,
      year: game.currentYear,
      kind: 'history',
    });
  } else {
    const activeEra = game.futureEras.find((e) => e.id === game.currentFutureEraId);
    if (activeEra) {
      pushStamp({
        id: activeEra.id,
        label: activeEra.name,
        year: game.currentYear,
        kind: 'future',
      });
    }
  }
  if (game.activeCrisisName) {
    pushStamp({
      id: `crisis_${game.activeCrisisName.replace(/\s+/g, '_').toLowerCase()}_${game.currentYear}`,
      label: game.activeCrisisName,
      year: game.currentYear,
      kind: 'crisis',
    });
  }

  const pendingEvents: Record<string, string> = {};
  for (const activeId of game.dynasty.activeCharacterIds) {
    const char = game.characters[activeId];
    if (!char || !char.isAlive) continue;
    const ev = pickPendingEventForCharacter(char, game, prevMeta, rng);
    if (ev) pendingEvents[activeId] = ev.id;
  }

  const luckyYear = !game.activeCrisisName && rng.chance(0.16);

  return {
    ...prevMeta,
    lifeSnapshots,
    visitedEras: visitedEras.slice(-32),
    pendingEvents,
    quickActionsUsed: {},
    luckyYear,
  };
}

export function getEducationRank(level: string): number {
  const order: Record<string, number> = {
    none: 0,
    elementary: 1,
    junior_high: 2,
    high_school: 3,
    vocational_hs: 3,
    diploma_d3: 4,
    bachelor_s1: 5,
    master_s2: 6,
    doctorate_s3: 7,
  };
  return order[level] ?? 0;
}

export const SIDE_HUSTLES = [
  { id: 'ojol', label: 'Ojek Online / Kurir', minAge: 18, minYear: 2012, payPPU: 3.2, stress: 10, health: -2, outfit: 'ojol_courier' as const },
  { id: 'warung', label: 'Jualan Makanan / Warung', minAge: 16, minYear: 1950, payPPU: 2.6, stress: 8, health: -1 },
  { id: 'freelance', label: 'Freelance Desain / Tulisan', minAge: 17, minYear: 1980, payPPU: 3.6, stress: 9, health: 0 },
  { id: 'tutor', label: 'Les Privat / Guru Bimbel', minAge: 17, minYear: 1950, payPPU: 2.4, stress: 5, health: 0 },
  { id: 'konten', label: 'Konten Digital / Live', minAge: 18, minYear: 2010, payPPU: 4.1, stress: 12, health: -1 },
] as const;

export const QUICK_ACTIONS = [
  { id: 'olahraga', label: 'Olahraga Ringan', hint: '+6 Sehat, -4 Stres', health: 6, happiness: 3, smarts: 0, stress: -4, rep: 0 },
  { id: 'belajar', label: 'Belajar Mandiri', hint: '+5 Cerdas, +2 Stres', health: 0, happiness: 1, smarts: 5, stress: 2, rep: 1 },
  { id: 'ngobrol', label: 'Silahturahmi Keluarga', hint: '+6 Bahagia, +2 Rep', health: 0, happiness: 6, smarts: 0, stress: -3, rep: 2 },
  { id: 'istirahat', label: 'Istirahat / Meditasi', hint: '+3 Sehat, -9 Stres', health: 3, happiness: 4, smarts: 0, stress: -9, rep: 0 },
  { id: 'riset', label: 'Riset Pasar & Berita', hint: '+3 Cerdas, +1 Rep', health: 0, happiness: 1, smarts: 3, stress: 1, rep: 1 },
] as const;

export const ACTIONS_PER_YEAR = 4;
