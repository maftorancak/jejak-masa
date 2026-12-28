import { useId } from 'react';
import type {
  AvatarDNA,
  BrowShape,
  Character,
  EarShape,
  EyeColor,
  EyeShape,
  FaceShape,
  FacialHairStyle,
  FutureEra,
  GlassesStyle,
  HairColor,
  HairStyleId,
  HijabStyle,
  MouthShape,
  NoseShape,
  SkinTone,
} from '../../types/index.ts';
import { resolveAvatarAppearance } from '../../engine/index.ts';
import { resolveExpression, type ExpressionMood } from './expressionResolver.ts';
import { resolveEffectiveAgeAndStage, resolveOutfit, type OutfitCategory } from './outfitResolver.ts';

const SKIN_HEX: Record<SkinTone, { base: string; shade: string; blush: string }> = {
  porcelain: { base: '#F8E3D5', shade: '#E4C0AA', blush: '#E59A93' },
  warm_ivory: { base: '#F2D3B8', shade: '#D9AE8B', blush: '#DD8F84' },
  golden_beige: { base: '#E5BE96', shade: '#C99B6E', blush: '#D4806F' },
  olive_tan: { base: '#D4A87E', shade: '#B58458', blush: '#C67361' },
  sawo_matang: { base: '#B98359', shade: '#96633D', blush: '#B15E4D' },
  amber_brown: { base: '#9E6842', shade: '#7D4E2E', blush: '#974E3E' },
  deep_bronze: { base: '#7B4D31', shade: '#5C3620', blush: '#7F3E32' },
  espresso: { base: '#593524', shade: '#3F2316', blush: '#68302A' },
};

const EYE_HEX: Record<EyeColor, string> = {
  dark_brown: '#3B2418',
  espresso: '#23140E',
  hazel: '#765831',
  amber: '#A86E2A',
  green: '#3D6B4F',
  blue: '#2D5F8A',
  slate: '#4F5D6B',
};

const HAIR_HEX: Record<HairColor, { base: string; highlight: string }> = {
  jet_black: { base: '#1E1A18', highlight: '#3C3531' },
  dark_brown: { base: '#3A261B', highlight: '#5A3D2D' },
  chestnut: { base: '#623823', highlight: '#8B5437' },
  auburn: { base: '#7D3521', highlight: '#A85134' },
  golden_blonde: { base: '#C79B4C', highlight: '#E5C57B' },
  ash_blonde: { base: '#A99C84', highlight: '#CFC5B1' },
  salt_pepper: { base: '#4E4A47', highlight: '#CFCBC3' },
  silver_white: { base: '#D5D2CA', highlight: '#F1EFE9' },
};

function getFacePath(shape: FaceShape): string {
  switch (shape) {
    case 'round':
      return 'M 44 68 C 44 39, 116 39, 116 68 C 118 96, 106 116, 80 118 C 54 116, 42 96, 44 68 Z';
    case 'square':
      return 'M 46 60 C 46 39, 114 39, 114 60 L 113 96 C 113 108, 100 115, 80 116 C 60 115, 47 108, 47 96 Z';
    case 'heart':
      return 'M 45 64 C 44 39, 116 39, 115 64 C 114 89, 98 109, 80 119 C 62 109, 46 89, 45 64 Z';
    case 'diamond':
      return 'M 47 64 C 50 40, 110 40, 113 64 C 118 76, 114 84, 106 96 C 96 109, 88 117, 80 118 C 72 117, 64 109, 54 96 C 46 84, 42 76, 47 64 Z';
    case 'oblong':
      return 'M 49 64 C 49 36, 111 36, 111 64 L 110 98 C 109 112, 97 121, 80 122 C 63 121, 51 112, 50 98 Z';
    default: // oval
      return 'M 47 65 C 47 37, 113 37, 113 65 C 113 94, 99 116, 80 118 C 61 116, 47 94, 47 65 Z';
  }
}

function renderEars(earShape: EarShape, skin: string, shade: string, ink: string) {
  const rx = earShape === 'prominent' ? 9 : earShape === 'small' ? 5.5 : 7;
  const ry = earShape === 'pointed' ? 12 : earShape === 'small' ? 9 : 11;
  return (
    <g stroke={ink} strokeWidth="2.8" strokeLinejoin="round">
      <ellipse cx="45" cy="77" rx={rx} ry={ry} fill={skin} />
      <path d="M 43 73 C 46 74, 46 80, 43 82" fill="none" stroke={shade} strokeWidth="2" />
      <ellipse cx="115" cy="77" rx={rx} ry={ry} fill={skin} />
      <path d="M 117 73 C 114 74, 114 80, 117 82" fill="none" stroke={shade} strokeWidth="2" />
      {earShape === 'pointed' && (
        <>
          <path d="M 38 69 L 44 66 L 44 74 Z" fill={skin} />
          <path d="M 122 69 L 116 66 L 116 74 Z" fill={skin} />
        </>
      )}
    </g>
  );
}

