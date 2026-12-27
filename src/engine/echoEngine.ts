import type {
  Character,
  EchoResolution,
  EchoRule,
  LifeLogEntry,
  MemoryCategory,
  MemoryFlag,
  MemoryIntensity,
  MemoryVisibility,
} from '../types/index.ts';
import { clamp, type DeterministicRNG, roundTo } from './rng.ts';
import { applyTraitDrift } from './traits.ts';

export const DEFAULT_ECHO_RULES: readonly EchoRule[] = [
  {
    id: 'echo_secret_underworld_heirs',
    triggerFlagKey: 'underworld_activity',
    requiredVisibility: 'any',
    minIntensity: 2,
    minYearsElapsed: 10,
    maxYearsElapsed: 120,
    minGenerationOffset: 1,
    maxGenerationOffset: 3,
    annualProbability: 0.08,
    repeatable: false,
    targetScope: 'descendant',
    title: 'Bayang-Bayang Masa Lalu Keluarga',
    narrativeTemplate: 'Catatan lama terkait {label} kembali mencuat dan menguji reputasi generasi baru.',
    effect: {
      reputationDelta: -10,
      stigmaDelta: 8,
      happinessDelta: -5,
      traitDrift: { cautious: 4, cynical: 3 },
    },
  },
  {
    id: 'echo_secret_affair_surface',
    triggerFlagKey: 'secret_affair',
    requiredVisibility: 'secret',
    minIntensity: 2,
    minYearsElapsed: 3,
    maxYearsElapsed: 45,
    minGenerationOffset: 0,
    maxGenerationOffset: 2,
    annualProbability: 0.07,
    repeatable: false,
    targetScope: 'family',
    title: 'Surat Lama yang Tersingkap',
    narrativeTemplate: 'Jejak hubungan tersembunyi ({label}) akhirnya terbaca dan mengguncang kepercayaan keluarga.',
    effect: {
      happinessDelta: -12,
      stigmaDelta: 10,
      reputationDelta: -8,
      relationshipDelta: -18,
    },
  },
  {
    id: 'echo_legacy_generosity',
    triggerFlagKey: 'major_charity',
    requiredVisibility: 'public',
    minIntensity: 1,
    minYearsElapsed: 8,
    maxYearsElapsed: 150,
    minGenerationOffset: 1,
    maxGenerationOffset: 3,
    annualProbability: 0.09,
    repeatable: false,
    targetScope: 'descendant',
    title: 'Budi Baik yang Dikenang',
    narrativeTemplate: 'Komunitas masih mengenang jasa leluhur terkait {label} dan membuka pintu kesempatan bagi generasi sekarang.',
    effect: {
      reputationDelta: 12,
      happinessDelta: 6,
      cashDeltaPPU: 18,
      traitDrift: { altruistic: 3, optimistic: 2 },
    },
  },
  {
    id: 'echo_tax_audit_ghost',
    triggerFlagKey: 'money_laundering',
    requiredVisibility: 'any',
    minIntensity: 2,
    minYearsElapsed: 4,
    maxYearsElapsed: 40,
    minGenerationOffset: 0,
    maxGenerationOffset: 1,
    annualProbability: 0.11,
    repeatable: false,
    targetScope: 'self',
    title: 'Audit Keuangan Retrospektif',
    narrativeTemplate: 'Arsip transaksi lama dari {label} memicu pemeriksaan pajak berat beserta denda.',
    effect: {
      cashDeltaPPU: -28,
      reputationDelta: -14,
      stigmaDelta: 12,
      happinessDelta: -10,
    },
  },
  {
    id: 'echo_parenting_trauma',
    triggerFlagKey: 'harsh_upbringing',
    requiredVisibility: 'any',
    minIntensity: 1,
    minYearsElapsed: 12,
    maxYearsElapsed: 60,
    minGenerationOffset: 0,
    maxGenerationOffset: 2,
    annualProbability: 0.06,
    repeatable: false,
    targetScope: 'descendant',
    title: 'Pola Asuh Lintas Generasi',
    narrativeTemplate: 'Gema masa lalu ({label}) memengaruhi cara keluarga mengambil keputusan emosional.',
    effect: {
      happinessDelta: -6,
      traitDrift: { volatile: 3, empathetic: 4 },
    },
  },
];

export interface CreateMemoryFlagInput {
  key: string;
  label: string;
  description: string;
  category: MemoryCategory;
  visibility: MemoryVisibility;
  intensity: MemoryIntensity;
  originCharacter: Character;
  yearCreated: number;
  tags?: string[];
  parentFlagId?: string;
}

