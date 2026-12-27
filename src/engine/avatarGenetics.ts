import type {
  AgeStage,
  AvatarDNA,
  BrowShape,
  CountryCode,
  EarShape,
  EyeColor,
  EyeShape,
  FaceShape,
  FacialFeature,
  FacialHairStyle,
  Gender,
  GlassesStyle,
  HairColor,
  HairStyleId,
  HairTexture,
  HijabStyle,
  MouthShape,
  NoseShape,
  ResolvedAvatarAppearance,
  RisographPalette,
  SkinTone,
} from '../types/index.ts';
import { clamp, DeterministicRNG, hashString, mixSeed } from './rng.ts';

const SKIN_TONES_BY_COUNTRY: Record<CountryCode, readonly SkinTone[]> = {
  ID: ['warm_ivory', 'golden_beige', 'olive_tan', 'sawo_matang', 'amber_brown'],
  US: ['porcelain', 'warm_ivory', 'golden_beige', 'olive_tan', 'amber_brown', 'deep_bronze', 'espresso'],
  DE: ['porcelain', 'warm_ivory', 'golden_beige', 'olive_tan'],
  USSR: ['porcelain', 'warm_ivory', 'golden_beige', 'olive_tan'],
  BR: ['warm_ivory', 'golden_beige', 'olive_tan', 'sawo_matang', 'amber_brown', 'deep_bronze'],
};

const FACE_SHAPES: readonly FaceShape[] = ['oval', 'round', 'square', 'heart', 'diamond', 'oblong'];
const EYE_SHAPES: readonly EyeShape[] = ['almond', 'round', 'hooded', 'monolid', 'downturned', 'upturned'];
const EYE_COLORS_COMMON: readonly EyeColor[] = ['dark_brown', 'espresso', 'hazel', 'amber'];
const EYE_COLORS_GLOBAL: readonly EyeColor[] = ['dark_brown', 'espresso', 'hazel', 'amber', 'green', 'blue', 'slate'];
const BROW_SHAPES: readonly BrowShape[] = ['straight', 'arched', 'soft_curved', 'thick_bold', 'angled'];
const NOSE_SHAPES: readonly NoseShape[] = ['button', 'straight', 'aquiline', 'broad', 'snub', 'refined'];
const MOUTH_SHAPES: readonly MouthShape[] = ['thin', 'balanced', 'full', 'cupid', 'wide'];
const EAR_SHAPES: readonly EarShape[] = ['small', 'standard', 'prominent', 'pointed'];
const HAIR_TEXTURES: readonly HairTexture[] = ['straight', 'wavy', 'curly', 'coily'];
const HAIR_COLORS_ID: readonly HairColor[] = ['jet_black', 'dark_brown', 'chestnut'];
const HAIR_COLORS_GLOBAL: readonly HairColor[] = [
  'jet_black', 'dark_brown', 'chestnut', 'auburn', 'golden_blonde', 'ash_blonde',
];
const FACIAL_FEATURES: readonly FacialFeature[] = [
  'mole_cheek', 'mole_lip', 'dimples', 'freckles', 'scar_brow', 'cleft_chin',
];
const GLASSES_OPTIONS: readonly GlassesStyle[] = ['none', 'none', 'round_wire', 'horn_rimmed', 'aviator', 'square_bold'];
const HIJAB_OPTIONS: readonly HijabStyle[] = [
  'segiempat_klasik', 'pashmina_modern', 'bergo_santai', 'kerudung_vintage',
];
const FACIAL_HAIR_OPTIONS: readonly FacialHairStyle[] = ['none', 'stubble', 'mustache', 'goatee', 'full_beard'];

/**
 * Seluruh palet Risograph memastikan kontras inkHex vs paperHex >= 4.5:1 (WCAG AA).
 */
const RISOGRAPH_PALETTES: readonly RisographPalette[] = [
  { inkHex: '#1A1614', primaryHex: '#C83E37', secondaryHex: '#156064', paperHex: '#F6F1E7' },
  { inkHex: '#181A20', primaryHex: '#1F4E79', secondaryHex: '#C45B2C', paperHex: '#F4F1EA' },
  { inkHex: '#1C1513', primaryHex: '#9E2A2B', secondaryHex: '#335C67', paperHex: '#F8F2E4' },
  { inkHex: '#161B19', primaryHex: '#2B6CB0', secondaryHex: '#2F855A', paperHex: '#F5F3EE' },
  { inkHex: '#1F161A', primaryHex: '#A63A50', secondaryHex: '#3E5C76', paperHex: '#F7F0EA' },
  { inkHex: '#191815', primaryHex: '#B5651D', secondaryHex: '#1D4E4F', paperHex: '#F6F2E8' },
];