function renderHairBack(style: HairStyleId, color: string, accent: string, ink: string) {
  switch (style) {
    case 'afro_70s':
      return (
        <path
          d="M 28 74 C 18 42, 42 12, 80 12 C 118 12, 142 42, 132 74 C 130 92, 116 102, 108 100 L 52 100 C 44 102, 30 92, 28 74 Z"
          fill={color}
          stroke={ink}
          strokeWidth="3.2"
        />
      );
    case 'long_flowing':
    case 'balayage_10s':
      return (
        <path
          d="M 40 58 C 36 28, 124 28, 120 58 L 128 126 C 118 134, 108 129, 104 120 L 56 120 C 52 129, 42 134, 32 126 Z"
          fill={color}
          stroke={ink}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      );
    case 'bob_90s':
      return (
        <path
          d="M 40 60 C 36 24, 124 24, 120 60 L 124 106 C 114 114, 104 110, 100 100 L 60 100 C 56 110, 46 114, 36 106 Z"
          fill={color}
          stroke={ink}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      );
    case 'shag_70s':
    case 'wolf_cut_20s':
      return (
        <path
          d="M 39 58 C 38 22, 122 22, 121 58 L 129 94 L 118 96 L 124 115 L 106 108 L 54 108 L 36 115 L 42 96 L 31 94 Z"
          fill={color}
          stroke={ink}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      );
    case 'mullet_80s':
      return (
        <path
          d="M 46 58 L 42 114 L 56 108 L 62 118 L 98 118 L 104 108 L 118 114 L 114 58 Z"
          fill={color}
          stroke={ink}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      );
    case 'perm_80s':
      return (
        <path
          d="M 34 62 C 26 42, 42 20, 80 18 C 118 20, 134 42, 126 62 C 134 80, 126 104, 110 104 L 50 104 C 34 104, 26 80, 34 62 Z"
          fill={color}
          stroke={ink}
          strokeWidth="3"
        />
      );
    case 'zero_g_braid_future':
      return (
        <g stroke={ink} strokeWidth="2.8" strokeLinejoin="round">
          <path d="M 44 52 C 42 22, 118 22, 116 52 L 120 82 L 40 82 Z" fill={color} />
          <path d="M 116 62 C 130 68, 136 90, 126 118" fill="none" stroke={accent} strokeWidth="7" strokeLinecap="round" />
          <path d="M 116 62 C 130 68, 136 90, 126 118" fill="none" stroke={ink} strokeWidth="2" strokeDasharray="5 5" />
          <path d="M 44 62 C 30 68, 24 90, 34 118" fill="none" stroke={accent} strokeWidth="7" strokeLinecap="round" />
        </g>
      );
    case 'bouffant_60s':
      return (
        <path
          d="M 38 66 C 32 18, 128 18, 122 66 C 122 86, 112 96, 106 94 L 54 94 C 48 96, 38 86, 38 66 Z"
          fill={color}
          stroke={ink}
          strokeWidth="3.2"
        />
      );
    default:
      return null;
  }
}

function renderHairFront(
  style: HairStyleId,
  color: string,
  highlight: string,
  accent: string,
  ink: string,
  grayCoverage: number,
) {
  const grayStreaks =
    grayCoverage >= 0.15 ? (
      <g fill="none" stroke="#E8E4DC" strokeLinecap="round" opacity={Math.min(0.88, grayCoverage + 0.1)}>
        <path d="M 52 50 C 56 38, 66 34, 74 36" strokeWidth="2.4" />
        <path d="M 104 46 C 98 36, 89 34, 82 37" strokeWidth="2.2" />
        {grayCoverage >= 0.45 && (
          <path d="M 49 62 C 47 54, 51 48, 56 46" strokeWidth="2.6" />
        )}
      </g>
    ) : null;

  switch (style) {
    case 'balding_classic':
      return (
        <g stroke={ink} strokeWidth="2.6" strokeLinecap="round">
          <path d="M 44 66 C 42 54, 46 48, 50 48 C 52 56, 51 66, 48 72 Z" fill={color} />
          <path d="M 116 66 C 118 54, 114 48, 110 48 C 108 56, 109 66, 112 72 Z" fill={color} />
          <path d="M 64 38 C 72 34, 88 34, 96 38" fill="none" stroke={ink} strokeWidth="1.5" opacity="0.35" />
          {grayStreaks}
        </g>
      );
    case 'pompadour_50s':
      return (
        <g stroke={ink} strokeWidth="3" strokeLinejoin="round">
          <path
            d="M 45 64 C 40 34, 62 16, 88 20 C 110 23, 120 38, 115 64 C 108 48, 96 42, 76 46 C 58 49, 51 54, 45 64 Z"
            fill={color}
          />
          <path d="M 58 32 C 72 24, 92 25, 104 34" fill="none" stroke={highlight} strokeWidth="3" strokeLinecap="round" />
          {grayStreaks}
        </g>
      );
    case 'curtains_90s':
      return (
        <g stroke={ink} strokeWidth="2.8" strokeLinejoin="round">
          <path d="M 45 66 C 42 32, 68 24, 80 28 C 74 44, 64 56, 47 70 Z" fill={color} />
          <path d="M 115 66 C 118 32, 92 24, 80 28 C 86 44, 96 56, 113 70 Z" fill={color} />
          {grayStreaks}
        </g>
      );
    case 'spiky_00s':
      return (
        <g stroke={ink} strokeWidth="2.8" strokeLinejoin="round">
          <path
            d="M 44 62 L 42 40 L 56 44 L 62 24 L 74 37 L 84 18 L 93 36 L 106 25 L 106 43 L 120 40 L 116 62 C 106 48, 94 46, 80 48 C 66 46, 54 48, 44 62 Z"
            fill={color}
          />
          {grayStreaks}
        </g>
      );
    case 'undercut_10s':
    case 'fade_20s':
      return (
        <g stroke={ink} strokeWidth="2.8" strokeLinejoin="round">
          <path
            d="M 45 62 C 44 48, 48 40, 54 36 C 64 26, 98 22, 110 38 C 114 44, 116 52, 115 62 L 109 56 C 106 42, 92 38, 74 42 C 62 45, 53 48, 49 56 Z"
            fill={color}
          />
          <path d="M 60 36 C 74 30, 92 29, 102 36" fill="none" stroke={highlight} strokeWidth="2.6" strokeLinecap="round" />
          {grayStreaks}
        </g>
      );
    case 'neo_holo_future':
      return (
        <g stroke={ink} strokeWidth="2.8" strokeLinejoin="round">
          <path
            d="M 44 60 C 42 28, 74 18, 108 26 C 118 29, 120 46, 116 62 C 104 42, 82 38, 56 48 Z"
            fill={color}
          />
          <path
            d="M 54 38 C 72 28, 96 29, 112 38"
            fill="none"
            stroke={accent}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <circle cx="110" cy="40" r="3" fill="#2EC4B6" stroke={ink} strokeWidth="1.5" />
          {grayStreaks}
        </g>
      );
    case 'cyber_crop_future':
      return (
        <g stroke={ink} strokeWidth="2.8" strokeLinejoin="round">
          <path
            d="M 46 60 C 46 32, 114 32, 114 60 L 111 46 L 94 49 L 86 42 L 64 50 L 49 46 Z"
            fill={color}
          />
          <line x1="56" y1="39" x2="104" y2="39" stroke={accent} strokeWidth="2.8" strokeDasharray="8 4" />
          {grayStreaks}
        </g>
      );
    case 'afro_70s':
    case 'perm_80s':
      return (
        <g stroke={ink} strokeWidth="2.6" strokeLinejoin="round">
          <path d="M 45 62 C 48 44, 64 38, 80 41 C 96 38, 112 44, 115 62 C 118 40, 104 28, 80 28 C 56 28, 42 40, 45 62 Z" fill={color} />
          <path d="M 58 34 C 66 28, 94 28, 102 34" fill="none" stroke={highlight} strokeWidth="2.6" strokeLinecap="round" />
          {grayStreaks}
        </g>
      );
    case 'bouffant_60s':
      return (
        <g stroke={ink} strokeWidth="2.8" strokeLinejoin="round">
          <path d="M 45 64 C 46 42, 62 34, 80 34 C 98 34, 114 42, 115 64 C 102 48, 88 46, 62 50 Z" fill={color} />
          <path d="M 54 32 Q 80 20 106 32" fill="none" stroke={accent} strokeWidth="4.2" strokeLinecap="round" />
          {grayStreaks}
        </g>
      );
    default:
      return (
        <g stroke={ink} strokeWidth="2.9" strokeLinejoin="round">
          <path
            d="M 44 64 C 42 30, 118 30, 116 64 C 108 46, 94 42, 80 44 C 64 42, 52 46, 44 64 Z"
            fill={color}
          />
          <path d="M 58 38 C 72 32, 88 32, 102 39" fill="none" stroke={highlight} strokeWidth="2.5" strokeLinecap="round" />
          {grayStreaks}
        </g>
      );
  }
}