export function createMemoryFlag(
  input: CreateMemoryFlagInput,
  rng: DeterministicRNG,
): MemoryFlag {
  const baseRiskByIntensity: Record<MemoryIntensity, number> = {
    1: 0.03,
    2: 0.075,
    3: 0.14,
  };

  return {
    id: rng.id('flag'),
    key: input.key,
    label: input.label,
    description: input.description,
    category: input.category,
    visibility: input.visibility,
    intensity: input.intensity,
    originCharacterId: input.originCharacter.id,
    originGeneration: input.originCharacter.generation,
    yearCreated: input.yearCreated,
    ageCreated: input.originCharacter.age,
    exposed: input.visibility === 'public',
    exposedYear: input.visibility === 'public' ? input.yearCreated : undefined,
    knownByCharacterIds: [input.originCharacter.id],
    exposureRiskModifier: baseRiskByIntensity[input.intensity],
    tags: input.tags ?? [],
    triggeredEchoIds: [],
    parentFlagId: input.parentFlagId,
  };
}

/**
 * Menghitung peluang sebuah rahasia terbongkar tiap tahun berdasarkan
 * intensitas, usia rahasia, serta mode keterbukaan karakter (underworld dsb.).
 */
export function calculateAnnualExposureChance(
  flag: MemoryFlag,
  currentYear: number,
  owner: Character | undefined,
): number {
  if (flag.visibility !== 'secret' || flag.exposed) return 0;

  const yearsElapsed = Math.max(0, currentYear - flag.yearCreated);
  const ageAmplifier = Math.min(0.12, yearsElapsed * 0.004);
  const reputationAmplifier = owner && owner.stats.reputation > 65 ? 0.03 : 0;
  const knownAmplifier = Math.max(0, flag.knownByCharacterIds.length - 1) * 0.025;
  const underworldAmplifier =
    flag.category === 'underworld' && owner?.underworld.isActive
      ? owner.underworld.heatLevel / 500
      : 0;

  return clamp(
    flag.exposureRiskModifier + ageAmplifier + reputationAmplifier + knownAmplifier + underworldAmplifier,
    0.01,
    0.65,
  );
}

/**
 * Memproses eksposur rahasia tahunan dan memicu Echoes from the Past
 * (termasuk lintas generasi hingga anak, cucu, dan cicit).
 */
