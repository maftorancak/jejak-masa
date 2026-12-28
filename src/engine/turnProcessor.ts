import {
  FUTURE_START_YEAR,
  GAME_STATE_SCHEMA_VERSION,
  type Character,
  type GameState,
  type LifeLogEntry,
  type NewGameConfig,
  type ParentingStyle,
} from '../types/index.ts';
import { generateUniqueAvatarDNA } from './avatarGenetics.ts';
import {
  advanceDynastyAssets,
  executeWillAndSuccession,
  getDynastyLifeExpectancyBonus,
  runAutoPilotForCharacter,
  updatePolyHarmony,
} from './dynastyEngine.ts';
import type { EchoRule } from '../types/index.ts';
import { processSecretsAndEchoes } from './echoEngine.ts';
import {
  ensureFutureEraForYear,
  getHistoricalYearSnapshot,
  isFutureCrisisActive,
} from './futureEngine.ts';
import { validateAndRepairGameState } from './integrityValidator.ts';
import {
  advanceCurrencyWithInflation,
  advanceMarketPrices,
  createInitialCurrencyState,
  createInitialMarketAssets,
  injectFutureEraAssets,
  syncHoldingsAndPayYield,
} from './marketEngine.ts';
import { clamp, DeterministicRNG, roundTo } from './rng.ts';
import {
  applyTraitDrift,
  generateInitialTraits,
  PARENTING_DRIFT,
  summarizeTraitsAt18,
} from './traits.ts';
import { REGIONS } from '../data/regions.ts';

const MAX_LOG_ENTRIES = 160;

/**
 * Membuat GameState awal untuk karakter pendiri dinasti.
 */
