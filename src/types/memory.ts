export type MemoryVisibility = 'public' | 'secret';

export type MemoryIntensity = 1 | 2 | 3;

export type MemoryCategory =
  | 'childhood'
  | 'education'
  | 'career'
  | 'romance'
  | 'family'
  | 'finance'
  | 'underworld'
  | 'health'
  | 'crisis'
  | 'legacy';

export interface MemoryFlag {
  id: string;
  /** Kunci semantik flag untuk dicocokkan oleh event & echoEngine (mis. "secret_affair", "tax_evasion"). */
  key: string;
  label: string;
  description: string;
  category: MemoryCategory;
  visibility: MemoryVisibility;
  intensity: MemoryIntensity;
  /** ID karakter pemilik asal memori. */
  originCharacterId: string;
  /** Nomor generasi saat memori terjadi. */
  originGeneration: number;
  /** Tahun dunia saat memori terjadi. */
  yearCreated: number;
  /** Usia karakter asal saat memori terjadi. */
  ageCreated: number;
  /** Apakah rahasia sudah terbongkar ke publik. */
  exposed: boolean;
  exposedYear?: number;
  /** ID orang-orang yang mengetahui rahasia ini (meski belum publik). */
  knownByCharacterIds: string[];
  /** Pengali risiko terbongkar per tahun (default diturunkan dari intensity). */
  exposureRiskModifier: number;
  /** Tag tambahan untuk pencocokan template echo / event. */
  tags: string[];
  /** Daftar ID echo rule yang sudah pernah terpicu dari flag ini. */
  triggeredEchoIds: string[];
  /** Opsional: menautkan flag hasil echo ke flag induknya. */
  parentFlagId?: string;
}

export interface EchoEffect {
  healthDelta?: number;
  happinessDelta?: number;
  smartsDelta?: number;
  looksDelta?: number;
  reputationDelta?: number;
  stigmaDelta?: number;
  cashDeltaPPU?: number;
  familyTreasuryDeltaPPU?: number;
  relationshipDelta?: number;
  traitDrift?: Partial<Record<string, number>>;
  spawnFlag?: {
    key: string;
    label: string;
    description: string;
    category: MemoryCategory;
    visibility: MemoryVisibility;
    intensity: MemoryIntensity;
    tags?: string[];
  };
}

export type EchoTargetScope = 'self' | 'spouse' | 'child' | 'grandchild' | 'descendant' | 'family';

export interface EchoRule {
  id: string;
  /** Kunci MemoryFlag yang memicu aturan ini. */
  triggerFlagKey: string;
  /** Apakah hanya berlaku saat flag masih rahasia, sudah publik, atau keduanya. */
  requiredVisibility?: MemoryVisibility | 'any';
  /** Minimal intensitas flag. */
  minIntensity: MemoryIntensity;
  /** Rentang jeda tahun sejak flag dibuat. */
  minYearsElapsed: number;
  maxYearsElapsed: number;
  /** Rentang generasi target relatif terhadap karakter asal (0 = diri sendiri, 1 = anak, 2 = cucu, 3 = cicit). */
  minGenerationOffset: number;
  maxGenerationOffset: number;
  /** Peluang dasar pemicuan per tahun saat syarat terpenuhi (0..1). */
  annualProbability: number;
  /** Apakah rule ini boleh terpicu lebih dari sekali per flag. */
  repeatable: boolean;
  targetScope: EchoTargetScope;
  title: string;
  narrativeTemplate: string;
  /** ID rule sebelumnya jika bagian dari rantai Echo beruntun. */
  parentEchoId?: string;
  effect: EchoEffect;
}

export interface EchoResolution {
  echoRuleId: string;
  flagId: string;
  year: number;
  targetCharacterId: string;
  originCharacterId: string;
  generationOffset: number;
  title: string;
  narrative: string;
  effect: EchoEffect;
}

export type LogSeverity = 'info' | 'good' | 'warn' | 'crisis' | 'echo' | 'secret' | 'milestone';

export interface LifeLogEntry {
  id: string;
  year: number;
  characterId?: string;
  characterName?: string;
  category: MemoryCategory | 'world' | 'market' | 'dynasty' | 'future';
  severity: LogSeverity;
  title: string;
  detail: string;
}