function renderHijabBack(style: HijabStyle, color: string, accent: string, ink: string) {
  switch (style) {
    case 'bergo_santai':
      return (
        <path
          d="M 32 70 C 30 22, 130 22, 128 70 L 138 158 L 22 158 Z"
          fill={color}
          stroke={ink}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      );
    case 'pashmina_modern':
      return (
        <g stroke={ink} strokeWidth="3.2" strokeLinejoin="round">
          <path d="M 34 68 C 32 22, 128 22, 126 68 L 134 150 C 110 156, 50 156, 26 150 Z" fill={color} />
          <path d="M 42 118 C 68 134, 96 134, 120 116" fill="none" stroke={accent} strokeWidth="5" />
        </g>
      );
    case 'kerudung_vintage':
      return (
        <path
          d="M 35 66 C 34 24, 126 24, 125 66 L 130 144 L 80 156 L 30 144 Z"
          fill={color}
          stroke={ink}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      );
    default: // segiempat_klasik
      return (
        <path
          d="M 35 68 C 33 22, 127 22, 125 68 L 136 146 C 112 158, 48 158, 24 146 Z"
          fill={color}
          stroke={ink}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      );
  }
}

function renderHijabFront(style: HijabStyle, color: string, accent: string, ink: string) {
  return (
    <g stroke={ink} strokeWidth="2.9" strokeLinejoin="round">
      <path
        d="M 41 64 C 42 29, 118 29, 119 64 C 119 98, 108 117, 80 124 C 52 117, 41 98, 41 64 Z M 48 66 C 48 45, 112 45, 112 66 C 112 96, 98 115, 80 118 C 62 115, 48 96, 48 66 Z"
        fill={color}
        fillRule="evenodd"
      />
      {style === 'pashmina_modern' && (
        <path d="M 46 112 Q 80 132 118 112" fill="none" stroke={accent} strokeWidth="4" strokeLinecap="round" />
      )}
      {style === 'segiempat_klasik' && (
        <circle cx="80" cy="121" r="4" fill={accent} stroke={ink} strokeWidth="2" />
      )}
      {style === 'kerudung_vintage' && (
        <path d="M 44 50 Q 80 34 116 50" fill="none" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
      )}
    </g>
  );
}

