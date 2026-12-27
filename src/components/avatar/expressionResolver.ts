import type { CharacterStats } from '../../types/index.ts';

export type ExpressionMood =
  | 'joyful'
  | 'happy'
  | 'neutral'
  | 'stressed'
  | 'sad'
  | 'sick'
  | 'stern'
  | 'cheeky';

export interface ResolvedExpression {
  mood: ExpressionMood;
  label: string;
  mouthCurve: number;     // -10 (sedih) s.d. +12 (senyum lebar)
  openMouth: boolean;
  browLift: number;       // -3 (mengerut) s.d. +3 (terangkat)
  browTilt: number;       // derajat miring (-12 tegas/marah, +10 sedih)
  eyeScaleY: number;      // 0.55 (lesu/sipit) s.d. 1.15 (berbinar)
  showSweatDrop: boolean;
  showBlush: boolean;
  showUnderEyeBags: boolean;
  showSparkle: boolean;
}

export function resolveExpression(
  stats: Pick<CharacterStats, 'health' | 'happiness' | 'stress' | 'stigma'>,
  options?: { isInPrison?: boolean; hasSecret?: boolean; overrideMood?: ExpressionMood },
): ResolvedExpression {
  let mood: ExpressionMood = options?.overrideMood ?? 'neutral';

  if (!options?.overrideMood) {
    if (stats.health < 35) {
      mood = 'sick';
    } else if (options?.isInPrison) {
      mood = 'stern';
    } else if (stats.stress >= 72) {
      mood = 'stressed';
    } else if (stats.happiness < 35) {
      mood = 'sad';
    } else if (stats.happiness >= 82 && stats.health >= 65) {
      mood = 'joyful';
    } else if (stats.happiness >= 62) {
      mood = 'happy';
    } else if (options?.hasSecret && stats.stress < 60 && stats.happiness >= 48) {
      mood = 'cheeky';
    } else {
      mood = 'neutral';
    }
  }

  switch (mood) {
    case 'joyful':
      return {
        mood,
        label: 'Bahagia',
        mouthCurve: 11,
        openMouth: true,
        browLift: 2,
        browTilt: -2,
        eyeScaleY: 1.08,
        showSweatDrop: false,
        showBlush: true,
        showUnderEyeBags: false,
        showSparkle: true,
      };
    case 'happy':
      return {
        mood,
        label: 'Ceria',
        mouthCurve: 7,
        openMouth: false,
        browLift: 1,
        browTilt: 0,
        eyeScaleY: 1.02,
        showSweatDrop: false,
        showBlush: true,
        showUnderEyeBags: false,
        showSparkle: false,
      };
    case 'stressed':
      return {
        mood,
        label: 'Stres',
        mouthCurve: -5,
        openMouth: false,
        browLift: -1,
        browTilt: 9,
        eyeScaleY: 0.92,
        showSweatDrop: true,
        showBlush: false,
        showUnderEyeBags: true,
        showSparkle: false,
      };
    case 'sad':
      return {
        mood,
        label: 'Murung',
        mouthCurve: -8,
        openMouth: false,
        browLift: 1,
        browTilt: 11,
        eyeScaleY: 0.78,
        showSweatDrop: false,
        showBlush: false,
        showUnderEyeBags: true,
        showSparkle: false,
      };
    case 'sick':
      return {
        mood,
        label: 'Kurang Sehat',
        mouthCurve: -4,
        openMouth: false,
        browLift: 0,
        browTilt: 8,
        eyeScaleY: 0.58,
        showSweatDrop: true,
        showBlush: false,
        showUnderEyeBags: true,
        showSparkle: false,
      };
    case 'stern':
      return {
        mood,
        label: 'Tegas',
        mouthCurve: -2,
        openMouth: false,
        browLift: -2,
        browTilt: -10,
        eyeScaleY: 0.85,
        showSweatDrop: false,
        showBlush: false,
        showUnderEyeBags: stats.stress > 50,
        showSparkle: false,
      };
    case 'cheeky':
      return {
        mood,
        label: 'Simpan Rahasia',
        mouthCurve: 6,
        openMouth: false,
        browLift: 2,
        browTilt: -4,
        eyeScaleY: 0.95,
        showSweatDrop: false,
        showBlush: false,
        showUnderEyeBags: false,
        showSparkle: true,
      };
    default:
      return {
        mood: 'neutral',
        label: 'Tenang',
        mouthCurve: 2,
        openMouth: false,
        browLift: 0,
        browTilt: 0,
        eyeScaleY: 1,
        showSweatDrop: false,
        showBlush: false,
        showUnderEyeBags: stats.stress > 55,
        showSparkle: false,
      };
  }
}