const HAIR_STYLE_BY_DECADE: Record<number, readonly HairStyleId[]> = {
  1950: ['pompadour_50s', 'classic_part', 'bouffant_60s'],
  1960: ['bouffant_60s', 'classic_part', 'short_natural'],
  1970: ['afro_70s', 'shag_70s', 'long_flowing'],
  1980: ['mullet_80s', 'perm_80s', 'classic_part'],
  1990: ['curtains_90s', 'bob_90s', 'long_flowing'],
  2000: ['spiky_00s', 'layered_00s', 'short_natural'],
  2010: ['undercut_10s', 'balayage_10s', 'bob_90s'],
  2020: ['wolf_cut_20s', 'fade_20s', 'layered_00s'],
};

const FUTURE_HAIR_STYLES: readonly HairStyleId[] = [
  'neo_holo_future',
  'cyber_crop_future',
  'zero_g_braid_future',
  'fade_20s',
  'wolf_cut_20s',
];

export function resolveHairStyleForYear(year: number, rng: DeterministicRNG): HairStyleId {
  if (year >= 2027) {
    return rng.pick(FUTURE_HAIR_STYLES);
  }
  const decade = Math.floor(clamp(year, 1950, 2026) / 10) * 10;
  return rng.pick(HAIR_STYLE_BY_DECADE[decade] ?? HAIR_STYLE_BY_DECADE[2020]);
}

export function getAgeStage(age: number): AgeStage {
  if (age <= 5) return 'toddler';
  if (age <= 12) return 'child';
  if (age <= 17) return 'teen';
  if (age <= 35) return 'young_adult';
  if (age <= 59) return 'middle_adult';
  return 'senior';
}

function buildDnaSignature(dna: Omit<AvatarDNA, 'dnaHash'>): string {
  return [
    dna.seed,
    dna.generation,
    dna.siblingSalt,
    dna.skinTone,
    dna.faceShape,
    dna.eyeShape,
    dna.eyeColor,
    dna.browShape,
    dna.noseShape,
    dna.mouthShape,
    dna.earShape,
    dna.hairTexture,
    dna.baseHairColor,
    dna.hairStyleByDecade,
    dna.facialFeatures.slice().sort().join('+'),
    dna.glasses,
    dna.hijab,
    dna.facialHair,
    dna.geneticAttractiveness,
    dna.geneticVitality,
    dna.grayingStartAge,
  ].join('|');
}

function inheritOrMutate<T>(
  rng: DeterministicRNG,
  parentA: T | undefined,
  parentB: T | undefined,
  pool: readonly T[],
  mutationChance = 0.14,
): T {
  if (parentA === undefined && parentB === undefined) {
    return rng.pick(pool);
  }
  if (rng.chance(mutationChance)) {
    return rng.pick(pool);
  }
  if (parentA !== undefined && parentB !== undefined) {
    return rng.chance(0.5) ? parentA : parentB;
  }
  return parentA ?? (parentB as T);
}

export interface GenerateAvatarOptions {
  baseSeed: number;
  birthYear: number;
  country: CountryCode;
  gender: Gender;
  generation: number;
  usedDnaHashes: Set<string>;
  parentDNAs?: [AvatarDNA?, AvatarDNA?];
  siblingSalt?: number;
}

/**
 * Menghasilkan AvatarDNA unik yang dijamin tidak ada 2 karakter identik
 * (diperiksa terhadap `usedDnaHashes`).
 */
