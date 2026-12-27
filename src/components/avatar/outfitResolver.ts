import type { AgeStage, Character, EducationLevel, FutureEra } from '../../types/index.ts';
import { getAgeStage } from '../../engine/index.ts';

export type OutfitCategory =
  | 'toddler'
  | 'school_sd'
  | 'school_smp'
  | 'school_sma'
  | 'school_smk'
  | 'university'
  | 'asn_pns'
  | 'doctor'
  | 'nurse'
  | 'military_police'
  | 'ojol_courier'
  | 'nightclub'
  | 'mafia'
  | 'escort'
  | 'prisoner'
  | 'corporate'
  | 'tech'
  | 'creative'
  | 'worker_ops'
  | 'athlete'
  | 'pilot'
  | 'senior_casual'
  | 'future_suit'
  | 'casual';

export interface ResolvedOutfit {
  category: OutfitCategory;
  label: string;
  baseColor: string;
  accentColor: string;
  secondaryColor: string;
  collarStyle: 'round' | 'polo' | 'lapel' | 'vneck' | 'uniform' | 'turtleneck' | 'halter' | 'zip' | 'jumpsuit';
  badgeText?: string;
  hasStethoscope?: boolean;
  hasTie?: boolean;
  hasEpaulettes?: boolean;
  hasStripes?: boolean;
  hasSequins?: boolean;
  hasHelmetStrap?: boolean;
  hasNecklace?: boolean;
  effectiveStage: AgeStage;
  agingMultiplier: number;
}

/**
 * Menghitung usia efektif berdasarkan perlambatan penuaan di Era Bioteknologi
 * atau bonus harapan hidup era masa depan.
 */
export function resolveEffectiveAgeAndStage(
  age: number,
  activeEra?: FutureEra,
): { effectiveAge: number; effectiveStage: AgeStage; agingMultiplier: number } {
  let agingMultiplier = 1;
  if (activeEra) {
    if (activeEra.theme === 'biotech_longevity') {
      agingMultiplier = 0.72;
    } else if (activeEra.lifeExpectancyDelta >= 8) {
      agingMultiplier = 0.78;
    } else if (activeEra.lifeExpectancyDelta >= 4) {
      agingMultiplier = 0.88;
    } else if (activeEra.lifeExpectancyDelta < 0) {
      agingMultiplier = 1.08;
    }
  }
  const effectiveAge =
    age <= 17 ? age : Math.max(18, Math.round(18 + (age - 18) * agingMultiplier));
  const effectiveStage = getAgeStage(effectiveAge);
  return { effectiveAge, effectiveStage, agingMultiplier };
}

function resolveSchoolOutfit(level: EducationLevel): ResolvedOutfit | null {
  switch (level) {
    case 'elementary':
      return {
        category: 'school_sd',
        label: 'Seragam SD',
        baseColor: '#F5F2EB',
        accentColor: '#B8322D',
        secondaryColor: '#C83E37',
        collarStyle: 'uniform',
        hasTie: true,
        badgeText: 'SD',
        effectiveStage: 'child',
        agingMultiplier: 1,
      };
    case 'junior_high':
      return {
        category: 'school_smp',
        label: 'Seragam SMP',
        baseColor: '#F5F2EB',
        accentColor: '#254D7A',
        secondaryColor: '#3B6EA5',
        collarStyle: 'uniform',
        hasTie: true,
        badgeText: 'SMP',
        effectiveStage: 'teen',
        agingMultiplier: 1,
      };
    case 'high_school':
      return {
        category: 'school_sma',
        label: 'Seragam SMA',
        baseColor: '#F2F3EE',
        accentColor: '#6C7A89',
        secondaryColor: '#4B5563',
        collarStyle: 'uniform',
        hasTie: true,
        badgeText: 'SMA',
        effectiveStage: 'teen',
        agingMultiplier: 1,
      };
    case 'vocational_hs':
      return {
        category: 'school_smk',
        label: 'Seragam SMK',
        baseColor: '#E8EDF0',
        accentColor: '#1E5B66',
        secondaryColor: '#D97706',
        collarStyle: 'uniform',
        badgeText: 'SMK',
        effectiveStage: 'teen',
        agingMultiplier: 1,
      };
    default:
      return null;
  }
}