function renderEyes(
  eyeShape: EyeShape,
  eyeColor: string,
  ink: string,
  scaleY: number,
  showSparkle: boolean,
) {
  const renderOne = (cx: number, isLeft: boolean) => {
    const tilt =
      eyeShape === 'upturned' ? (isLeft ? 8 : -8) : eyeShape === 'downturned' ? (isLeft ? -8 : 8) : 0;
    const ry = eyeShape === 'round' ? 6.2 : eyeShape === 'monolid' ? 4.0 : 4.9;
    const rx = eyeShape === 'almond' ? 7.6 : eyeShape === 'round' ? 6.4 : 7.0;

    return (
      <g transform={`translate(${cx}, 74) rotate(${tilt}) scale(1, ${scaleY})`}>
        {eyeShape !== 'monolid' && (
          <ellipse cx="0" cy="0" rx={rx} ry={ry} fill="#FFFDF7" stroke={ink} strokeWidth="2.3" />
        )}
        <circle cx="0" cy="0" r={eyeShape === 'monolid' ? 3.2 : 3.5} fill={eyeColor} />
        <circle cx="0" cy="0" r="1.8" fill={ink} />
        <circle cx="1.4" cy="-1.4" r={showSparkle ? 1.5 : 1.0} fill="#FFFFFF" />
        <path
          d={`M ${-rx - 0.8} ${eyeShape === 'hooded' ? -1.5 : -0.5} Q 0 ${-ry - 2.6} ${rx + 0.8} ${eyeShape === 'hooded' ? -1.5 : -0.5}`}
          fill="none"
          stroke={ink}
          strokeWidth={eyeShape === 'hooded' ? 3.2 : 2.6}
          strokeLinecap="round"
        />
      </g>
    );
  };

  return (
    <g>
      {renderOne(66, true)}
      {renderOne(94, false)}
    </g>
  );
}

function renderBrows(
  browShape: BrowShape,
  color: string,
  ink: string,
  lift: number,
  tilt: number,
) {
  const sw = browShape === 'thick_bold' ? 4.6 : 3.1;
  const stroke = color === '#D5D2CA' ? ink : color;
  const pathLeft =
    browShape === 'arched'
      ? 'M -9 1 Q -1 -4 8 0'
      : browShape === 'angled'
      ? 'M -9 1 L -1 -3 L 8 0'
      : browShape === 'soft_curved'
      ? 'M -9 1 Q 0 -2.5 8 1'
      : 'M -9 0 L 8 0';

  return (
    <g stroke={stroke} strokeWidth={sw} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g transform={`translate(66, ${61 - lift}) rotate(${tilt})`}>
        <path d={pathLeft} />
      </g>
      <g transform={`translate(94, ${61 - lift}) scale(-1, 1) rotate(${tilt})`}>
        <path d={pathLeft} />
      </g>
    </g>
  );
}

function renderNose(noseShape: NoseShape, shade: string, ink: string) {
  switch (noseShape) {
    case 'button':
      return (
        <g fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round">
          <path d="M 76 87 Q 80 91 84 87" />
          <path d="M 78 82 Q 79 85 77 86" stroke={shade} strokeWidth="2" />
        </g>
      );
    case 'aquiline':
      return (
        <g fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 79 74 L 83 86 L 76 89" />
          <path d="M 75 88 Q 79 90 83 88" stroke={shade} strokeWidth="1.8" />
        </g>
      );
    case 'broad':
      return (
        <g fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round">
          <path d="M 78 76 L 76 86 Q 80 90 84 86 L 82 76" stroke={shade} strokeWidth="2" />
          <path d="M 74 87 Q 80 92 86 87" />
        </g>
      );
    case 'snub':
      return (
        <g fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round">
          <path d="M 80 78 L 82 86 Q 79 88 76 86" />
        </g>
      );
    case 'refined':
      return (
        <g fill="none" stroke={ink} strokeWidth="2.1" strokeLinecap="round">
          <path d="M 80 74 L 80 86" stroke={shade} strokeWidth="1.8" />
          <path d="M 76 88 Q 80 90 84 88" />
        </g>
      );
    default:
      return (
        <g fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 80 74 L 82 86 L 76 88" />
        </g>
      );
  }
}

function renderMouth(
  mouthShape: MouthShape,
  ink: string,
  curve: number,
  openMouth: boolean,
) {
  const halfW = mouthShape === 'wide' ? 14 : mouthShape === 'thin' ? 9 : 11;
  const sw = mouthShape === 'full' ? 3.5 : mouthShape === 'thin' ? 2.1 : 2.7;
  const y = 100;

  if (openMouth) {
    return (
      <g stroke={ink} strokeWidth="2.4" strokeLinejoin="round">
        <path
          d={`M ${80 - halfW} ${y} Q 80 ${y + curve + 5} ${80 + halfW} ${y} Q 80 ${y + 3} ${80 - halfW} ${y} Z`}
          fill="#C83E37"
        />
        <path d={`M ${80 - halfW + 3} ${y + 1.5} Q 80 ${y + 3.5} ${80 + halfW - 3} ${y + 1.5}`} stroke="#FFFDF7" strokeWidth="2.5" />
      </g>
    );
  }

  return (
    <g fill="none" stroke={ink} strokeLinecap="round">
      <path d={`M ${80 - halfW} ${y} Q 80 ${y + curve} ${80 + halfW} ${y}`} strokeWidth={sw} />
      {mouthShape === 'cupid' && (
        <path d={`M 75 ${y - 2.5} Q 78 ${y - 4.5} 80 ${y - 2.5} Q 82 ${y - 4.5} 85 ${y - 2.5}`} strokeWidth="1.6" opacity="0.65" />
      )}
      {mouthShape === 'full' && (
        <path d={`M ${80 - halfW + 4} ${y + curve * 0.55 + 2.5} Q 80 ${y + curve * 0.65 + 4} ${80 + halfW - 4} ${y + curve * 0.55 + 2.5}`} stroke="#B85C54" strokeWidth="2" opacity="0.7" />
      )}
    </g>
  );
}

