import {
  MAX_ACTIVE_CHARACTERS,
  type Character,
  type DynastyState,
  type FamilyBusiness,
  type LegacyProject,
  type LifeLogEntry,
  type WillDocument,
} from '../types/index.ts';
import { clamp, type DeterministicRNG, roundTo } from './rng.ts';

/**
 * Mengatur promosi karakter (anak/pasangan mandiri) ke slot Aktif (maks. 4 karakter).
 */
export function promoteCharacterToActive(
  characters: Record<string, Character>,
  dynasty: DynastyState,
  characterId: string,
  demoteCharacterId?: string,
): { ok: boolean; characters: Record<string, Character>; dynasty: DynastyState; error?: string } {
  const target = characters[characterId];
  if (!target || !target.isAlive) {
    return { ok: false, characters, dynasty, error: 'Karakter tidak ditemukan atau sudah wafat.' };
  }
  if (dynasty.activeCharacterIds.includes(characterId)) {
    return { ok: true, characters, dynasty: { ...dynasty, focusedCharacterId: characterId } };
  }

  const nextActive = [...dynasty.activeCharacterIds];
  const nextChars = { ...characters };

  if (nextActive.length >= MAX_ACTIVE_CHARACTERS) {
    const victimId = demoteCharacterId ?? nextActive[nextActive.length - 1];
    if (!victimId || !nextActive.includes(victimId)) {
      return {
        ok: false,
        characters,
        dynasty,
        error: `Slot aktif penuh (maks. ${MAX_ACTIVE_CHARACTERS}). Pilih karakter untuk dijadikan Pasif.`,
      };
    }
    const idx = nextActive.indexOf(victimId);
    nextActive.splice(idx, 1);
    if (nextChars[victimId]) {
      nextChars[victimId] = { ...nextChars[victimId], slotMode: 'passive' };
    }
  }

  nextActive.push(characterId);
  nextChars[characterId] = {
    ...target,
    slotMode: 'active',
    isPromotedSpouse: target.relationships.some((r) => r.role === 'spouse' || r.role === 'partner'),
  };

  return {
    ok: true,
    characters: nextChars,
    dynasty: {
      ...dynasty,
      activeCharacterIds: nextActive,
      focusedCharacterId: characterId,
    },
  };
}

/**
 * Menghitung bar keharmonisan antar-pasangan (poligami / poliamori).
 */
export function updatePolyHarmony(character: Character): Character {
  const romanticLinks = character.relationships.filter(
    (r) => r.role === 'spouse' || r.role === 'partner',
  );
  const partnerCount = romanticLinks.length;
  if (partnerCount <= 1) {
    return {
      ...character,
      polyHarmony: {
        harmonyScore: 100,
        isActive: false,
        partnerCount,
        arrangement: romanticLinks[0]?.arrangement ?? 'together',
      },
    };
  }

  const consentRatio =
    romanticLinks.filter((r) => r.partnerConsent).length / partnerCount;
  const avgCloseness =
    romanticLinks.reduce((acc, r) => acc + r.closeness, 0) / partnerCount;
  const avgTrust =
    romanticLinks.reduce((acc, r) => acc + r.trust, 0) / partnerCount;
  const separateBonus = romanticLinks.every((r) => r.arrangement === 'separate_home') ? 8 : -4;
  const score = Math.round(
    clamp(avgCloseness * 0.4 + avgTrust * 0.35 + consentRatio * 30 + separateBonus, 0, 100),
  );

  return {
    ...character,
    polyHarmony: {
      harmonyScore: score,
      isActive: true,
      partnerCount,
      arrangement: romanticLinks.some((r) => r.arrangement === 'separate_home')
        ? 'separate_home'
        : 'together',
    },
  };
}

/**
 * Auto-pilot untuk anggota keluarga Pasif (dan digunakan saat pemain menekan
 * "Otomatis Tahun Ini" pada karakter aktif yang belum bertindak).
 */
export function runAutoPilotForCharacter(
  character: Character,
  rng: DeterministicRNG,
): Character {
  if (!character.isAlive) return character;

  let incomePPU = 0;
  if (character.career && !character.career.isRetired && !character.underworld.isInPrison) {
    incomePPU = character.career.annualSalaryPPU;
  }

  const expensePPU = character.annualLivingExpensePPU;
  const netDelta = incomePPU - expensePPU;
  const nextCash = roundTo(Math.max(0, character.personalCashPPU + netDelta), 3);

  const healthDrift = character.age >= 60 ? rng.int(-4, -1) : rng.int(-2, 2);
  const happinessDrift = netDelta >= 0 ? rng.int(-1, 3) : rng.int(-4, 1);

  return {
    ...character,
    personalCashPPU: nextCash,
    actedThisYear: true,
    stats: {
      ...character.stats,
      health: clamp(character.stats.health + healthDrift, 0, 100),
      happiness: clamp(character.stats.happiness + happinessDrift, 0, 100),
      stress: clamp(
        character.stats.stress + (character.career && !character.career.isRetired ? rng.int(-3, 4) : -4),
        0,
        100,
      ),
    },
  };
}

