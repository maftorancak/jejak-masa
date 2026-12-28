export type EducationLevel =
  | 'none'
  | 'elementary'     // SD
  | 'junior_high'    // SMP
  | 'high_school'    // SMA
  | 'vocational_hs'  // SMK berjurusan
  | 'diploma_d3'     // D3
  | 'bachelor_s1'    // S1
  | 'master_s2'      // S2
  | 'doctorate_s3';  // S3

export interface CertificationRecord {
  id: string;
  name: string;
  provider: 'BLK' | 'professional_board' | 'online_academy' | 'future_guild';
  yearEarned: number;
  incomeBoostPct: number;
}

export interface EducationState {
  currentLevel: EducationLevel;
  highestCompleted: EducationLevel;
  isEnrolled: boolean;
  major?: string;
  isNightClass: boolean;
  hasScholarship: boolean;
  yearsInCurrentLevel: number;
  gpa: number; // 0..4
  certifications: CertificationRecord[];
}

export type CareerClusterId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type UnderworldVisibilityMode = 'secret' | 'public';

export type UnderworldProfession =
  | 'nightclub_dancer'
  | 'syndicate_mafia'
  | 'escort_worker';

export interface UnderworldState {
  isActive: boolean;
  profession?: UnderworldProfession;
  mode: UnderworldVisibilityMode;
  heatLevel: number;          // 0..100 risiko hukum / polisi
  exposureRiskAnnual: number; // 0..1 peluang terbongkar tiap tahun
  launderedPPU: number;
  dirtyCashPPU: number;
  yearsActive: number;
  exitStrategyProgress: number; // 0..100
  isInPrison: boolean;
  prisonYearsRemaining: number;
  hasCriminalRecord: boolean;
}

export interface CareerState {
  careerId: string;
  title: string;
  clusterId: CareerClusterId;
  /** Level 1..5 sesuai GDD. */
  level: 1 | 2 | 3 | 4 | 5;
  yearsInCareer: number;
  yearsInCurrentRank?: number;
  annualSalaryPPU: number;
  performance: number; // 0..100
  stress: number;      // 0..100
  isRemote: boolean;
  isUnderworld: boolean;
  isRetired: boolean;
  retiredYear?: number;
  /** Untuk karier masa depan yang diciptakan oleh futureEngine. */
  originFutureEraId?: string;
}