function renderFacialHair(style: FacialHairStyle, color: string, ink: string) {
  switch (style) {
    case 'stubble':
      return (
        <g fill={color} opacity="0.45">
          <circle cx="62" cy="105" r="1.2" /><circle cx="68" cy="108" r="1.1" /><circle cx="74" cy="111" r="1.2" />
          <circle cx="80" cy="112" r="1.1" /><circle cx="86" cy="111" r="1.2" /><circle cx="92" cy="108" r="1.1" />
          <circle cx="98" cy="105" r="1.2" /><circle cx="74" cy="95" r="1" /><circle cx="86" cy="95" r="1" />
        </g>
      );
    case 'mustache':
      return (
        <path
          d="M 67 96 Q 74 91 80 94 Q 86 91 93 96 Q 86 98 80 96 Q 74 98 67 96 Z"
          fill={color}
          stroke={ink}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      );
    case 'goatee':
      return (
        <g fill={color} stroke={ink} strokeWidth="2" strokeLinejoin="round">
          <path d="M 69 96 Q 75 91 80 94 Q 85 91 91 96 Q 85 98 80 96 Q 75 98 69 96 Z" />
          <path d="M 73 107 L 87 107 L 84 119 L 76 119 Z" />
        </g>
      );
    case 'full_beard':
      return (
        <g fill={color} stroke={ink} strokeWidth="2.4" strokeLinejoin="round">
          <path d="M 48 84 L 53 96 C 55 113, 66 123, 80 124 C 94 123, 105 113, 107 96 L 112 84 C 107 92, 101 100, 92 103 L 88 107 L 72 107 L 68 103 C 59 100, 53 92, 48 84 Z" />
          <path d="M 67 96 Q 74 91 80 94 Q 86 91 93 96 Q 86 98 80 96 Q 74 98 67 96 Z" />
        </g>
      );
    default:
      return null;
  }
}

function renderGlasses(style: GlassesStyle, ink: string, accent: string) {
  switch (style) {
    case 'round_wire':
      return (
        <g fill="rgba(255,255,255,0.22)" stroke={ink} strokeWidth="2.4">
          <circle cx="65" cy="74" r="10.5" />
          <circle cx="95" cy="74" r="10.5" />
          <path d="M 75.5 74 Q 80 71 84.5 74" fill="none" />
          <line x1="47" y1="71" x2="54.5" y2="73" />
          <line x1="105.5" y1="73" x2="113" y2="71" />
        </g>
      );
    case 'horn_rimmed':
      return (
        <g stroke={ink} strokeLinejoin="round">
          <path d="M 52 67 H 76 V 79 Q 76 84 64 84 Q 52 84 52 79 Z" fill="rgba(255,255,255,0.2)" strokeWidth="2.8" />
          <path d="M 84 67 H 108 V 79 Q 108 84 96 84 Q 84 84 84 79 Z" fill="rgba(255,255,255,0.2)" strokeWidth="2.8" />
          <path d="M 51 67 H 77" strokeWidth="4.6" strokeLinecap="round" />
          <path d="M 83 67 H 109" strokeWidth="4.6" strokeLinecap="round" />
          <line x1="76" y1="70" x2="84" y2="70" strokeWidth="3.2" />
        </g>
      );
    case 'aviator':
      return (
        <g stroke={ink} strokeWidth="2.3" strokeLinejoin="round">
          <path d="M 53 68 H 76 Q 76 85 65 86 Q 52 85 53 68 Z" fill="rgba(45,95,138,0.25)" />
          <path d="M 84 68 H 107 Q 108 85 95 86 Q 84 85 84 68 Z" fill="rgba(45,95,138,0.25)" />
          <line x1="75" y1="68" x2="85" y2="68" strokeWidth="2.2" />
          <line x1="76" y1="72" x2="84" y2="72" strokeWidth="1.8" />
        </g>
      );
    case 'square_bold':
      return (
        <g stroke={ink} strokeWidth="3.6" strokeLinejoin="round">
          <rect x="52" y="65" width="24" height="17" rx="2" fill="rgba(255,255,255,0.16)" />
          <rect x="84" y="65" width="24" height="17" rx="2" fill="rgba(255,255,255,0.16)" />
          <line x1="76" y1="72" x2="84" y2="72" />
        </g>
      );
    case 'holo_lens':
      return (
        <g stroke={ink} strokeWidth="2.4" strokeLinejoin="round">
          <path
            d="M 48 67 L 112 67 L 110 80 L 84 82 L 80 77 L 76 82 L 50 80 Z"
            fill={accent}
            fillOpacity="0.32"
          />
          <line x1="54" y1="71" x2="106" y2="71" stroke="#E0FBF7" strokeWidth="1.8" strokeDasharray="10 4" />
        </g>
      );
    default:
      return null;
  }
}

export interface ModularAvatarSVGProps {
  dna: AvatarDNA;
  age: number;
  currentYear: number;
  character?: Pick<Character, 'age' | 'career' | 'education' | 'underworld' | 'dna' | 'stats' | 'memoryFlagIds'>;
  activeEra?: FutureEra;
  size?: number;
  className?: string;
  showFrame?: boolean;
  showLabel?: boolean;
  overrideOutfit?: OutfitCategory;
  overrideMood?: ExpressionMood;
  deceased?: boolean;
  hasEventDot?: boolean;
}