/**
 * Memperbarui kinerja bisnis keluarga bersama dan proyek legacy tiap tahun.
 */
export function advanceDynastyAssets(
  dynasty: DynastyState,
  marketReturnBias: number,
  rng: DeterministicRNG,
  year: number,
): { dynasty: DynastyState; logs: LifeLogEntry[] } {
  const logs: LifeLogEntry[] = [];
  let treasury = dynasty.familyTreasuryPPU;
  let prestige = dynasty.familyPrestige;

  const businesses: FamilyBusiness[] = dynasty.businesses.map((biz) => {
    const growthRate = clamp(0.05 + marketReturnBias + rng.normal(0, 0.1), -0.3, 0.35);
    const nextValuation = roundTo(Math.max(5, biz.valuationPPU * (1 + growthRate)), 2);
    const profit = roundTo(nextValuation * clamp(0.08 + marketReturnBias * 0.5, -0.05, 0.2), 2);
    const familyShareProfit = roundTo(profit * (biz.familyOwnershipPct / 100), 2);
    treasury = roundTo(Math.max(0, treasury + familyShareProfit), 3);

    return {
      ...biz,
      valuationPPU: nextValuation,
      annualProfitPPU: profit,
      healthScore: Math.round(clamp(biz.healthScore + (profit >= 0 ? 2 : -5), 5, 100)),
    };
  });

  const legacyProjects: LegacyProject[] = dynasty.legacyProjects.map((proj) => {
    if (proj.isCompleted) {
      prestige += proj.prestigeBonus * 0.1;
      return proj;
    }
    if (proj.investedPPU >= proj.targetCostPPU) {
      prestige += proj.prestigeBonus;
      logs.push({
        id: rng.id('log'),
        year,
        category: 'legacy',
        severity: 'milestone',
        title: `Legacy Project Selesai: ${proj.name}`,
        detail: `Dinasti menerima bonus prestise +${proj.prestigeBonus} dan manfaat lintas generasi.`,
      });
      return { ...proj, isCompleted: true };
    }
    return proj;
  });

  return {
    dynasty: {
      ...dynasty,
      familyTreasuryPPU: roundTo(treasury, 3),
      familyPrestige: roundTo(prestige, 1),
      businesses,
      legacyProjects,
    },
    logs,
  };
}

export function getDynastyLifeExpectancyBonus(dynasty: DynastyState): number {
  return dynasty.legacyProjects
    .filter((p) => p.isCompleted)
    .reduce((acc, p) => acc + p.lifeExpectancyBonus, 0);
}

/**
 * Mengeksekusi surat wasiat (WillDocument) saat karakter wafat
 * dan memastikan transisi generasi tanpa jeda (mempromosikan ahli waris ke slot Aktif).
 */
