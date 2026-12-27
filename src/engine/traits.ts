import type {
  ParentingStyle,
  TraitCategory,
  TraitId,
  TraitScoreMap,
  TraitSummaryAt18,
} from '../types/index.ts';
import { clamp, type DeterministicRNG } from './rng.ts';

export interface TraitDefinition {
  id: TraitId;
  labelId: string;
  category: TraitCategory;
  oppositeId: TraitId;
  isPositiveAtHigh?: boolean;
}

export interface TraitPair {
  category: TraitCategory;
  a: TraitId;
  b: TraitId;
}

export const TRAIT_PAIRS: readonly TraitPair[] = [
  // Kategori 1: Temperament (6 traits)
  { category: 'temperament', a: 'calm', b: 'volatile' },
  { category: 'temperament', a: 'optimistic', b: 'cynical' },
  { category: 'temperament', a: 'brave', b: 'cautious' },
  // Kategori 2: Mindset (6 traits)
  { category: 'mindset', a: 'analytical', b: 'intuitive' },
  { category: 'mindset', a: 'disciplined', b: 'impulsive' },
  { category: 'mindset', a: 'ambitious', b: 'content' },
  // Kategori 3: Social (6 traits)
  { category: 'social', a: 'extrovert', b: 'introvert' },
  { category: 'social', a: 'empathetic', b: 'detached' },
  { category: 'social', a: 'loyal', b: 'opportunistic' },
  // Kategori 4: Values (6 traits)
  { category: 'values', a: 'traditional', b: 'progressive' },
  { category: 'values', a: 'frugal', b: 'extravagant' },
  { category: 'values', a: 'altruistic', b: 'pragmatic' },
] as const;

export const TRAIT_DEFINITIONS: Record<TraitId, TraitDefinition> = {
  calm: { id: 'calm', labelId: 'Tenang', category: 'temperament', oppositeId: 'volatile', isPositiveAtHigh: true },
  volatile: { id: 'volatile', labelId: 'Temperamental', category: 'temperament', oppositeId: 'calm' },
  optimistic: { id: 'optimistic', labelId: 'Optimis', category: 'temperament', oppositeId: 'cynical', isPositiveAtHigh: true },
  cynical: { id: 'cynical', labelId: 'Sinis', category: 'temperament', oppositeId: 'optimistic' },
  brave: { id: 'brave', labelId: 'Berani', category: 'temperament', oppositeId: 'cautious', isPositiveAtHigh: true },
  cautious: { id: 'cautious', labelId: 'Waspada', category: 'temperament', oppositeId: 'brave' },

  analytical: { id: 'analytical', labelId: 'Analitis', category: 'mindset', oppositeId: 'intuitive', isPositiveAtHigh: true },
  intuitive: { id: 'intuitive', labelId: 'Intuitif', category: 'mindset', oppositeId: 'analytical' },
  disciplined: { id: 'disciplined', labelId: 'Disiplin', category: 'mindset', oppositeId: 'impulsive', isPositiveAtHigh: true },
  impulsive: { id: 'impulsive', labelId: 'Impulsif', category: 'mindset', oppositeId: 'disciplined' },
  ambitious: { id: 'ambitious', labelId: 'Ambisius', category: 'mindset', oppositeId: 'content', isPositiveAtHigh: true },
  content: { id: 'content', labelId: 'Qanaah / Cukup', category: 'mindset', oppositeId: 'ambitious' },

  extrovert: { id: 'extrovert', labelId: 'Ekstrovert', category: 'social', oppositeId: 'introvert' },
  introvert: { id: 'introvert', labelId: 'Introvert', category: 'social', oppositeId: 'extrovert' },
  empathetic: { id: 'empathetic', labelId: 'Empatis', category: 'social', oppositeId: 'detached', isPositiveAtHigh: true },
  detached: { id: 'detached', labelId: 'Dingin / Berjarak', category: 'social', oppositeId: 'empathetic' },
  loyal: { id: 'loyal', labelId: 'Setia', category: 'social', oppositeId: 'opportunistic', isPositiveAtHigh: true },
  opportunistic: { id: 'opportunistic', labelId: 'Oportunis', category: 'social', oppositeId: 'loyal' },

  traditional: { id: 'traditional', labelId: 'Tradisional', category: 'values', oppositeId: 'progressive' },
  progressive: { id: 'progressive', labelId: 'Progresif', category: 'values', oppositeId: 'traditional' },
  frugal: { id: 'frugal', labelId: 'Hemat', category: 'values', oppositeId: 'extravagant', isPositiveAtHigh: true },
  extravagant: { id: 'extravagant', labelId: 'Boros', category: 'values', oppositeId: 'frugal' },
  altruistic: { id: 'altruistic', labelId: 'Altruis', category: 'values', oppositeId: 'pragmatic', isPositiveAtHigh: true },
  pragmatic: { id: 'pragmatic', labelId: 'Pragmatis', category: 'values', oppositeId: 'altruistic' },
};

