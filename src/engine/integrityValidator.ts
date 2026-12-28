import {
  MAX_ACTIVE_CHARACTERS,
  type Character,
  type GameState,
  type IntegrityReport,
} from '../types/index.ts';
import { clamp, hashString, roundTo } from './rng.ts';
import { REGIONS } from '../data/regions.ts';
import { normalizeTraitPairs } from './traits.ts';
import { normalizeWillDocument } from './dynastyEngine.ts';

/**
 * End-of-Year Integrity Validator.
 * Dipanggil otomatis di akhir setiap tahun untuk menjamin tidak ada NaN, Infinity,
 * duplikasi DNA, pelanggaran batas 4 karakter aktif, atau inkonsistensi ekonomi.
 */
export function validateAndRepairGameState(state: GameState): {
  state: GameState;
  report: IntegrityReport;
} {
  const fixesApplied: string[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];

  const assetMap = new Map(state.marketAssets.map((a) => [a.id, a]));
  const nextChars: Record<string, Character> = {};
  const seenDna = new Set<string>();

  for (const [id, rawChar] of Object.entries(state.characters)) {
    let char: Character = rawChar;

    // 1) DNA unik
    if (seenDna.has(char.dna.dnaHash)) {
      const patchedHash = `${char.dna.dnaHash}_fix_${id.slice(-4)}`;
      char = { ...char, dna: { ...char.dna, dnaHash: patchedHash } };
      fixesApplied.push(`Memperbaiki duplikasi DNA pada ${char.firstName}.`);
    }
    seenDna.add(char.dna.dnaHash);

    // 2) Clamp statistik 0..100 & cegah NaN
    const nextStats = {
      health: clamp(char.stats.health, 0, 100),
      happiness: clamp(char.stats.happiness, 0, 100),
      smarts: clamp(char.stats.smarts, 0, 100),
      looks: clamp(char.stats.looks, 0, 100),
      reputation: clamp(char.stats.reputation, 0, 100),
      stigma: clamp(char.stats.stigma, 0, 100),
      stress: clamp(char.stats.stress, 0, 100),
    };
    if (JSON.stringify(nextStats) !== JSON.stringify(char.stats)) {
      char = { ...char, stats: nextStats };
      fixesApplied.push(`Menormalkan rentang stat 0–100 untuk ${char.firstName}.`);
    }

    // 3) Pasangan 24 traits harus selalu berjumlah 100
    const normalizedTraits = normalizeTraitPairs(char.traits);
    if (JSON.stringify(normalizedTraits) !== JSON.stringify(char.traits)) {
      char = { ...char, traits: normalizedTraits };
      fixesApplied.push(`Menyelaraskan pasangan 24 traits untuk ${char.firstName}.`);
    }

    // 4) Guard dompet & utang dari NaN/Infinity
    const safeCash = Number.isFinite(char.personalCashPPU) ? roundTo(char.personalCashPPU, 3) : 0;
    const safeDebt = Number.isFinite(char.personalDebtPPU)
      ? roundTo(Math.max(0, char.personalDebtPPU), 3)
      : 0;
    if (safeCash !== char.personalCashPPU || safeDebt !== char.personalDebtPPU) {
      char = { ...char, personalCashPPU: safeCash, personalDebtPPU: safeDebt };
      fixesApplied.push(`Memperbaiki nilai kas/utang tidak valid untuk ${char.firstName}.`);
    }

    // 5) Sinkronisasi holding (nilai pasar & unrealized P&L)
    const cleanHoldings = char.holdings
      .filter((h) => Number.isFinite(h.quantity) && h.quantity > 0)
      .map((h) => {
        const assetPrice = assetMap.get(h.assetId)?.pricePPU ?? h.currentPricePPU;
        const safePrice = Number.isFinite(assetPrice) && assetPrice > 0 ? assetPrice : 1;
        const marketValuePPU = roundTo(h.quantity * safePrice, 3);
        const unrealizedPnLPPU = roundTo((safePrice - h.avgBuyPricePPU) * h.quantity, 3);
        const costBasis = h.avgBuyPricePPU * h.quantity;
        return {
          ...h,
          currentPricePPU: safePrice,
          marketValuePPU,
          unrealizedPnLPPU,
          unrealizedPnLPct: costBasis > 0 ? roundTo((unrealizedPnLPPU / costBasis) * 100, 2) : 0,
        };
      });

    if (cleanHoldings.length !== char.holdings.length) {
      fixesApplied.push(`Menghapus holding kosong/tidak valid pada ${char.firstName}.`);
    }
    char = { ...char, holdings: cleanHoldings };

    // 6) Normalisasi usia
    const expectedAge = Math.max(0, state.currentYear - char.birthYear);
    if (char.isAlive && char.age !== expectedAge) {
      char = { ...char, age: expectedAge };
      fixesApplied.push(`Menyelaraskan usia ${char.firstName} ke ${expectedAge}.`);
    }

    // 6b) Migrasi save lama: latar wilayah & KTP
    if (char.hasKtp === undefined) {
      char = { ...char, hasKtp: char.age >= 17 && char.holdings.length > 0 };
    }
    if (char.country === 'ID' && (!char.originRegion || !char.originCity)) {
      const originRegion = char.originRegion ?? char.region ?? 'jawa';
      const { cities } = REGIONS[originRegion];
      char = { ...char, originRegion, originCity: char.originCity ?? cities[parseInt(hashString(id), 16) % cities.length] };
    }

    // 7) Normalisasi surat wasiat
    const normalizedWill = normalizeWillDocument(char.will, state.characters);
    char = { ...char, will: normalizedWill };

    // 8) Flag karakter non-hidup tidak boleh berada di mode active
    if (!char.isAlive && char.slotMode === 'active') {
      char = { ...char, slotMode: 'passive' };
      fixesApplied.push(`Menurunkan karakter wafat ${char.firstName} ke mode pasif.`);
    }

    nextChars[id] = char;
  }

  // 9) Pastikan jumlah karakter Aktif hidup <= 4
  const seenActive = new Set<string>();
  const validActiveIds: string[] = [];
  for (const id of state.dynasty.activeCharacterIds) {
    if (seenActive.has(id)) continue;
    const c = nextChars[id];
    if (c && c.isAlive) {
      seenActive.add(id);
      validActiveIds.push(id);
    }
  }

  if (validActiveIds.length > MAX_ACTIVE_CHARACTERS) {
    const trimmed = validActiveIds.splice(MAX_ACTIVE_CHARACTERS);
    for (const id of trimmed) {
      nextChars[id] = { ...nextChars[id], slotMode: 'passive' };
    }
    fixesApplied.push(`Memangkas slot aktif agar tidak melebihi ${MAX_ACTIVE_CHARACTERS} karakter.`);
  }

  // Sinkronkan flag slotMode pada seluruh karakter
  for (const [id, char] of Object.entries(nextChars)) {
    const shouldBeActive = validActiveIds.includes(id);
    if (shouldBeActive && char.slotMode !== 'active') {
      nextChars[id] = { ...char, slotMode: 'active' };
    } else if (!shouldBeActive && char.slotMode === 'active') {
      nextChars[id] = { ...char, slotMode: 'passive' };
    }
  }

  // 10) Pastikan focusedCharacterId valid
  let focusedId = state.dynasty.focusedCharacterId;
  if (!validActiveIds.includes(focusedId)) {
    if (validActiveIds.length > 0) {
      focusedId = validActiveIds[0];
      fixesApplied.push(`Memindahkan fokus ke karakter aktif yang tersedia.`);
    } else {
      warnings.push('Tidak ada karakter hidup tersisa di dinasti.');
    }
  }

  // 11) Cek mata uang bebas NaN / Infinity
  let nextCurrency = state.currency;
  if (!Number.isFinite(nextCurrency.nominalPerPPU) || nextCurrency.nominalPerPPU <= 0) {
    nextCurrency = { ...nextCurrency, nominalPerPPU: 1000 };
    errors.push('Indeks nominal mata uang tidak valid; dikembalikan ke nilai aman 1000.');
  }

  // 12) Pastikan Kas Keluarga aman
  const safeTreasury = Number.isFinite(state.dynasty.familyTreasuryPPU)
    ? roundTo(Math.max(0, state.dynasty.familyTreasuryPPU), 3)
    : 0;
  if (safeTreasury !== state.dynasty.familyTreasuryPPU) {
    fixesApplied.push('Memperbaiki nilai Kas Keluarga.');
  }

  const maxGen = Object.values(nextChars).reduce(
    (max, c) => Math.max(max, c.generation),
    1,
  );

  // 13) Pastikan tahun >= 2027 selalu terhubung ke FutureEra
  if (state.currentYear >= 2027 && !state.currentFutureEraId) {
    warnings.push(`Tahun ${state.currentYear} belum memiliki FutureEra aktif.`);
  }

  const report: IntegrityReport = {
    checkedYear: state.currentYear,
    isValid: errors.length === 0,
    fixesApplied,
    warnings,
    errors,
  };

  return {
    state: {
      ...state,
      characters: nextChars,
      usedDnaHashes: Array.from(seenDna),
      currency: nextCurrency,
      dynasty: {
        ...state.dynasty,
        familyTreasuryPPU: safeTreasury,
        activeCharacterIds: validActiveIds,
        focusedCharacterId: focusedId,
        totalGenerationsReached: Math.max(state.dynasty.totalGenerationsReached, maxGen),
      },
      lastIntegrityReport: report,
    },
    report,
  };
}
