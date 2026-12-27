export type Gender = 'male' | 'female' | 'nonbinary';

export type SexualOrientation = 'heterosexual' | 'homosexual' | 'bisexual' | 'asexual';

export type AgeStage =
  | 'toddler'       // 0–5
  | 'child'         // 6–12
  | 'teen'          // 13–17
  | 'young_adult'   // 18–35
  | 'middle_adult'  // 36–59 (uban & garis halus aktif 45+)
  | 'senior';       // 60+

export type SkinTone =
  | 'porcelain'
  | 'warm_ivory'
  | 'golden_beige'
  | 'olive_tan'
  | 'sawo_matang'
  | 'amber_brown'
  | 'deep_bronze'
  | 'espresso';

export type FaceShape = 'oval' | 'round' | 'square' | 'heart' | 'diamond' | 'oblong';

export type EyeShape = 'almond' | 'round' | 'hooded' | 'monolid' | 'downturned' | 'upturned';

export type EyeColor = 'dark_brown' | 'espresso' | 'hazel' | 'amber' | 'green' | 'blue' | 'slate';

export type BrowShape = 'straight' | 'arched' | 'soft_curved' | 'thick_bold' | 'angled';

export type NoseShape = 'button' | 'straight' | 'aquiline' | 'broad' | 'snub' | 'refined';

export type MouthShape = 'thin' | 'balanced' | 'full' | 'cupid' | 'wide';

export type EarShape = 'small' | 'standard' | 'prominent' | 'pointed';

export type HairTexture = 'straight' | 'wavy' | 'curly' | 'coily';

export type HairColor =
  | 'jet_black'
  | 'dark_brown'
  | 'chestnut'
  | 'auburn'
  | 'golden_blonde'
  | 'ash_blonde'
  | 'salt_pepper'
  | 'silver_white';

export type HairStyleId =
  | 'classic_part'
  | 'pompadour_50s'
  | 'bouffant_60s'
  | 'afro_70s'
  | 'shag_70s'
  | 'mullet_80s'
  | 'perm_80s'
  | 'curtains_90s'
  | 'bob_90s'
  | 'spiky_00s'
  | 'layered_00s'
  | 'undercut_10s'
  | 'balayage_10s'
  | 'wolf_cut_20s'
  | 'fade_20s'
  | 'neo_holo_future'
  | 'cyber_crop_future'
  | 'zero_g_braid_future'
  | 'balding_classic'
  | 'short_natural'
  | 'long_flowing';

export type FacialFeature = 'mole_cheek' | 'mole_lip' | 'dimples' | 'freckles' | 'scar_brow' | 'cleft_chin';

export type GlassesStyle = 'none' | 'round_wire' | 'horn_rimmed' | 'aviator' | 'square_bold' | 'holo_lens';

export type HijabStyle = 'none' | 'segiempat_klasik' | 'pashmina_modern' | 'bergo_santai' | 'kerudung_vintage';

export type FacialHairStyle = 'none' | 'stubble' | 'mustache' | 'goatee' | 'full_beard';

export interface RisographPalette {
  inkHex: string;        // Kontur tinta tegas (#1A1614 atau sangat gelap)
  primaryHex: string;    // Warna spot risograph 1
  secondaryHex: string;  // Warna spot risograph 2 (bayangan duotone)
  paperHex: string;      // Latar kertas hangat (WCAG >= 4.5:1 dgn inkHex)
}

export interface AvatarDNA {
  /** Hash deterministik unik yang menjamin tidak ada 2 karakter identik. */
  dnaHash: string;
  /** Seed angka yang membentuk genetika karakter ini. */
  seed: number;
  /** Nomor generasi dalam dinasti (1 = pendiri). */
  generation: number;
  /** ID ayah/ibu kandung jika hasil pewarisan. */
  parentDnaHashes?: [string?, string?];
  /** Indeks urutan saudara untuk variasi terkendali antar-saudara. */
  siblingSalt: number;

  skinTone: SkinTone;
  faceShape: FaceShape;
  eyeShape: EyeShape;
  eyeColor: EyeColor;
  browShape: BrowShape;
  noseShape: NoseShape;
  mouthShape: MouthShape;
  earShape: EarShape;
  hairTexture: HairTexture;
  baseHairColor: HairColor;
  hairStyleByDecade: HairStyleId;
  facialFeatures: FacialFeature[];
  glasses: GlassesStyle;
  hijab: HijabStyle;
  facialHair: FacialHairStyle;
  palette: RisographPalette;

  /** Nilai biologis 0..100 yang tetap stabil & diturunkan sebagian ke anak. */
  geneticAttractiveness: number;
  geneticVitality: number;
  /** Usia munculnya uban & garis halus (umumnya 45–52). */
  grayingStartAge: number;
  /** Intensitas fitur penuaan visual (0..1) untuk garis halus/uban. */
  agingVariance: number;
}

export interface ResolvedAvatarAppearance {
  dnaHash: string;
  age: number;
  stage: AgeStage;
  displayHairColor: HairColor;
  displayHairStyle: HairStyleId;
  grayCoverage: number;      // 0..1 (mulai naik di 45+, penuh di 72+)
  wrinkleLevel: number;      // 0..1 (mulai muncul 45+ untuk middle_adult & senior)
  showGlasses: boolean;
  showHijab: boolean;
  showFacialHair: boolean;
  scaleHeadRatio: number;    // Rasio kepala-ke-badan sesuai tahap usia
  decadeTag: string;
}