export function generateUniqueAvatarDNA(options: GenerateAvatarOptions): AvatarDNA {
  const {
    baseSeed,
    birthYear,
    country,
    gender,
    generation,
    usedDnaHashes,
    parentDNAs,
    siblingSalt = 0,
  } = options;

  const pA = parentDNAs?.[0];
  const pB = parentDNAs?.[1];
  const skinPool = SKIN_TONES_BY_COUNTRY[country];
  const eyeColorPool = country === 'ID' ? EYE_COLORS_COMMON : EYE_COLORS_GLOBAL;
  const hairColorPool = country === 'ID' ? HAIR_COLORS_ID : HAIR_COLORS_GLOBAL;

  let attempt = 0;
  while (attempt < 50) {
    const derivedSeed = mixSeed(baseSeed, siblingSalt * 97 + attempt * 131 + generation * 17);
    const rng = new DeterministicRNG(derivedSeed);

    const adultStyleYear = birthYear + 20;
    const features: FacialFeature[] = [];
    for (const candidate of FACIAL_FEATURES) {
      const inherited =
        (pA?.facialFeatures.includes(candidate) ?? false) ||
        (pB?.facialFeatures.includes(candidate) ?? false);
      if (inherited ? rng.chance(0.45) : rng.chance(0.11)) {
        features.push(candidate);
      }
      if (features.length >= 2) break;
    }

    const useHijab =
      gender === 'female' &&
      country === 'ID' &&
      (pA?.hijab !== 'none' && pA?.hijab !== undefined
        ? rng.chance(0.6)
        : rng.chance(0.32));

    const glasses: GlassesStyle =
      birthYear >= 2035 && rng.chance(0.28)
        ? 'holo_lens'
        : inheritOrMutate(rng, pA?.glasses, pB?.glasses, GLASSES_OPTIONS, 0.35);

    const facialHair: FacialHairStyle =
      gender === 'male' ? rng.pick(FACIAL_HAIR_OPTIONS) : 'none';

    const geneticAttractiveness = Math.round(
      clamp(
        pA && pB
          ? (pA.geneticAttractiveness + pB.geneticAttractiveness) / 2 + rng.normal(0, 11)
          : rng.normal(54, 18),
        15,
        98,
      ),
    );

    const geneticVitality = Math.round(
      clamp(
        pA && pB
          ? (pA.geneticVitality + pB.geneticVitality) / 2 + rng.normal(0, 10)
          : rng.normal(60, 15),
        20,
        98,
      ),
    );

    const partial: Omit<AvatarDNA, 'dnaHash'> = {
      seed: derivedSeed,
      generation,
      parentDnaHashes: pA || pB ? [pA?.dnaHash, pB?.dnaHash] : undefined,
      siblingSalt,
      skinTone: inheritOrMutate(rng, pA?.skinTone, pB?.skinTone, skinPool, 0.16),
      faceShape: inheritOrMutate(rng, pA?.faceShape, pB?.faceShape, FACE_SHAPES, 0.22),
      eyeShape: inheritOrMutate(rng, pA?.eyeShape, pB?.eyeShape, EYE_SHAPES, 0.2),
      eyeColor: inheritOrMutate(rng, pA?.eyeColor, pB?.eyeColor, eyeColorPool, 0.12),
      browShape: inheritOrMutate(rng, pA?.browShape, pB?.browShape, BROW_SHAPES, 0.25),
      noseShape: inheritOrMutate(rng, pA?.noseShape, pB?.noseShape, NOSE_SHAPES, 0.22),
      mouthShape: inheritOrMutate(rng, pA?.mouthShape, pB?.mouthShape, MOUTH_SHAPES, 0.22),
      earShape: inheritOrMutate(rng, pA?.earShape, pB?.earShape, EAR_SHAPES, 0.25),
      hairTexture: inheritOrMutate(rng, pA?.hairTexture, pB?.hairTexture, HAIR_TEXTURES, 0.18),
      baseHairColor: inheritOrMutate(rng, pA?.baseHairColor, pB?.baseHairColor, hairColorPool, 0.14),
      hairStyleByDecade: resolveHairStyleForYear(adultStyleYear, rng),
      facialFeatures: features,
      glasses,
      hijab: useHijab ? rng.pick(HIJAB_OPTIONS) : 'none',
      facialHair,
      palette: rng.pick(RISOGRAPH_PALETTES),
      geneticAttractiveness,
      geneticVitality,
      grayingStartAge: rng.int(45, 52),
      agingVariance: Number(rng.float(0.65, 1.0).toFixed(2)),
    };

    const rawSig = buildDnaSignature(partial);
    const dnaHash = `dna_${hashString(rawSig)}_${attempt.toString(16)}`;
    if (!usedDnaHashes.has(dnaHash)) {
      usedDnaHashes.add(dnaHash);
      return { ...partial, dnaHash };
    }
    attempt += 1;
  }

  // Fallback ekstrem jika tabrakan terjadi 50 kali berturut-turut
  const emergencySeed = mixSeed(baseSeed, Date.now() ^ usedDnaHashes.size);
  const emergencyRng = new DeterministicRNG(emergencySeed);
  const fallbackHash = `dna_${hashString(`${emergencySeed}|${usedDnaHashes.size}`)}_u`;
  usedDnaHashes.add(fallbackHash);
  return {
    dnaHash: fallbackHash,
    seed: emergencySeed,
    generation,
    parentDnaHashes: pA || pB ? [pA?.dnaHash, pB?.dnaHash] : undefined,
    siblingSalt,
    skinTone: emergencyRng.pick(skinPool),
    faceShape: emergencyRng.pick(FACE_SHAPES),
    eyeShape: emergencyRng.pick(EYE_SHAPES),
    eyeColor: emergencyRng.pick(eyeColorPool),
    browShape: emergencyRng.pick(BROW_SHAPES),
    noseShape: emergencyRng.pick(NOSE_SHAPES),
    mouthShape: emergencyRng.pick(MOUTH_SHAPES),
    earShape: emergencyRng.pick(EAR_SHAPES),
    hairTexture: emergencyRng.pick(HAIR_TEXTURES),
    baseHairColor: emergencyRng.pick(hairColorPool),
    hairStyleByDecade: resolveHairStyleForYear(birthYear + 20, emergencyRng),
    facialFeatures: [emergencyRng.pick(FACIAL_FEATURES)],
    glasses: emergencyRng.pick(GLASSES_OPTIONS),
    hijab: 'none',
    facialHair: gender === 'male' ? emergencyRng.pick(FACIAL_HAIR_OPTIONS) : 'none',
    palette: emergencyRng.pick(RISOGRAPH_PALETTES),
    geneticAttractiveness: emergencyRng.int(30, 90),
    geneticVitality: emergencyRng.int(35, 92),
    grayingStartAge: emergencyRng.int(45, 52),
    agingVariance: 0.85,
  };
}