const HARD_GOING_TRAITS: ReadonlySet<TraitId> = new Set([
  'volatile',
  'cynical',
  'impulsive',
  'detached',
  'opportunistic',
  'extravagant',
]);

export const PARENTING_DRIFT: Record<ParentingStyle, Partial<Record<TraitId, number>>> = {
  warm: { calm: 1.4, optimistic: 1.5, empathetic: 1.6, loyal: 1.2 },
  authoritative: { disciplined: 1.8, analytical: 1.2, brave: 1.0, frugal: 0.8 },
  permissive: { impulsive: 1.3, extravagant: 1.2, progressive: 1.0, content: 0.9 },
  strict: { disciplined: 1.4, cautious: 1.3, volatile: 1.0, traditional: 1.4 },
  neglectful: { detached: 1.5, cynical: 1.6, opportunistic: 1.2, brave: 0.6 },
};

export function generateInitialTraits(
  rng: DeterministicRNG,
  parentTraits?: [TraitScoreMap?, TraitScoreMap?],
): TraitScoreMap {
  const result = {} as TraitScoreMap;
  const p1 = parentTraits?.[0];
  const p2 = parentTraits?.[1];

  for (const pair of TRAIT_PAIRS) {
    let baseScore = rng.int(25, 75);
    if (p1 && p2) {
      baseScore = (p1[pair.a] + p2[pair.a]) / 2 + rng.normal(0, 14);
    } else if (p1) {
      baseScore = p1[pair.a] * 0.6 + 50 * 0.4 + rng.normal(0, 16);
    } else if (p2) {
      baseScore = p2[pair.a] * 0.6 + 50 * 0.4 + rng.normal(0, 16);
    }
    const aScore = Math.round(clamp(baseScore, 10, 90));
    result[pair.a] = aScore;
    result[pair.b] = 100 - aScore;
  }

  return result;
}

/**
 * Menggeser pasangan trait secara seimbang agar total setiap pasangan selalu tepat 100.
 */
export function applyTraitDrift(
  traits: TraitScoreMap,
  deltas: Partial<Record<string, number>>,
): TraitScoreMap {
  const next: TraitScoreMap = { ...traits };

  for (const [key, rawDelta] of Object.entries(deltas)) {
    if (typeof rawDelta !== 'number' || !Number.isFinite(rawDelta)) continue;
    const def = TRAIT_DEFINITIONS[key as TraitId];
    if (!def) continue;

    const updated = Math.round(clamp(next[def.id] + rawDelta, 0, 100));
    next[def.id] = updated;
    next[def.oppositeId] = 100 - updated;
  }

  return normalizeTraitPairs(next);
}

export function normalizeTraitPairs(traits: TraitScoreMap): TraitScoreMap {
  const next = { ...traits };
  for (const pair of TRAIT_PAIRS) {
    const rawA = Number.isFinite(next[pair.a]) ? next[pair.a] : 50;
    const clampedA = Math.round(clamp(rawA, 0, 100));
    next[pair.a] = clampedA;
    next[pair.b] = 100 - clampedA;
  }
  return next;
}

/**
 * Menghasilkan ringkasan usia 18 ("Your thing" & "Hard going").
 */
export function summarizeTraitsAt18(
  traits: TraitScoreMap,
  year: number,
): TraitSummaryAt18 {
  const ranked = (Object.keys(traits) as TraitId[])
    .map((id) => ({ id, score: traits[id], def: TRAIT_DEFINITIONS[id] }))
    .sort((a, b) => b.score - a.score);

  const yourThing = ranked
    .filter((entry) => !HARD_GOING_TRAITS.has(entry.id) && entry.score >= 58)
    .slice(0, 3)
    .map((e) => e.id);

  if (yourThing.length === 0 && ranked.length > 0) {
    yourThing.push(ranked[0].id);
  }

  const hardGoing = ranked
    .filter((entry) => HARD_GOING_TRAITS.has(entry.id) && entry.score >= 56)
    .slice(0, 3)
    .map((e) => e.id);

  if (hardGoing.length === 0) {
    const lowest = ranked[ranked.length - 1];
    if (lowest) hardGoing.push(lowest.id);
  }

  const strengthLabels = yourThing.map((t) => TRAIT_DEFINITIONS[t].labelId).join(', ');
  const challengeLabels = hardGoing.map((t) => TRAIT_DEFINITIONS[t].labelId).join(', ');

  return {
    yearSummarized: year,
    yourThing,
    hardGoing,
    summaryNote: `Di usia 18: Keunggulanmu ("Your thing") adalah ${strengthLabels}. Tantanganmu ("Hard going") adalah ${challengeLabels}.`,
  };
}