export function executeWillAndSuccession(
  deceased: Character,
  characters: Record<string, Character>,
  dynasty: DynastyState,
  currentYear: number,
  rng: DeterministicRNG,
): { characters: Record<string, Character>; dynasty: DynastyState; log: LifeLogEntry } {
  const nextChars = { ...characters };
  const holdingsValue = deceased.holdings.reduce((acc, h) => acc + h.marketValuePPU, 0);
  const grossEstate = Math.max(0, deceased.personalCashPPU + holdingsValue - deceased.personalDebtPPU);
  const charityShare = clamp(deceased.will.charityDonationPct, 0, 100) / 100;
  const charityAmount = roundTo(grossEstate * charityShare, 3);
  const distributable = roundTo(grossEstate - charityAmount, 3);

  // Kumpulkan ahli waris hidup dari wasiat; jika kosong, jatuhkan ke anak/pasangan hidup
  const validAllocations = deceased.will.allocations.filter(
    (a) => nextChars[a.beneficiaryCharacterId]?.isAlive,
  );

  let nextTreasury = dynasty.familyTreasuryPPU;
  let heirIds: string[] = [];

  if (validAllocations.length > 0 && distributable > 0) {
    const totalWeight = validAllocations.reduce((acc, a) => acc + Math.max(0, a.sharePct), 0) || 1;
    for (const alloc of validAllocations) {
      const target = nextChars[alloc.beneficiaryCharacterId];
      const payout = roundTo(distributable * (Math.max(0, alloc.sharePct) / totalWeight), 3);
      nextChars[target.id] = {
        ...target,
        personalCashPPU: roundTo(target.personalCashPPU + payout, 3),
      };
      heirIds.push(target.id);
    }
  } else {
    const fallbackHeirs = Object.values(nextChars).filter(
      (c) =>
        c.isAlive &&
        (deceased.childrenIds.includes(c.id) ||
          deceased.relationships.some(
            (r) => r.targetCharacterId === c.id && (r.role === 'spouse' || r.role === 'partner'),
          )),
    );
    if (fallbackHeirs.length > 0 && distributable > 0) {
      const share = roundTo(distributable / fallbackHeirs.length, 3);
      for (const heir of fallbackHeirs) {
        nextChars[heir.id] = {
          ...heir,
          personalCashPPU: roundTo(heir.personalCashPPU + share, 3),
        };
      }
      heirIds = fallbackHeirs.map((h) => h.id);
    } else if (distributable > 0) {
      // Tidak ada ahli waris langsung → masuk Kas Keluarga
      nextTreasury = roundTo(nextTreasury + distributable, 3);
    }
  }

  // Kosongkan harta karakter yang wafat
  nextChars[deceased.id] = {
    ...deceased,
    isAlive: false,
    deathYear: currentYear,
    slotMode: 'passive',
    personalCashPPU: 0,
    holdings: [],
  };

  // Transisi slot aktif tanpa jeda
  const activeIds = dynasty.activeCharacterIds.filter(
    (id) => id !== deceased.id && nextChars[id]?.isAlive,
  );

  if (activeIds.length < MAX_ACTIVE_CHARACTERS) {
    const candidateHeir =
      heirIds.find((id) => nextChars[id]?.isAlive && !activeIds.includes(id)) ??
      Object.values(nextChars).find((c) => c.isAlive && !activeIds.includes(c.id))?.id;

    if (candidateHeir) {
      activeIds.push(candidateHeir);
      nextChars[candidateHeir] = { ...nextChars[candidateHeir], slotMode: 'active' };
    }
  }

  const nextFocused = activeIds.includes(dynasty.focusedCharacterId)
    ? dynasty.focusedCharacterId
    : activeIds[0] ?? deceased.id;

  const log: LifeLogEntry = {
    id: rng.id('log'),
    year: currentYear,
    characterId: deceased.id,
    characterName: `${deceased.firstName} ${deceased.lastName}`,
    category: 'dynasty',
    severity: 'milestone',
    title: `${deceased.firstName} ${deceased.lastName} Wafat (${deceased.age} th)`,
    detail:
      heirIds.length > 0
        ? `Warisan ${distributable.toFixed(1)} PPU dibagi ke ${heirIds.length} ahli waris. Donasi amal: ${charityAmount.toFixed(1)} PPU.`
        : `Harta sisa ${distributable.toFixed(1)} PPU dialihkan ke Kas Keluarga.`,
  };

  return {
    characters: nextChars,
    dynasty: {
      ...dynasty,
      familyTreasuryPPU: nextTreasury,
      familyPrestige: roundTo(dynasty.familyPrestige + (charityAmount > 10 ? 8 : 0), 1),
      activeCharacterIds: activeIds,
      focusedCharacterId: nextFocused,
    },
    log,
  };
}

export function normalizeWillDocument(
  will: WillDocument,
  characters: Record<string, Character>,
): WillDocument {
  const validAllocs = will.allocations.filter(
    (a) => Boolean(characters[a.beneficiaryCharacterId]) && Number.isFinite(a.sharePct),
  );
  const charity = clamp(will.charityDonationPct, 0, 100);

  if (validAllocs.length === 0) {
    return { ...will, allocations: [], charityDonationPct: charity };
  }

  const maxDistributable = 100 - charity;
  const total = validAllocs.reduce((acc, a) => acc + Math.max(0, a.sharePct), 0);
  if (total <= 0) {
    const equal = roundTo(maxDistributable / validAllocs.length, 2);
    return {
      ...will,
      charityDonationPct: charity,
      allocations: validAllocs.map((a) => ({ ...a, sharePct: equal })),
    };
  }

  return {
    ...will,
    charityDonationPct: charity,
    allocations: validAllocs.map((a) => ({
      ...a,
      sharePct: roundTo((Math.max(0, a.sharePct) / total) * maxDistributable, 2),
    })),
  };
}
