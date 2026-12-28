import type {
  AssetClass,
  CareerClusterId,
  EchoRule,
  EducationLevel,
  FutureEra,
  LegacyProjectType,
  MemoryCategory,
  MemoryIntensity,
  MemoryVisibility,
  ParentingStyle,
  TraitCategory,
  TraitId,
  UnderworldProfession,
} from '../types/index.ts';

import traitsRaw from './traits.json';
import educationRaw from './education.json';
import careersRaw from './careers.json';
import marketsRaw from './markets.json';
import assetsRaw from './assets.json';
import inflationRaw from './inflation.json';
import newsRaw from './news.json';

import childhoodTeenRaw from './events/childhood_teen.json';
import careerCrisisRaw from './events/career_crisis.json';
import romanceFamilyRaw from './events/romance_family.json';
import underworldRaw from './events/underworld_18plus.json';
import echoesRaw from './events/echoes.json';
import futureTemplatesRaw from './events/future_templates.json';

// ── Tipe Data Sesi 2A ────────────────────────────────────────────────────────

export interface TraitCatalogEntry {
  id: TraitId;
  category: TraitCategory;
  oppositeId: TraitId;
  label: string;
  shortTag: string;
  polarity: 'strength' | 'challenge' | 'balanced';
  yourThingText: string;
  hardGoingText: string;
  careerEffects: {
    stressGainMultiplier: number;
    promotionBonus: number;
    bestClusters: CareerClusterId[];
  };
  investmentEffects: {
    panicSellChanceDelta: number;
    volatilityTolerance: number;
    preferredClasses: AssetClass[];
  };
  relationshipEffects: {
    conflictEscalationMultiplier: number;
    trustGainBonus: number;
    polyHarmonyBonus: number;
  };
}

export interface CareerLevelDef {
  level: 1 | 2 | 3 | 4 | 5;
  title: string;
  salaryPPU: number;
  stress: number;
}

export interface CareerCatalogEntry {
  id: string;
  clusterId: CareerClusterId;
  title: string;
  minAge: number;
  minEducation: EducationLevel;
  preferredMajors?: string[];
  minSmarts: number;
  minStartYear?: number;
  keyTraits: TraitId[];
  pensionRate: number;
  benefitNote: string;
  healthRiskAnnual: number;
  legalRiskAnnual: number;
  stigmaDelta: number;
  isUnderworld?: boolean;
  underworldProfession?: UnderworldProfession;
  supportsSecretMode?: boolean;
  launderingEfficiency?: number;
  exitStrategy?: {
    targetCareerId: string;
    requiredSavedPPU: number;
    minExitProgress: number;
    summary: string;
  };
  levels: CareerLevelDef[];
}

export interface InflationYearEntry {
  year: number;
  inflationRate: number;
  cpiIndex: number;
  redenominationEvent?: string;
  note: string;
}

export interface MarketInstrumentEntry {
  id: string;
  symbol: string;
  name: string;
  assetClass: AssetClass;
  launchYear: number;
  basePricePPU: number;
  expectedAnnualReturn: number;
  volatility: number;
  annualYieldRate: number;
  riskLevel: string;
  description: string;
}

export interface LegacyProjectTemplate {
  id: string;
  type: LegacyProjectType;
  name: string;
  targetCostPPU: number;
  prestigeBonus: number;
  lifeExpectancyBonus: number;
  educationBonus: number;
  description: string;
}

// ── Tipe Data Sesi 2B ────────────────────────────────────────────────────────

export type NewsEconomyTag =
  | 'boom'
  | 'stable'
  | 'inflation_high'
  | 'recession'
  | 'crisis'
  | 'recovery'
  | 'tech_shift'
  | 'policy_shock';

export type NewsIllustrationCategory =
  | 'politics'
  | 'economy'
  | 'crisis'
  | 'tech'
  | 'culture'
  | 'tradition_jawa'
  | 'tradition_bali'
  | 'world'
  | 'health'
  | 'environment';