/**
 * Resolusi visual 6 tahap usia untuk renderer Risograph SVG di sesi UI nanti.
 * Uban & garis halus aktif mulai usia 45+ (di tahap middle_adult & senior).
 */
export function resolveAvatarAppearance(
  dna: AvatarDNA,
  age: number,
  currentYear: number,
): ResolvedAvatarAppearance {
  const safeAge = Math.max(0, Math.floor(age));
  const stage = getAgeStage(safeAge);

  const grayCoverage =
    safeAge < 45
      ? 0
      : Number(clamp(((safeAge - 44) / 28) * dna.agingVariance, 0.08, 1).toFixed(2));

  const wrinkleLevel =
    safeAge < 45
      ? 0
      : Number(clamp(((safeAge - 44) / 34) * dna.agingVariance, 0.1, 1).toFixed(2));

  let displayHairColor: HairColor = dna.baseHairColor;
  if (grayCoverage >= 0.72) {
    displayHairColor = 'silver_white';
  } else if (grayCoverage >= 0.25) {
    displayHairColor = 'salt_pepper';
  }

  let displayHairStyle: HairStyleId = dna.hairStyleByDecade;
  if (stage === 'toddler') {
    displayHairStyle = 'short_natural';
  } else if (stage === 'senior' && dna.facialHair === 'none' && dna.seed % 4 === 0) {
    displayHairStyle = 'balding_classic';
  }

  const scaleHeadRatioMap: Record<AgeStage, number> = {
    toddler: 0.42,
    child: 0.34,
    teen: 0.28,
    young_adult: 0.24,
    middle_adult: 0.25,
    senior: 0.26,
  };

  const decadeStart = Math.floor(currentYear / 10) * 10;

  return {
    dnaHash: dna.dnaHash,
    age: safeAge,
    stage,
    displayHairColor,
    displayHairStyle,
    grayCoverage,
    wrinkleLevel,
    showGlasses: dna.glasses !== 'none' && safeAge >= 6,
    showHijab: dna.hijab !== 'none' && safeAge >= 12,
    showFacialHair: dna.facialHair !== 'none' && safeAge >= 18,
    scaleHeadRatio: scaleHeadRatioMap[stage],
    decadeTag: `${decadeStart}s`,
  };
}