export function processSecretsAndEchoes(
  characters: Record<string, Character>,
  memoryFlags: Record<string, MemoryFlag>,
  currentYear: number,
  rng: DeterministicRNG,
  rules: readonly EchoRule[] = DEFAULT_ECHO_RULES,
): {
  characters: Record<string, Character>;
  memoryFlags: Record<string, MemoryFlag>;
  resolutions: EchoResolution[];
  logs: LifeLogEntry[];
} {
  const nextChars: Record<string, Character> = { ...characters };
  const nextFlags: Record<string, MemoryFlag> = { ...memoryFlags };
  const resolutions: EchoResolution[] = [];
  const logs: LifeLogEntry[] = [];

  const livingChars = Object.values(nextChars).filter((c) => c.isAlive);

  // 1) Evaluasi peluang rahasia terbongkar tahun ini
  for (const flagId of Object.keys(nextFlags)) {
    const flag = nextFlags[flagId];
    if (flag.visibility !== 'secret' || flag.exposed) continue;

    const owner = nextChars[flag.originCharacterId];
    const chance = calculateAnnualExposureChance(flag, currentYear, owner);
    if (rng.chance(chance)) {
      nextFlags[flagId] = {
        ...flag,
        exposed: true,
        exposedYear: currentYear,
        visibility: 'public',
      };

      if (owner && owner.isAlive) {
        const stigmaHit = flag.intensity * 8;
        const repHit = flag.intensity * 6;
        const happyHit = flag.intensity * 5;
        nextChars[owner.id] = {
          ...owner,
          stats: {
            ...owner.stats,
            stigma: clamp(owner.stats.stigma + stigmaHit, 0, 100),
            reputation: clamp(owner.stats.reputation - repHit, 0, 100),
            happiness: clamp(owner.stats.happiness - happyHit, 0, 100),
          },
        };
      }

      logs.push({
        id: rng.id('log'),
        year: currentYear,
        characterId: owner?.id,
        characterName: owner ? `${owner.firstName} ${owner.lastName}` : undefined,
        category: flag.category,
        severity: 'secret',
        title: `Rahasia Terbongkar: ${flag.label}`,
        detail: `${flag.description} Kini diketahui publik (intensitas ${flag.intensity}/3).`,
      });
    }
  }

  // 2) Evaluasi rantai Echoes from the Past
  for (const flagId of Object.keys(nextFlags)) {
    const flag = nextFlags[flagId];
    const yearsElapsed = currentYear - flag.yearCreated;

    for (const rule of rules) {
      if (rule.triggerFlagKey !== flag.key) continue;
      if (!rule.repeatable && flag.triggeredEchoIds.includes(rule.id)) continue;
      if (flag.intensity < rule.minIntensity) continue;
      if (yearsElapsed < rule.minYearsElapsed || yearsElapsed > rule.maxYearsElapsed) continue;

      if (rule.requiredVisibility && rule.requiredVisibility !== 'any') {
        if (flag.visibility !== rule.requiredVisibility) continue;
      }

      // Cari target yang cocok berdasarkan generation offset & hidup
      const candidates = livingChars.filter((candidate) => {
        const genOffset = candidate.generation - flag.originGeneration;
        if (genOffset < rule.minGenerationOffset || genOffset > rule.maxGenerationOffset) {
          return false;
        }
        if (rule.targetScope === 'self') return candidate.id === flag.originCharacterId;
        if (rule.targetScope === 'descendant') return genOffset >= 1;
        if (rule.targetScope === 'child') return genOffset === 1;
        if (rule.targetScope === 'grandchild') return genOffset === 2;
        return true;
      });

      if (candidates.length === 0) continue;
      if (!rng.chance(rule.annualProbability)) continue;

      const target = rng.pick(candidates);
      const latestTarget = nextChars[target.id];
      const genOffset = latestTarget.generation - flag.originGeneration;
      const narrative = rule.narrativeTemplate.replace('{label}', flag.label);

      const eff = rule.effect;
      const updatedStats = {
        ...latestTarget.stats,
        health: clamp(latestTarget.stats.health + (eff.healthDelta ?? 0), 0, 100),
        happiness: clamp(latestTarget.stats.happiness + (eff.happinessDelta ?? 0), 0, 100),
        smarts: clamp(latestTarget.stats.smarts + (eff.smartsDelta ?? 0), 0, 100),
        looks: clamp(latestTarget.stats.looks + (eff.looksDelta ?? 0), 0, 100),
        reputation: clamp(latestTarget.stats.reputation + (eff.reputationDelta ?? 0), 0, 100),
        stigma: clamp(latestTarget.stats.stigma + (eff.stigmaDelta ?? 0), 0, 100),
      };

      let updatedMemoryIds = latestTarget.memoryFlagIds;
      if (eff.spawnFlag) {
        const childFlag = createMemoryFlag(
          {
            ...eff.spawnFlag,
            originCharacter: latestTarget,
            yearCreated: currentYear,
            parentFlagId: flag.id,
          },
          rng,
        );
        nextFlags[childFlag.id] = childFlag;
        updatedMemoryIds = [...updatedMemoryIds, childFlag.id];
      }

      nextChars[latestTarget.id] = {
        ...latestTarget,
        stats: updatedStats,
        traits: eff.traitDrift ? applyTraitDrift(latestTarget.traits, eff.traitDrift) : latestTarget.traits,
        personalCashPPU: roundTo(Math.max(0, latestTarget.personalCashPPU + (eff.cashDeltaPPU ?? 0)), 3),
        memoryFlagIds: updatedMemoryIds,
      };

      nextFlags[flag.id] = {
        ...nextFlags[flag.id],
        triggeredEchoIds: [...nextFlags[flag.id].triggeredEchoIds, rule.id],
      };

      resolutions.push({
        echoRuleId: rule.id,
        flagId: flag.id,
        year: currentYear,
        targetCharacterId: latestTarget.id,
        originCharacterId: flag.originCharacterId,
        generationOffset: genOffset,
        title: rule.title,
        narrative,
        effect: eff,
      });

      logs.push({
        id: rng.id('log'),
        year: currentYear,
        characterId: latestTarget.id,
        characterName: `${latestTarget.firstName} ${latestTarget.lastName}`,
        category: flag.category,
        severity: 'echo',
        title: `Gema Masa Lalu: ${rule.title}`,
        detail: `${narrative}${genOffset > 0 ? ` (Dampak lintas ${genOffset} generasi)` : ''}`,
      });
    }
  }

  return { characters: nextChars, memoryFlags: nextFlags, resolutions, logs };
}