export interface HistoricalNewsEntry {
  year: number;
  indonesiaHeadline: string;
  regionalNote: string;
  worldHeadline: string;
  economyTag: NewsEconomyTag;
  illustrationCategory: NewsIllustrationCategory;
  culturalEvent: string;
}

export interface EventFlagSpawn {
  key: string;
  label: string;
  description: string;
  category: MemoryCategory;
  visibility: MemoryVisibility;
  intensity: MemoryIntensity;
  tags?: string[];
}

export interface BranchedEventEffects {
  grantKtp?: boolean;
  cashDeltaPPU?: number;
  dirtyCashDeltaPPU?: number;
  familyTreasuryDeltaPPU?: number;
  salaryMultiplier?: number;
  heatDelta?: number;
  prisonYearsDelta?: number;
  exitProgressDelta?: number;
  personalLifeExpectancyBonus?: number;
  relationshipDelta?: number;
  parentingHint?: ParentingStyle;
  stats?: Partial<{
    health: number;
    happiness: number;
    smarts: number;
    looks: number;
    reputation: number;
    stigma: number;
    stress: number;
  }>;
  traitDrift?: Partial<Record<TraitId, number>>;
  spawnFlag?: EventFlagSpawn;
}

export interface BranchedEventOption {
  id: string;
  label: string;
  outcomeText: string;
  effects: BranchedEventEffects;
}

export interface BranchedEventDef {
  id: string;
  title: string;
  stage?: string;
  minAge?: number;
  maxAge?: number;
  weight?: number;
  oneTime?: boolean;
  clusterIds?: number[];
  yearRange?: [number, number];
  crisisOnly?: boolean;
  underworldProfession?: UnderworldProfession;
  historyModeNotes?: {
    historical_realistic: string;
    free: string;
  };
  theme?: FutureEra['theme'] | 'any';
  prompt: string;
  options: BranchedEventOption[];
}

export type EventModuleKey =
  | 'childhood_teen'
  | 'career_crisis'
  | 'romance_family'
  | 'underworld_18plus';

export interface FutureNewsTemplate {
  id: string;
  theme: FutureEra['theme'];
  headline: string;
  economyTag: NewsEconomyTag;
  illustrationCategory: NewsIllustrationCategory;
}

export interface FutureCrisisTemplate {
  id: string;
  name: string;
  marketShock: number;
  inflationShock: number;
  layoffRiskDelta: number;
  happinessDelta: number;
}

export interface FutureProfessionTemplate {
  id: string;
  title: string;
  clusterId: CareerClusterId;
  baseIncomePPU: number;
  automationRisk: number;
}

// ── Export Dataset Bertipe Ketat ─────────────────────────────────────────────

export const TRAITS_DATA = traitsRaw;
export const TRAIT_CATALOG: readonly TraitCatalogEntry[] = traitsRaw.traits as TraitCatalogEntry[];

export const EDUCATION_DATA = educationRaw;

export const CAREERS_DATA = careersRaw;
export const CAREER_CATALOG: readonly CareerCatalogEntry[] = careersRaw.careers as CareerCatalogEntry[];

export const MARKETS_DATA = marketsRaw;
export const MARKET_INSTRUMENTS: readonly MarketInstrumentEntry[] =
  marketsRaw.instruments as MarketInstrumentEntry[];

export const ASSETS_DATA = assetsRaw;
export const LEGACY_PROJECT_TEMPLATES: readonly LegacyProjectTemplate[] =
  assetsRaw.legacyProjects as LegacyProjectTemplate[];

export const INFLATION_DATA = inflationRaw;
export const INFLATION_YEARS: readonly InflationYearEntry[] =
  inflationRaw.years as InflationYearEntry[];

export const NEWS_DATA = newsRaw;
export const HISTORICAL_NEWS: readonly HistoricalNewsEntry[] =
  newsRaw.years as HistoricalNewsEntry[];