export function resolveOutfit(
  character: Pick<Character, 'age' | 'career' | 'education' | 'underworld' | 'dna'>,
  options?: {
    currentYear?: number;
    activeEra?: FutureEra;
    overrideCategory?: OutfitCategory;
  },
): ResolvedOutfit {
  const { effectiveStage, agingMultiplier } = resolveEffectiveAgeAndStage(
    character.age,
    options?.activeEra,
  );
  const sig = character.dna.palette.primaryHex;
  const sig2 = character.dna.palette.secondaryHex;
  const year = options?.currentYear ?? 2000;

  if (options?.overrideCategory === 'ojol_courier') {
    return {
      category: 'ojol_courier',
      label: 'Jaket Ojol',
      baseColor: '#166534',
      accentColor: '#18181B',
      secondaryColor: '#22C55E',
      collarStyle: 'zip',
      hasHelmetStrap: true,
      badgeText: 'GO',
      effectiveStage,
      agingMultiplier,
    };
  }

  // 1. Tahanan selalu memakai baju oranye bergaris
  if (character.underworld.isInPrison) {
    return {
      category: 'prisoner',
      label: 'Seragam Tahanan',
      baseColor: '#D95D24',
      accentColor: '#2B2320',
      secondaryColor: '#F5EFE4',
      collarStyle: 'round',
      hasStripes: true,
      badgeText: 'WBP',
      effectiveStage,
      agingMultiplier,
    };
  }

  // 2. Balita & Anak/Remaja sekolah
  if (effectiveStage === 'toddler') {
    return {
      category: 'toddler',
      label: 'Pakaian Balita',
      baseColor: sig,
      accentColor: '#F6E4C1',
      secondaryColor: sig2,
      collarStyle: 'round',
      effectiveStage,
      agingMultiplier,
    };
  }

  if (character.age < 18 && character.education.isEnrolled) {
    const school = resolveSchoolOutfit(character.education.currentLevel);
    if (school) return { ...school, effectiveStage, agingMultiplier };
  }

  // 3. Profesi Aktif (termasuk 18+ Underworld)
  const career = character.career;
  if (career && !career.isRetired) {
    const id = career.careerId;

    if (id === 'underworld_nightclub_dancer' || character.underworld.profession === 'nightclub_dancer') {
      return {
        category: 'nightclub',
        label: 'Busana Klub Malam',
        baseColor: '#7E1D4B',
        accentColor: '#F59E0B',
        secondaryColor: '#EC4899',
        collarStyle: 'halter',
        hasSequins: true,
        hasNecklace: true,
        effectiveStage,
        agingMultiplier,
      };
    }

    if (id === 'underworld_syndicate_mafia' || character.underworld.profession === 'syndicate_mafia') {
      return {
        category: 'mafia',
        label: 'Setelan Sindikat',
        baseColor: '#232026',
        accentColor: '#B91C1C',
        secondaryColor: '#4B4453',
        collarStyle: 'lapel',
        hasTie: true,
        effectiveStage,
        agingMultiplier,
      };
    }

    if (id === 'underworld_escort_worker' || character.underworld.profession === 'escort_worker') {
      return {
        category: 'escort',
        label: 'Busana Malam Eksklusif',
        baseColor: '#3B1E4A',
        accentColor: '#E8B86D',
        secondaryColor: '#C83E6B',
        collarStyle: 'vneck',
        hasNecklace: true,
        effectiveStage,
        agingMultiplier,
      };
    }

    if (id === 'health_doctor' || id === 'health_pharmacist' || id === 'health_scientist') {
      return {
        category: 'doctor',
        label: id === 'health_doctor' ? 'Jas Dokter' : 'Jas Lab / Medis',
        baseColor: '#F7F5F0',
        accentColor: '#156064',
        secondaryColor: '#2B6CB0',
        collarStyle: 'lapel',
        hasStethoscope: id === 'health_doctor',
        badgeText: id === 'health_doctor' ? 'DR' : 'LAB',
        effectiveStage,
        agingMultiplier,
      };
    }

    if (id === 'health_nurse_midwife') {
      return {
        category: 'nurse',
        label: 'Seragam Perawat / Bidan',
        baseColor: '#DCEEF2',
        accentColor: '#156064',
        secondaryColor: '#F8F5EE',
        collarStyle: 'vneck',
        hasStethoscope: true,
        badgeText: 'NS',
        effectiveStage,
        agingMultiplier,
      };
    }

    if (id === 'gov_civil_servant' || id === 'gov_judge_prosecutor' || id === 'gov_diplomat') {
      return {
        category: 'asn_pns',
        label: id === 'gov_civil_servant' ? 'Seragam ASN / PNS' : 'Jas Negara',
        baseColor: id === 'gov_civil_servant' ? '#B59B6D' : '#1F3A52',
        accentColor: id === 'gov_civil_servant' ? '#3F3424' : '#C83E37',
        secondaryColor: '#D4C39A',
        collarStyle: id === 'gov_civil_servant' ? 'uniform' : 'lapel',
        hasTie: true,
        hasEpaulettes: id === 'gov_civil_servant',
        badgeText: id === 'gov_civil_servant' ? 'ASN' : 'RI',
        effectiveStage,
        agingMultiplier,
      };
    }

    if (id === 'field_military_police') {
      return {
        category: 'military_police',
        label: 'Seragam TNI / Polisi',
        baseColor: '#4A5D3F',
        accentColor: '#242B1E',
        secondaryColor: '#D97706',
        collarStyle: 'uniform',
        hasEpaulettes: true,
        badgeText: 'TNI',
        effectiveStage,
        agingMultiplier,
      };
    }

    if (id === 'field_pilot_captain') {
      return {
        category: 'pilot',
        label: 'Seragam Pilot / Nakhoda',
        baseColor: '#1D2C3F',
        accentColor: '#E5B24C',
        secondaryColor: '#F5F2EB',
        collarStyle: 'lapel',
        hasTie: true,
        hasEpaulettes: true,
        badgeText: 'CPT',
        effectiveStage,
        agingMultiplier,
      };
    }

    if (id === 'field_athlete') {
      return {
        category: 'athlete',
        label: 'Jersey Atlet',
        baseColor: '#C83E37',
        accentColor: '#F6F1E7',
        secondaryColor: '#1A1614',
        collarStyle: 'round',
        hasStripes: true,
        badgeText: '08',
        effectiveStage,
        agingMultiplier,
      };
    }

    if (career.title.toLowerCase().includes('ojol') || career.title.toLowerCase().includes('kurir')) {
      return {
        category: 'ojol_courier',
        label: 'Jaket Ojol',
        baseColor: '#166534',
        accentColor: '#18181B',
        secondaryColor: '#22C55E',
        collarStyle: 'zip',
        hasHelmetStrap: true,
        badgeText: 'OJOL',
        effectiveStage,
        agingMultiplier,
      };
    }

    if (career.clusterId === 2 || career.originFutureEraId) {
      if (year >= 2030 || career.originFutureEraId) {
        return {
          category: 'future_suit',
          label: 'Jaket Neo-Teknologi',
          baseColor: '#264653',
          accentColor: '#2EC4B6',
          secondaryColor: '#E76F51',
          collarStyle: 'jumpsuit',
          effectiveStage,
          agingMultiplier,
        };
      }
      return {
        category: 'tech',
        label: 'Kasual Teknologi',
        baseColor: '#2E4057',
        accentColor: sig,
        secondaryColor: '#EAE4D6',
        collarStyle: 'turtleneck',
        effectiveStage,
        agingMultiplier,
      };
    }

    if (career.clusterId === 4 || career.clusterId === 1) {
      return {
        category: 'corporate',
        label: 'Jas Profesional',
        baseColor: '#2A3441',
        accentColor: sig,
        secondaryColor: '#F6F1E7',
        collarStyle: 'lapel',
        hasTie: true,
        effectiveStage,
        agingMultiplier,
      };
    }

    if (career.clusterId === 6) {
      return {
        category: 'creative',
        label: 'Busana Kreatif',
        baseColor: sig,
        accentColor: '#F6E8CC',
        secondaryColor: sig2,
        collarStyle: 'turtleneck',
        effectiveStage,
        agingMultiplier,
      };
    }

    if (career.clusterId === 7) {
      return {
        category: 'worker_ops',
        label: 'Pakaian Kerja Lapangan',
        baseColor: '#8B5A2B',
        accentColor: '#1E3A5F',
        secondaryColor: '#F4E4C1',
        collarStyle: 'polo',
        effectiveStage,
        agingMultiplier,
      };
    }

    if (career.clusterId === 5) {
      return {
        category: 'asn_pns',
        label: 'Kemeja Pendidik',
        baseColor: '#5B6C5D',
        accentColor: '#F6F1E7',
        secondaryColor: '#B5651D',
        collarStyle: 'lapel',
        effectiveStage,
        agingMultiplier,
      };
    }
  }

  // 4. Mahasiswa
  if (character.age >= 18 && character.education.isEnrolled) {
    return {
      category: 'university',
      label: 'Almamater Kampus',
      baseColor: '#1F4E79',
      accentColor: '#F4D35E',
      secondaryColor: '#F6F1E7',
      collarStyle: 'lapel',
      effectiveStage,
      agingMultiplier,
    };
  }

  // 5. Era 2030+ casual retro-futuristic
  if (year >= 2030) {
    return {
      category: 'future_suit',
      label: 'Busana Era 2030+',
      baseColor: sig2,
      accentColor: '#F4EFE6',
      secondaryColor: sig,
      collarStyle: 'jumpsuit',
      effectiveStage,
      agingMultiplier,
    };
  }

  // 6. Lansia santai
  if (effectiveStage === 'senior') {
    return {
      category: 'senior_casual',
      label: 'Kardigan Santai',
      baseColor: '#6D5D4E',
      accentColor: '#F3EBDD',
      secondaryColor: sig2,
      collarStyle: 'vneck',
      effectiveStage,
      agingMultiplier,
    };
  }

  return {
    category: 'casual',
    label: 'Busana Harian',
    baseColor: sig2,
    accentColor: '#F6F1E7',
    secondaryColor: sig,
    collarStyle: 'polo',
    effectiveStage,
    agingMultiplier,
  };
}