export function ModularAvatarSVG({
  dna,
  age,
  currentYear,
  character,
  activeEra,
  size = 96,
  className = '',
  showFrame = true,
  showLabel = false,
  overrideOutfit,
  overrideMood,
  deceased = false,
  hasEventDot = false,
}: ModularAvatarSVGProps) {
  const uid = useId().replace(/:/g, '');
  const { effectiveAge, effectiveStage } = resolveEffectiveAgeAndStage(age, activeEra);
  const resolved = resolveAvatarAppearance(dna, effectiveAge, currentYear);

  const outfit = resolveOutfit(
    character ?? {
      age,
      career: null,
      education: {
        currentLevel: age < 6 ? 'none' : age < 12 ? 'elementary' : age < 15 ? 'junior_high' : age < 18 ? 'high_school' : 'bachelor_s1',
        highestCompleted: age >= 18 ? 'high_school' : 'none',
        isEnrolled: age >= 6 && age <= 21,
        isNightClass: false,
        hasScholarship: false,
        yearsInCurrentLevel: 0,
        gpa: 3.2,
        certifications: [],
      },
      underworld: {
        isActive: false,
        mode: 'secret',
        heatLevel: 0,
        exposureRiskAnnual: 0,
        launderedPPU: 0,
        dirtyCashPPU: 0,
        yearsActive: 0,
        exitStrategyProgress: 0,
        isInPrison: false,
        prisonYearsRemaining: 0,
        hasCriminalRecord: false,
      },
      dna,
    },
    { currentYear, activeEra, overrideCategory: overrideOutfit },
  );

  const expression = resolveExpression(
    character?.stats ?? { health: 80, happiness: 72, stress: 20, stigma: 0 },
    {
      isInPrison: character?.underworld.isInPrison,
      hasSecret: (character?.memoryFlagIds.length ?? 0) > 0,
      overrideMood,
    },
  );

  const ink = '#3A2D28';
  const sig1 = dna.palette.primaryHex;
  const sig2 = dna.palette.secondaryHex;
  const paper = dna.palette.paperHex;

  const skin = SKIN_HEX[dna.skinTone];
  const eyeColor = EYE_HEX[dna.eyeColor];
  const hair = HAIR_HEX[resolved.displayHairColor];

  const facePath = getFacePath(dna.faceShape);
  const headScale =
    effectiveStage === 'toddler'
      ? 1.07
      : effectiveStage === 'child'
      ? 1.03
      : effectiveStage === 'senior'
      ? 0.98
      : 1;
  const headYOffset = effectiveStage === 'toddler' ? 7 : effectiveStage === 'child' ? 3 : 0;

  const showHijab = resolved.showHijab && effectiveStage !== 'toddler';
  const showHair = !showHijab;
  const hijabColor = sig1;
  const hijabAccent = sig2;

  const patternId = `riso-dots-${uid}`;
  const clipId = `riso-clip-${uid}`;

  return (
    <div
      className={`relative inline-flex shrink-0 flex-col items-center select-none ${className}`}
      style={{ width: size }}
    >
      <svg
        viewBox="0 0 160 176"
        width={size}
        height={Math.round(size * 1.1)}
        role="img"
        aria-label={`Avatar usia ${age} tahun, ${outfit.label}`}
        className={`block ${deceased ? 'grayscale contrast-125 opacity-80' : ''}`}
      >
        <defs>
          <pattern id={patternId} width="6" height="6" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.15" fill={sig2} fillOpacity="0.28" />
          </pattern>
          <clipPath id={clipId}>
            <rect x="6" y="6" width="148" height="164" rx="14" />
          </clipPath>
        </defs>

        {/* Latar kartu risograph */}
        {showFrame && (
          <>
            <rect x="10" y="10" width="146" height="162" rx="14" fill={ink} />
            <rect x="6" y="6" width="146" height="162" rx="14" fill={paper} stroke={ink} strokeWidth="3.5" />
          </>
        )}

        <g clipPath={showFrame ? `url(#${clipId})` : undefined}>
          {/* Aksen lingkaran duotone risograph di belakang kepala */}
          {showFrame && (
            <>
              <circle cx="92" cy="70" r="54" fill={sig2} fillOpacity="0.18" />
              <rect x="6" y="102" width="146" height="66" fill={`url(#${patternId})`} />
              <circle cx="62" cy="58" r="46" fill={sig1} fillOpacity="0.12" />
            </>
          )}

          {/* Bayangan offset duotone risograph (signature look) */}
          <g transform="translate(5, 4)" opacity="0.42">
            <path d="M 24 172 C 26 130, 50 118, 80 118 C 110 118, 134 130, 136 172 Z" fill={sig2} />
            <g transform={`translate(80, ${80 + headYOffset}) scale(${headScale}) translate(-80, -80)`}>
              <path d={facePath} fill={sig1} />
            </g>
          </g>

          {/* Bahu & Pakaian Profesi */}
          <g stroke={ink} strokeWidth="3.2" strokeLinejoin="round">
            <path
              d="M 22 174 C 24 134, 48 122, 80 122 C 112 122, 136 134, 138 174 Z"
              fill={outfit.baseColor}
            />

            {/* Tekstur garis tahanan / jersey atlet */}
            {outfit.hasStripes && (
              <g stroke={outfit.accentColor} strokeWidth="6" opacity="0.72">
                <line x1="24" y1="142" x2="136" y2="142" />
                <line x1="20" y1="158" x2="140" y2="158" />
              </g>
            )}

            {/* Payet klub malam */}
            {outfit.hasSequins && (
              <g fill={outfit.accentColor} stroke="none" opacity="0.85">
                <circle cx="52" cy="146" r="2.2" />
                <circle cx="66" cy="154" r="2.4" />
                <circle cx="94" cy="152" r="2.2" />
                <circle cx="108" cy="144" r="2.5" />
                <circle cx="80" cy="160" r="2.6" />
              </g>
            )}

            {/* Leher */}
            <path d="M 67 109 L 67 132 Q 80 140 93 132 L 93 109 Z" fill={skin.shade} />

            {/* Detail Kerah & Aksesoris Profesi */}
            {outfit.collarStyle === 'lapel' && (
              <>
                <path d="M 64 123 L 80 156 L 96 123 Z" fill={outfit.secondaryColor} />
                <path d="M 62 123 L 49 144 L 74 156 Z" fill={outfit.baseColor} />
                <path d="M 98 123 L 111 144 L 86 156 Z" fill={outfit.baseColor} />
              </>
            )}
            {outfit.collarStyle === 'uniform' && (
              <>
                <path d="M 64 123 L 80 137 L 96 123" fill="none" stroke={ink} strokeWidth="2.8" />
                <line x1="80" y1="137" x2="80" y2="174" stroke={ink} strokeWidth="2.4" />
              </>
            )}
            {outfit.collarStyle === 'turtleneck' && (
              <rect x="65" y="118" width="30" height="16" rx="5" fill={outfit.accentColor} />
            )}
            {outfit.collarStyle === 'vneck' && (
              <path d="M 62 123 L 80 148 L 98 123" fill={skin.base} stroke={ink} strokeWidth="2.8" />
            )}
            {outfit.collarStyle === 'halter' && (
              <>
                <path d="M 30 174 C 34 146, 52 134, 62 134 L 58 124 L 30 138 Z" fill={skin.base} stroke={ink} strokeWidth="2.6" />
                <path d="M 130 174 C 126 146, 108 134, 98 134 L 102 124 L 130 138 Z" fill={skin.base} stroke={ink} strokeWidth="2.6" />
              </>
            )}
            {outfit.collarStyle === 'zip' && (
              <>
                <path d="M 62 123 L 98 123 L 94 134 L 66 134 Z" fill={outfit.accentColor} />
                <line x1="80" y1="134" x2="80" y2="174" stroke={outfit.secondaryColor} strokeWidth="3.5" />
              </>
            )}
            {outfit.collarStyle === 'jumpsuit' && (
              <path d="M 52 134 Q 80 150 108 134" fill="none" stroke={outfit.accentColor} strokeWidth="5" strokeLinecap="round" />
            )}
            {outfit.collarStyle === 'polo' && (
              <path d="M 65 123 L 76 138 L 80 130 L 84 138 L 95 123" fill={outfit.accentColor} />
            )}

            {/* Dasi */}
            {outfit.hasTie && (
              <path
                d="M 76 131 L 84 131 L 82 139 L 86 164 L 80 170 L 74 164 L 78 139 Z"
                fill={outfit.accentColor}
                stroke={ink}
                strokeWidth="2.2"
              />
            )}

            {/* Epaulet (TNI/ASN/Pilot) */}
            {outfit.hasEpaulettes && (
              <>
                <rect x="36" y="126" width="22" height="7" rx="2" fill={outfit.secondaryColor} />
                <rect x="102" y="126" width="22" height="7" rx="2" fill={outfit.secondaryColor} />
              </>
            )}

            {/* Kalung */}
            {outfit.hasNecklace && (
              <path d="M 62 124 Q 80 144 98 124" fill="none" stroke={outfit.accentColor} strokeWidth="3.2" strokeDasharray="3 3" />
            )}

            {/* Stetoskop */}
            {outfit.hasStethoscope && (
              <g fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round">
                <path d="M 62 124 C 54 142, 58 158, 66 158" />
                <path d="M 98 124 C 106 142, 102 158, 96 158" />
                <circle cx="96" cy="158" r="5" fill="#DCEEF2" stroke={ink} strokeWidth="2.4" />
              </g>
            )}

            {/* Badge saku */}
            {outfit.badgeText && (
              <g>
                <rect x="96" y="143" width="24" height="13" rx="3" fill={outfit.accentColor} stroke={ink} strokeWidth="1.8" />
                <text
                  x="108"
                  y="152.5"
                  textAnchor="middle"
                  fontSize="7.2"
                  fontWeight="800"
                  fill="#FFFDF7"
                  stroke="none"
                >
                  {outfit.badgeText}
                </text>
              </g>
            )}
          </g>

          {/* Kepala & Rambut/Hijab */}
          <g transform={`translate(80, ${80 + headYOffset}) scale(${headScale}) translate(-80, -80)`}>
            {showHijab && renderHijabBack(dna.hijab, hijabColor, hijabAccent, ink)}
            {showHair && renderHairBack(resolved.displayHairStyle, hair.base, sig2, ink)}

            {/* Telinga (jika tanpa hijab) */}
            {!showHijab && renderEars(dna.earShape, skin.base, skin.shade, ink)}

            {/* Bentuk wajah dengan kontur tinta tebal */}
            <path d={facePath} fill={skin.base} stroke={ink} strokeWidth="3.2" strokeLinejoin="round" />

            {/* Shading pipi / rahang duotone */}
            <path
              d="M 52 94 C 60 110, 74 115, 84 115 C 97 114, 108 103, 111 86 C 108 108, 94 118, 79 117 C 64 116, 55 108, 52 94 Z"
              fill={skin.shade}
              opacity="0.65"
            />

            {/* Tali helm ojol */}
            {outfit.hasHelmetStrap && (
              <path d="M 50 92 Q 80 118 110 92" fill="none" stroke="#18181B" strokeWidth="3.6" strokeDasharray="6 3" />
            )}

            {/* Blush */}
            {(expression.showBlush || age < 60) && (
              <>
                <ellipse cx="58" cy="87" rx="7" ry="4" fill={skin.blush} opacity="0.75" />
                <ellipse cx="102" cy="87" rx="7" ry="4" fill={skin.blush} opacity="0.75" />
              </>
            )}

            {/* Kantung mata (stres / kurang sehat / lansia) */}
            {(expression.showUnderEyeBags || resolved.wrinkleLevel >= 0.4) && (
              <g fill="none" stroke={skin.shade} strokeWidth="1.9" strokeLinecap="round" opacity="0.85">
                <path d="M 60 82 Q 66 85 72 82" />
                <path d="M 88 82 Q 94 85 100 82" />
              </g>
            )}

            {/* Garis halus & kerutan penuaan (aktif 45+) */}
            {resolved.wrinkleLevel > 0 && (
              <g fill="none" stroke={ink} strokeLinecap="round" opacity={0.18 + resolved.wrinkleLevel * 0.42}>
                <path d="M 64 51 Q 80 48 96 51" strokeWidth="1.4" />
                {resolved.wrinkleLevel >= 0.25 && (
                  <path d="M 68 55 Q 80 53 92 55" strokeWidth="1.2" />
                )}
                {/* Crows feet */}
                <path d="M 53 72 L 57 74 M 53 76 L 57 75" strokeWidth="1.3" />
                <path d="M 107 72 L 103 74 M 107 76 L 103 75" strokeWidth="1.3" />
                {/* Nasolabial lines */}
                {resolved.wrinkleLevel >= 0.35 && (
                  <>
                    <path d="M 70 90 Q 64 96 63 103" strokeWidth="1.5" />
                    <path d="M 90 90 Q 96 96 97 103" strokeWidth="1.5" />
                  </>
                )}
              </g>
            )}

            {/* Ciri khas wajah */}
            {dna.facialFeatures.includes('freckles') && (
              <g fill={skin.shade} opacity="0.9">
                <circle cx="57" cy="85" r="1.3" /><circle cx="61" cy="88" r="1.1" /><circle cx="64" cy="84" r="1.2" />
                <circle cx="96" cy="84" r="1.2" /><circle cx="99" cy="88" r="1.1" /><circle cx="103" cy="85" r="1.3" />
              </g>
            )}
            {dna.facialFeatures.includes('mole_cheek') && (
              <circle cx="101" cy="91" r="2.1" fill={ink} />
            )}
            {dna.facialFeatures.includes('mole_lip') && (
              <circle cx="71" cy="96" r="1.7" fill={ink} />
            )}
            {dna.facialFeatures.includes('dimples') && (
              <g fill="none" stroke={skin.shade} strokeWidth="1.8" strokeLinecap="round">
                <path d="M 65 98 Q 63 101 65 103" />
                <path d="M 95 98 Q 97 101 95 103" />
              </g>
            )}
            {dna.facialFeatures.includes('scar_brow') && (
              <path d="M 98 54 L 94 66" stroke="#9B4D46" strokeWidth="2.2" strokeLinecap="round" />
            )}
            {dna.facialFeatures.includes('cleft_chin') && (
              <line x1="80" y1="110" x2="80" y2="115" stroke={skin.shade} strokeWidth="2.2" strokeLinecap="round" />
            )}

            {/* Rambut wajah */}
            {resolved.showFacialHair && renderFacialHair(dna.facialHair, hair.base, ink)}

            {/* Mata, alis, hidung, mulut */}
            {renderEyes(dna.eyeShape, eyeColor, ink, expression.eyeScaleY, expression.showSparkle)}
            {renderBrows(dna.browShape, hair.base, ink, expression.browLift, expression.browTilt)}
            {renderNose(dna.noseShape, skin.shade, ink)}
            {renderMouth(dna.mouthShape, ink, expression.mouthCurve, expression.openMouth)}

            {/* Hijab depan */}
            {showHijab && renderHijabFront(dna.hijab, hijabColor, hijabAccent, ink)}

            {/* Kacamata / Holo-Lens */}
            {resolved.showGlasses && renderGlasses(dna.glasses, ink, '#2EC4B6')}

            {/* Rambut depan */}
            {showHair &&
              renderHairFront(
                resolved.displayHairStyle,
                hair.base,
                hair.highlight,
                sig1,
                ink,
                resolved.grayCoverage,
              )}

            {/* Tetes keringat stres / sakit */}
            {expression.showSweatDrop && (
              <path
                d="M 108 50 C 113 58, 112 63, 108 63 C 104 63, 103 58, 108 50 Z"
                fill="#56B4D3"
                stroke={ink}
                strokeWidth="1.8"
              />
            )}
          </g>

          {/* Badge wafat */}
          {deceased && (
            <g>
              <path d="M 104 16 L 146 58" stroke={ink} strokeWidth="14" opacity="0.88" />
              <text
                x="126"
                y="34"
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="900"
                fill="#FFFDF7"
                transform="rotate(45 126 34)"
              >
                WAFAT
              </text>
            </g>
          )}
        </g>

        {/* Titik indikator event aktif */}
        {hasEventDot && (
          <circle cx="144" cy="18" r="10" fill="#C83E37" stroke="#FFFDF7" strokeWidth="3" />
        )}
      </svg>

      {showLabel && (
        <span className="mt-1 truncate max-w-full text-[10px] font-bold tracking-tight uppercase px-1.5 py-0.5 rounded border border-current/25 bg-[var(--paper-card)] text-[var(--ink)]">
          {outfit.label}
        </span>
      )}
    </div>
  );
}