export const EVENT_MODULES: Record<EventModuleKey, readonly BranchedEventDef[]> = {
  childhood_teen: childhoodTeenRaw.events as BranchedEventDef[],
  career_crisis: careerCrisisRaw.events as BranchedEventDef[],
  romance_family: romanceFamilyRaw.events as BranchedEventDef[],
  underworld_18plus: underworldRaw.events as BranchedEventDef[],
};

export const ALL_BRANCHED_EVENTS: readonly BranchedEventDef[] = [
  ...EVENT_MODULES.childhood_teen,
  ...EVENT_MODULES.career_crisis,
  ...EVENT_MODULES.romance_family,
  ...EVENT_MODULES.underworld_18plus,
];

export const ECHO_RULES_CATALOG: readonly EchoRule[] = echoesRaw.rules as EchoRule[];

export const FUTURE_TEMPLATES = {
  startYear: futureTemplatesRaw.startYear,
  newsTemplates: futureTemplatesRaw.newsTemplates as FutureNewsTemplate[],
  eventTemplates: futureTemplatesRaw.eventTemplates as BranchedEventDef[],
  crisisTemplates: futureTemplatesRaw.crisisTemplates as FutureCrisisTemplate[],
  professionTemplates: futureTemplatesRaw.professionTemplates as FutureProfessionTemplate[],
} as const;

// ── Helper Lookup Cepat untuk Engine ─────────────────────────────────────────

const NEWS_BY_YEAR = new Map<number, HistoricalNewsEntry>(
  HISTORICAL_NEWS.map((entry) => [entry.year, entry]),
);

const INFLATION_BY_YEAR = new Map<number, InflationYearEntry>(
  INFLATION_YEARS.map((entry) => [entry.year, entry]),
);

const CAREER_BY_ID = new Map<string, CareerCatalogEntry>(
  CAREER_CATALOG.map((entry) => [entry.id, entry]),
);

const TRAIT_BY_ID = new Map<TraitId, TraitCatalogEntry>(
  TRAIT_CATALOG.map((entry) => [entry.id, entry]),
);

export function getNewsForYear(year: number): HistoricalNewsEntry | undefined {
  return NEWS_BY_YEAR.get(Math.floor(year));
}

export function getInflationForYear(year: number): InflationYearEntry | undefined {
  return INFLATION_BY_YEAR.get(Math.floor(year));
}

export function getCareerById(id: string): CareerCatalogEntry | undefined {
  return CAREER_BY_ID.get(id);
}

export function getTraitCatalogEntry(id: TraitId): TraitCatalogEntry | undefined {
  return TRAIT_BY_ID.get(id);
}

export function getEventsByModule(moduleKey: EventModuleKey): readonly BranchedEventDef[] {
  return EVENT_MODULES[moduleKey];
}

export function getEligibleEventsForAge(
  age: number,
  options?: { includeUnderworld?: boolean },
): BranchedEventDef[] {
  const allowUnderworld = (options?.includeUnderworld ?? false) && age >= 18;
  return ALL_BRANCHED_EVENTS.filter((event) => {
    const isUnderworldEvent = EVENT_MODULES.underworld_18plus.includes(event);
    if (isUnderworldEvent && !allowUnderworld) return false;
    if (event.minAge !== undefined && age < event.minAge) return false;
    if (event.maxAge !== undefined && age > event.maxAge) return false;
    return true;
  });
}

export function getFutureNewsTemplatesByTheme(
  theme: FutureEra['theme'],
): FutureNewsTemplate[] {
  return FUTURE_TEMPLATES.newsTemplates.filter((t) => t.theme === theme);
}

export function getEchoRulesByFlagKey(flagKey: string): EchoRule[] {
  return ECHO_RULES_CATALOG.filter((rule) => rule.triggerFlagKey === flagKey);
}