export function createInitialGameState(config: NewGameConfig): GameState {
  const worldSeed =
    config.worldSeed ?? Math.floor(Math.random() * 900_000_000) + 100_000;
  const rng = new DeterministicRNG(worldSeed, 0);
  const startYear = clamp(Math.floor(config.startYear), 1950, 2500);
  const startingAge = clamp(Math.floor(config.startingAge ?? 0), 0, 80);
  const birthYear = startYear - startingAge;

  const usedDnaHashes = new Set<string>();
  const dna = generateUniqueAvatarDNA({
    baseSeed: worldSeed,
    birthYear,
    country: config.country,
    gender: config.gender,
    generation: 1,
    usedDnaHashes,
  });

  const traits = generateInitialTraits(rng);
  const parentingStyles: ParentingStyle[] = ['warm', 'authoritative', 'permissive', 'strict'];
  const parentingReceived = rng.pick(parentingStyles);
  const founderId = rng.id('char');

  // RNG terpisah agar urutan acak pembuatan karakter tidak bergeser.
  const originRegion = config.country === 'ID' ? (config.region ?? 'jawa') : undefined;
  const originRng = new DeterministicRNG(worldSeed, 9001);
  const profile = originRegion ? REGIONS[originRegion] : undefined;
  const originCity = profile ? (config.originCity ?? originRng.pick(profile.cities)) : undefined;
  const fallbackFirst = profile ? originRng.pick(config.gender === 'female' ? profile.female : profile.male) : 'Raka';
  const fallbackLast = profile ? originRng.pick(profile.family) : 'Pratama';

  const startingCashPPU = roundTo(
    config.startingCashPPU ?? (startingAge < 17 ? 0 : config.difficulty === 'easy' ? 40 : config.difficulty === 'harsh' ? 8 : 18),
    2,
  );
  const expenseBase = startingAge >= 18 ? 6.5 : 1.5;

  const founder: Character = {
    id: founderId,
    firstName: config.firstName.trim() || fallbackFirst,
    lastName: config.lastName.trim() || fallbackLast,
    gender: config.gender,
    orientation: config.orientation,
    country: config.country,
    region: originRegion,
    originRegion,
    originCity,
    hasKtp: false,
    birthYear,
    isAlive: true,
    age: startingAge,
    generation: 1,
    slotMode: 'active',
    actedThisYear: false,
    dna,
    stats: {
      health: rng.int(72, 94),
      happiness: rng.int(65, 90),
      smarts: rng.int(48, 86),
      looks: clamp(dna.geneticAttractiveness + rng.int(-6, 6), 15, 98),
      reputation: 50,
      stigma: 0,
      stress: 10,
    },
    traits,
    traitSummaryAt18: startingAge >= 18 ? summarizeTraitsAt18(traits, startYear) : undefined,
    parentingReceived,
    personalCashPPU: startingCashPPU,
    personalDebtPPU: 0,
    annualLivingExpensePPU: expenseBase,
    holdings: [],
    fireStatus: {
      isAchieved: false,
      annualLivingExpensePPU: expenseBase,
      annualPassiveIncomePPU: 0,
      totalNetWorthPPU: startingCashPPU,
      fireNumberPPU: roundTo(expenseBase * 25, 2),
      progressPct: roundTo((startingCashPPU / (expenseBase * 25)) * 100, 1),
    },
    education: {
      currentLevel: startingAge < 6 ? 'none' : startingAge < 12 ? 'elementary' : startingAge < 15 ? 'junior_high' : startingAge < 18 ? 'high_school' : 'bachelor_s1',
      highestCompleted: startingAge >= 18 ? 'high_school' : 'none',
      isEnrolled: startingAge >= 6 && startingAge <= 21,
      isNightClass: false,
      hasScholarship: false,
      yearsInCurrentLevel: 0,
      gpa: 3.1,
      certifications: [],
    },
    career:
      startingAge >= 22
        ? {
            careerId: 'starter_clerk',
            title: 'Staf Administrasi',
            clusterId: 4,
            level: 1,
            yearsInCareer: 0,
            annualSalaryPPU: 11,
            performance: 65,
            stress: 28,
            isRemote: false,
            isUnderworld: false,
            isRetired: false,
          }
        : null,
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
    relationships: [],
    polyHarmony: {
      harmonyScore: 100,
      isActive: false,
      partnerCount: 0,
      arrangement: 'together',
    },
    will: {
      lastUpdatedYear: startYear,
      allocations: [],
      charityDonationPct: 0,
      notes: 'Surat wasiat awal dinasti.',
    },
    memoryFlagIds: [],
    milestones: [`Lahir pada tahun ${birthYear} sebagai pendiri dinasti ${config.lastName.trim() || fallbackLast}.`],
    isPromotedSpouse: false,
    personalLifeExpectancyBonus: 0,
  };

  let futureEras = ensureFutureEraForYear(worldSeed, [], startYear).eras;
  const activeEra = ensureFutureEraForYear(worldSeed, futureEras, startYear).activeEra;
  let marketAssets = createInitialMarketAssets(startYear);
  if (activeEra) {
    marketAssets = injectFutureEraAssets(marketAssets, activeEra);
  }

  const headline =
    startYear < FUTURE_START_YEAR
      ? getHistoricalYearSnapshot(startYear, config.country).headline
      : activeEra?.headlineTemplate ?? `Memasuki tahun ${startYear}.`;

  const nowISO = new Date().toISOString();
  const initialState: GameState = {
    schemaVersion: GAME_STATE_SCHEMA_VERSION,
    saveId: `save_${worldSeed}_${Date.now().toString(36)}`,
    createdAtISO: nowISO,
    updatedAtISO: nowISO,
    settings: {
      country: config.country,
      region: founder.region,
      difficulty: config.difficulty,
      historyMode: config.historyMode,
      startYear,
      worldSeed,
    },
    currentYear: startYear,
    turnCount: 0,
    rngCursor: rng.getCursor(),
    characters: { [founderId]: founder },
    usedDnaHashes: Array.from(usedDnaHashes),
    dynasty: {
      familyName: founder.lastName,
      foundedYear: startYear,
      founderCharacterId: founderId,
      familyTreasuryPPU: config.difficulty === 'easy' ? 25 : 8,
      activeCharacterIds: [founderId],
      focusedCharacterId: founderId,
      businesses: [],
      legacyProjects: [],
      totalGenerationsReached: 1,
      familyPrestige: 10,
    },
    currency: createInitialCurrencyState(config.country, startYear),
    marketAssets,
    futureEras,
    currentFutureEraId: activeEra?.id,
    currentHeadline: headline,
    activeCrisisName:
      startYear < FUTURE_START_YEAR
        ? getHistoricalYearSnapshot(startYear, config.country).crisisName
        : undefined,
    memoryFlags: {},
    lifeLog: [
      {
        id: rng.id('log'),
        year: startYear,
        characterId: founderId,
        characterName: `${founder.firstName} ${founder.lastName}`,
        category: 'dynasty',
        severity: 'milestone',
        title: `Dinasti ${founder.lastName} Dimulai`,
        detail: `${founder.firstName} memulai perjalanan hidup di ${originCity ?? config.country} pada tahun ${startYear}.`,
      },
    ],
    lastIntegrityReport: null,
  };

  return validateAndRepairGameState(initialState).state;
}

/**
 * Memproses 1 giliran tahunan penuh:
 * 1) Timeline sejarah / pembangkitan gelombang FutureEra 2027–∞
 * 2) Inflasi & redenominasi otomatis Rupiah/mata uang
 * 3) Harga pasar, dividen/sewa, dan FIRE status
 * 4) Penuaan karakter, pola asuh, ringkasan usia 18, karier/underworld, auto-pilot
 * 5) Peluang rahasia terbongkar & Echoes from the Past lintas generasi
 * 6) Bisnis keluarga & Legacy Projects
 * 7) Mortalitas, surat wasiat, & transisi generasi tanpa jeda
 * 8) End-of-Year Integrity Validator
 */
export function processYearTurn(
  state: GameState,
  options?: { autoPilotUnactedActive?: boolean; monthlyMoney?: boolean; echoRules?: readonly EchoRule[] },
): GameState {
  const rng = new DeterministicRNG(state.settings.worldSeed, state.rngCursor);
  const nextYear = state.currentYear + 1;
  const newLogs: LifeLogEntry[] = [];

  // 1) Konteks Sejarah (1950–2026) atau FutureEra (2027–∞)
  let futureEras = state.futureEras;
  let currentFutureEraId: string | undefined;
  let inflationRate = 0.04;
  let marketReturnBias = 0.02;
  let activeCrisisName: string | undefined;
  let currentHeadline = `Tahun ${nextYear}.`;
  let eraLifeExpectancyDelta = 0;
  let eraProductivityMod = 1;
  let eraHappinessDelta = 0;
  let marketAssets = state.marketAssets;

  if (nextYear < FUTURE_START_YEAR) {
    const snap = getHistoricalYearSnapshot(nextYear, state.settings.country);
    inflationRate = snap.inflationRate;
    marketReturnBias = snap.marketReturnBias;
    activeCrisisName = snap.crisisName;
    currentHeadline = snap.headline;
    if (snap.crisisName) {
      eraHappinessDelta = -3;
    }
  } else {
    const eraCheck = ensureFutureEraForYear(state.settings.worldSeed, futureEras, nextYear);
    futureEras = eraCheck.eras;
    const activeEra = eraCheck.activeEra;
    if (activeEra) {
      currentFutureEraId = activeEra.id;
      eraLifeExpectancyDelta = activeEra.lifeExpectancyDelta;
      eraProductivityMod = activeEra.productivityModifier;
      inflationRate = clamp(0.03 + activeEra.inflationModifier, 0.005, 0.28);
      marketReturnBias = activeEra.marketReturnModifier;
      currentHeadline = `${activeEra.name}: ${activeEra.tagline}`;

      for (const created of eraCheck.newlyGenerated) {
        marketAssets = injectFutureEraAssets(marketAssets, created);
        newLogs.push({
          id: rng.id('log'),
          year: nextYear,
          category: 'future',
          severity: 'milestone',
          title: `Gelombang Era Baru: ${created.name}`,
          detail: `Modifier aktif: Harapan hidup ${created.lifeExpectancyDelta >= 0 ? '+' : ''}${created.lifeExpectancyDelta} th, Karier baru: ${created.newCareers.map((c) => c.title).join(', ')}, Aset baru: ${created.newAssets.map((a) => a.symbol).join(', ')}.`,
        });
      }

      // Pastikan aset era aktif selalu terinjeksi (idempotent)
      marketAssets = injectFutureEraAssets(marketAssets, activeEra);

      if (isFutureCrisisActive(activeEra, nextYear)) {
        activeCrisisName = activeEra.crisis.name;
        inflationRate = clamp(inflationRate + activeEra.crisis.inflationShock, 0.005, 0.45);
        marketReturnBias += activeEra.crisis.marketShock;
        eraHappinessDelta += activeEra.crisis.happinessDelta;
        currentHeadline = `[KRISIS] ${activeEra.crisis.name} — ${activeEra.crisis.description}`;
      }
    }
  }

  // 2) Inflasi & Redenominasi otomatis
  const currencyResult = advanceCurrencyWithInflation(state.currency, inflationRate, nextYear);
  for (const r of currencyResult.redenominations) {
    newLogs.push({
      id: rng.id('log'),
      year: nextYear,
      category: 'market',
      severity: 'warn',
      title: `Redenominasi Otomatis ${currencyResult.currency.code}`,
      detail: r.reason,
    });
  }

  // 3) Pasar tahunan
  marketAssets = advanceMarketPrices(marketAssets, nextYear, marketReturnBias, rng);

  // 4) Penuaan, pendapatan, biaya hidup, trait, dividen & auto-pilot
  let nextChars: Record<string, Character> = { ...state.characters };
  const autoPilotActive = options?.autoPilotUnactedActive ?? true;
  const newlyDeceasedIds: string[] = [];
  const legacyLifeBonus = getDynastyLifeExpectancyBonus(state.dynasty);

  for (const id of Object.keys(nextChars)) {
    let char = nextChars[id];
    if (!char.isAlive) continue;

    const nextAge = nextYear - char.birthYear;
    char = { ...char, age: nextAge };

    // Perkembangan masa kecil & pola asuh
    if (nextAge < 18) {
      char = {
        ...char,
        traits: applyTraitDrift(char.traits, PARENTING_DRIFT[char.parentingReceived]),
        annualLivingExpensePPU: nextAge >= 13 ? 2.8 : 1.5,
      };
    }

    // Ringkasan usia 18 ("Your thing" / "Hard going")
    if (nextAge === 18 && !char.traitSummaryAt18) {
      const summary = summarizeTraitsAt18(char.traits, nextYear);
      char = {
        ...char,
        traitSummaryAt18: summary,
        annualLivingExpensePPU: 6.5,
        milestones: [...char.milestones, summary.summaryNote],
      };
      newLogs.push({
        id: rng.id('log'),
        year: nextYear,
        characterId: char.id,
        characterName: `${char.firstName} ${char.lastName}`,
        category: 'childhood',
        severity: 'good',
        title: `Usia 18 Tercapai: ${char.firstName}`,
        detail: summary.summaryNote,
      });
    }

    // Jika Pasif atau Aktif yang memilih auto-pilot tahun ini
    if (char.slotMode === 'passive') {
      char = runAutoPilotForCharacter(char, rng);
    } else if (autoPilotActive && !char.actedThisYear) {
      // Karakter aktif mendapat gaji, biaya hidup, dan penyesuaian tahunan dasar
      let incomePPU = 0;
      if (char.career && !char.career.isRetired && !char.underworld.isInPrison) {
        incomePPU = roundTo(char.career.annualSalaryPPU * eraProductivityMod, 3);
      }
      const nextCash = roundTo(
        options?.monthlyMoney ? char.personalCashPPU : Math.max(0, char.personalCashPPU + incomePPU - char.annualLivingExpensePPU),
        3,
      );
      char = {
        ...char,
        personalCashPPU: nextCash,
        career: char.career
          ? { ...char.career, yearsInCareer: char.career.yearsInCareer + 1 }
          : null,
        stats: {
          ...char.stats,
          happiness: clamp(char.stats.happiness + eraHappinessDelta + rng.int(-2, 2), 0, 100),
          health: clamp(
            char.stats.health + (nextAge >= 60 ? rng.int(-5, -1) : nextAge >= 45 ? rng.int(-3, 1) : rng.int(-1, 2)),
            0,
            100,
          ),
        },
      };
    }

    // Penanganan penjara bagi karakter underworld
    if (char.underworld.isInPrison) {
      const rem = Math.max(0, char.underworld.prisonYearsRemaining - 1);
      char = {
        ...char,
        underworld: {
          ...char.underworld,
          prisonYearsRemaining: rem,
          isInPrison: rem > 0,
        },
      };
      if (rem === 0) {
        newLogs.push({
          id: rng.id('log'),
          year: nextYear,
          characterId: char.id,
          characterName: `${char.firstName} ${char.lastName}`,
          category: 'underworld',
          severity: 'info',
          title: `${char.firstName} Bebas dari Penjara`,
          detail: 'Kini kembali ke masyarakat dengan catatan hukum yang memengaruhi peluang karier.',
        });
      }
    }

    // Sinkronisasi portofolio & bayar dividen/sewa
    const synced = syncHoldingsAndPayYield(char, marketAssets);
    char = updatePolyHarmony(synced.character);
    char = { ...char, actedThisYear: false };

    // Evaluasi mortalitas berbasis harapan hidup dinamis + era modifier + legacy RS
    const baseLifeExp =
      72 +
      (state.settings.country === 'US' || state.settings.country === 'DE' ? 5 : 0) +
      (state.settings.difficulty === 'easy' ? 4 : state.settings.difficulty === 'harsh' ? -5 : 0) +
      eraLifeExpectancyDelta +
      legacyLifeBonus +
      char.personalLifeExpectancyBonus +
      (char.dna.geneticVitality - 55) * 0.12;

    let deathChance = 0;
    if (nextAge >= baseLifeExp + 12) {
      deathChance = 0.55;
    } else if (nextAge >= baseLifeExp) {
      deathChance = 0.14 + (nextAge - baseLifeExp) * 0.03;
    } else if (char.stats.health <= 5) {
      deathChance = 0.35;
    } else if (nextAge >= 75) {
      deathChance = 0.04;
    }

    if (deathChance > 0 && rng.chance(deathChance)) {
      char = {
        ...char,
        causeOfDeath: nextAge >= 65 ? 'Faktor usia lanjut' : 'Komplikasi kesehatan',
      };
      newlyDeceasedIds.push(id);
    }

    nextChars[id] = char;
  }

  // 5) Rahasia terbongkar & Echoes from the Past lintas generasi
  const echoResult = processSecretsAndEchoes(nextChars, state.memoryFlags, nextYear, rng, options?.echoRules);
  nextChars = echoResult.characters;
  newLogs.push(...echoResult.logs);

  // 6) Bisnis keluarga & Legacy Projects
  const dynastyResult = advanceDynastyAssets(state.dynasty, marketReturnBias, rng, nextYear);
  let nextDynasty = dynastyResult.dynasty;
  newLogs.push(...dynastyResult.logs);

  // 7) Eksekusi surat wasiat & transisi generasi tanpa jeda
  for (const deadId of newlyDeceasedIds) {
    const deceased = nextChars[deadId];
    if (!deceased || !deceased.isAlive) continue;
    const succession = executeWillAndSuccession(deceased, nextChars, nextDynasty, nextYear, rng);
    nextChars = succession.characters;
    nextDynasty = succession.dynasty;
    newLogs.push(succession.log);
  }

  if (activeCrisisName && !state.activeCrisisName) {
    newLogs.push({
      id: rng.id('log'),
      year: nextYear,
      category: 'world',
      severity: 'crisis',
      title: `Krisis Dimulai: ${activeCrisisName}`,
      detail: currentHeadline,
    });
  }

  const combinedLogs = [...newLogs, ...state.lifeLog].slice(0, MAX_LOG_ENTRIES);

  const preValidated: GameState = {
    ...state,
    updatedAtISO: new Date().toISOString(),
    currentYear: nextYear,
    turnCount: state.turnCount + 1,
    rngCursor: rng.getCursor(),
    characters: nextChars,
    dynasty: nextDynasty,
    currency: currencyResult.currency,
    marketAssets,
    futureEras,
    currentFutureEraId,
    currentHeadline,
    activeCrisisName,
    memoryFlags: echoResult.memoryFlags,
    lifeLog: combinedLogs,
  };

  // 8) End-of-Year Integrity Validator
  return validateAndRepairGameState(preValidated).state;
}
