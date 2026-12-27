import { useId } from 'react';
import type { NewsIllustrationCategory } from '../../data/index.ts';

export type IllustrationKind =
  | NewsIllustrationCategory
  | 'romance'
  | 'family'
  | 'underworld'
  | 'legacy'
  | 'education'
  | 'future';

export interface HeaderEventSVGProps {
  category: IllustrationKind;
  className?: string;
  height?: number;
}

export function HeaderEventSVG({ category, className = '', height = 104 }: HeaderEventSVGProps) {
  const uid = useId().replace(/:/g, '');
  const dotsId = `hdr-dots-${uid}`;

  const renderScene = () => {
    switch (category) {
      case 'crisis':
        return (
          <g>
            {/* Grafik jatuh tajam & retakan */}
            <path d="M 18 28 L 76 48 L 116 34 L 166 74 L 208 58 L 266 94" fill="none" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M 22 32 L 80 52 L 120 38 L 170 78 L 212 62 L 270 98" fill="none" stroke="var(--riso-accent)" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
            <polygon points="248,96 276,98 266,72" fill="var(--riso-accent)" stroke="var(--ink)" strokeWidth="2.8" />
            <path d="M 148 16 L 162 46 L 152 48 L 166 80 L 146 56 L 154 52 Z" fill="var(--riso-accent)" stroke="var(--ink)" strokeWidth="2" />
            <circle cx="52" cy="78" r="18" fill="var(--riso-secondary)" fillOpacity="0.35" stroke="var(--ink)" strokeWidth="2.5" />
            <text x="52" y="85" textAnchor="middle" fontSize="18" fontWeight="900" fill="var(--ink)">!</text>
          </g>
        );
      case 'economy':
        return (
          <g>
            <g transform="translate(8,4)" opacity="0.35">
              <rect x="34" y="64" width="26" height="34" fill="var(--riso-secondary)" />
              <rect x="74" y="48" width="26" height="50" fill="var(--riso-accent)" />
              <rect x="114" y="34" width="26" height="64" fill="var(--riso-secondary)" />
            </g>
            <rect x="34" y="64" width="26" height="34" fill="var(--riso-secondary)" stroke="var(--ink)" strokeWidth="2.8" />
            <rect x="74" y="48" width="26" height="50" fill="var(--paper-card)" stroke="var(--ink)" strokeWidth="2.8" />
            <rect x="114" y="34" width="26" height="64" fill="var(--riso-accent)" stroke="var(--ink)" strokeWidth="2.8" />
            <circle cx="206" cy="54" r="24" fill="var(--riso-accent)" stroke="var(--ink)" strokeWidth="3" />
            <circle cx="228" cy="64" r="22" fill="var(--paper-card)" stroke="var(--ink)" strokeWidth="3" />
            <text x="228" y="71" textAnchor="middle" fontSize="16" fontWeight="900" fill="var(--ink)">Rp</text>
            <path d="M 32 54 L 128 20" stroke="var(--ink)" strokeWidth="3" strokeDasharray="6 4" />
          </g>
        );
      case 'tradition_jawa':
        return (
          <g>
            {/* Siluet Gunungan Wayang & Joglo */}
            <path d="M 150 12 C 176 42, 198 66, 186 98 L 114 98 C 102 66, 124 42, 150 12 Z" fill="var(--riso-accent)" stroke="var(--ink)" strokeWidth="3" />
            <path d="M 150 28 C 166 50, 178 68, 170 98 L 130 98 C 122 68, 134 50, 150 28 Z" fill="var(--paper-card)" stroke="var(--ink)" strokeWidth="2.2" />
            <path d="M 150 42 L 150 96 M 136 74 Q 150 64 164 74" stroke="var(--ink)" strokeWidth="2.2" fill="none" />
            {/* Atap Joglo */}
            <path d="M 28 98 L 28 74 L 64 46 L 100 74 L 100 98 Z" fill="var(--riso-secondary)" stroke="var(--ink)" strokeWidth="2.8" />
            <path d="M 200 98 L 200 76 L 236 48 L 272 76 L 272 98 Z" fill="var(--riso-secondary)" stroke="var(--ink)" strokeWidth="2.8" />
            <circle cx="62" cy="30" r="14" fill="var(--riso-accent)" fillOpacity="0.45" />
          </g>
        );
      case 'tradition_bali':
        return (
          <g>
            {/* Candi Bentar */}
            <path d="M 88 98 L 88 70 L 104 54 L 98 54 L 114 36 L 108 36 L 128 18 L 128 98 Z" fill="var(--riso-accent)" stroke="var(--ink)" strokeWidth="2.8" strokeLinejoin="round" />
            <path d="M 212 98 L 212 70 L 196 54 L 202 54 L 186 36 L 192 36 L 172 18 L 172 98 Z" fill="var(--riso-accent)" stroke="var(--ink)" strokeWidth="2.8" strokeLinejoin="round" />
            {/* Matahari / Penjor */}
            <circle cx="150" cy="48" r="16" fill="var(--riso-secondary)" fillOpacity="0.55" stroke="var(--ink)" strokeWidth="2.5" />
            <path d="M 46 98 Q 48 36 74 22" fill="none" stroke="var(--ink)" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 254 98 Q 252 36 226 22" fill="none" stroke="var(--ink)" strokeWidth="3.5" strokeLinecap="round" />
            <rect x="64" y="92" width="172" height="6" fill="var(--ink)" />
          </g>
        );
      case 'tech':
      case 'future':
        return (
          <g>
            {/* Grid sirkuit & satelit / orbit */}
            <ellipse cx="150" cy="54" rx="108" ry="26" fill="none" stroke="var(--riso-secondary)" strokeWidth="3" transform="rotate(-8 150 54)" />
            <circle cx="150" cy="54" r="28" fill="var(--riso-accent)" fillOpacity="0.88" stroke="var(--ink)" strokeWidth="3" />
            <path d="M 136 54 L 146 44 L 154 64 L 164 54" fill="none" stroke="var(--paper-card)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="28" y="34" width="38" height="38" rx="6" fill="var(--paper-card)" stroke="var(--ink)" strokeWidth="2.8" />
            <circle cx="47" cy="53" r="8" fill="var(--riso-secondary)" stroke="var(--ink)" strokeWidth="2" />
            <circle cx="242" cy="36" r="10" fill="var(--riso-secondary)" stroke="var(--ink)" strokeWidth="2.6" />
            <line x1="66" y1="53" x2="122" y2="53" stroke="var(--ink)" strokeWidth="2.5" strokeDasharray="5 4" />
            <line x1="178" y1="53" x2="232" y2="40" stroke="var(--ink)" strokeWidth="2.5" strokeDasharray="5 4" />
          </g>
        );
      case 'politics':
        return (
          <g>
            <path d="M 48 98 L 48 56 L 150 18 L 252 56 L 252 98 Z" fill="var(--paper-card)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
            <rect x="70" y="56" width="18" height="42" fill="var(--riso-secondary)" stroke="var(--ink)" strokeWidth="2.4" />
            <rect x="112" y="56" width="18" height="42" fill="var(--riso-secondary)" stroke="var(--ink)" strokeWidth="2.4" />
            <rect x="170" y="56" width="18" height="42" fill="var(--riso-secondary)" stroke="var(--ink)" strokeWidth="2.4" />
            <rect x="212" y="56" width="18" height="42" fill="var(--riso-secondary)" stroke="var(--ink)" strokeWidth="2.4" />
            <circle cx="150" cy="40" r="10" fill="var(--riso-accent)" stroke="var(--ink)" strokeWidth="2.4" />
            <path d="M 40 98 H 260" stroke="var(--ink)" strokeWidth="5" />
          </g>
        );
      case 'health':
        return (
          <g>
            <circle cx="150" cy="54" r="36" fill="var(--riso-secondary)" fillOpacity="0.32" stroke="var(--ink)" strokeWidth="3" />
            <path d="M 138 28 H 162 V 42 H 176 V 66 H 162 V 80 H 138 V 66 H 124 V 42 H 138 Z" fill="var(--riso-accent)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
            <path d="M 18 60 H 78 L 90 36 L 106 82 L 118 60 H 124" fill="none" stroke="var(--ink)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M 176 60 H 204 L 216 42 L 228 76 L 240 60 H 282" fill="none" stroke="var(--ink)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      case 'environment':
        return (
          <g>
            <path d="M 12 98 Q 84 44 150 76 Q 216 44 288 98 Z" fill="var(--riso-secondary)" stroke="var(--ink)" strokeWidth="3" />
            <circle cx="222" cy="36" r="18" fill="var(--riso-accent)" stroke="var(--ink)" strokeWidth="2.8" />
            <path d="M 88 94 V 52" stroke="var(--ink)" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="88" cy="40" r="22" fill="var(--paper-card)" stroke="var(--ink)" strokeWidth="3" />
            <path d="M 76 42 Q 88 26 100 42 Q 88 54 76 42 Z" fill="var(--riso-secondary)" />
          </g>
        );
      case 'romance':
        return (
          <g>
            <circle cx="116" cy="54" r="32" fill="var(--riso-accent)" fillOpacity="0.28" />
            <path d="M 150 86 C 110 62, 102 34, 126 26 C 138 22, 146 30, 150 38 C 154 30, 162 22, 174 26 C 198 34, 190 62, 150 86 Z" fill="var(--riso-accent)" stroke="var(--ink)" strokeWidth="3.2" strokeLinejoin="round" />
            <path d="M 82 62 C 62 48, 60 32, 74 28 C 80 26, 84 32, 86 35 C 88 32, 92 26, 98 28 C 112 32, 104 50, 82 62 Z" fill="var(--paper-card)" stroke="var(--ink)" strokeWidth="2.6" />
          </g>
        );
      case 'underworld':
        return (
          <g>
            <rect x="0" y="0" width="300" height="108" fill="var(--ink)" />
            <circle cx="150" cy="54" r="36" fill="var(--riso-accent)" opacity="0.9" />
            {/* Topi fedora / topeng siluet */}
            <path d="M 96 62 H 204 L 188 54 L 178 26 H 122 L 112 54 Z" fill="#231D1A" stroke="#FFFDF7" strokeWidth="2.8" strokeLinejoin="round" />
            <line x1="116" y1="48" x2="184" y2="48" stroke="var(--riso-accent)" strokeWidth="5" />
            <circle cx="132" cy="76" r="5" fill="#FFFDF7" />
            <circle cx="168" cy="76" r="5" fill="#FFFDF7" />
          </g>
        );
      case 'legacy':
      case 'family':
        return (
          <g>
            <rect x="92" y="28" width="116" height="68" rx="4" fill="var(--paper-card)" stroke="var(--ink)" strokeWidth="3" />
            <circle cx="130" cy="56" r="14" fill="var(--riso-accent)" stroke="var(--ink)" strokeWidth="2.6" />
            <circle cx="170" cy="56" r="14" fill="var(--riso-secondary)" stroke="var(--ink)" strokeWidth="2.6" />
            <path d="M 110 92 C 112 72, 148 72, 150 92" fill="var(--riso-accent)" stroke="var(--ink)" strokeWidth="2.5" />
            <path d="M 150 92 C 152 72, 188 72, 190 92" fill="var(--riso-secondary)" stroke="var(--ink)" strokeWidth="2.5" />
            <path d="M 56 36 L 78 20 L 78 52 Z" fill="var(--riso-secondary)" stroke="var(--ink)" strokeWidth="2.5" />
            <path d="M 244 36 L 222 20 L 222 52 Z" fill="var(--riso-accent)" stroke="var(--ink)" strokeWidth="2.5" />
          </g>
        );
      case 'education':
        return (
          <g>
            <path d="M 60 44 L 150 18 L 240 44 L 150 70 Z" fill="var(--ink)" stroke="var(--ink)" strokeWidth="2.5" />
            <path d="M 102 56 V 82 Q 150 98 198 82 V 56" fill="var(--riso-secondary)" stroke="var(--ink)" strokeWidth="2.8" />
            <line x1="224" y1="48" x2="224" y2="86" stroke="var(--riso-accent)" strokeWidth="4" strokeLinecap="round" />
            <circle cx="224" cy="88" r="5" fill="var(--riso-accent)" stroke="var(--ink)" strokeWidth="2" />
          </g>
        );
      default: // world / culture
        return (
          <g>
            <circle cx="150" cy="54" r="38" fill="var(--riso-secondary)" stroke="var(--ink)" strokeWidth="3.2" />
            <ellipse cx="150" cy="54" rx="18" ry="38" fill="none" stroke="var(--paper-card)" strokeWidth="2.4" />
            <line x1="112" y1="54" x2="188" y2="54" stroke="var(--paper-card)" strokeWidth="2.4" />
            <path d="M 122 36 Q 150 44 178 36 M 122 72 Q 150 64 178 72" fill="none" stroke="var(--paper-card)" strokeWidth="2.2" />
            <circle cx="62" cy="40" r="14" fill="var(--riso-accent)" fillOpacity="0.7" stroke="var(--ink)" strokeWidth="2.4" />
            <circle cx="240" cy="70" r="12" fill="var(--riso-accent)" fillOpacity="0.5" stroke="var(--ink)" strokeWidth="2.4" />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 300 108"
      width="100%"
      height={height}
      preserveAspectRatio="xMidYMid slice"
      className={`block rounded-lg border-[2.5px] border-[var(--ink)] bg-[var(--paper-tint)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <pattern id={dotsId} width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" fill="var(--ink)" fillOpacity="0.12" />
        </pattern>
      </defs>
      <rect width="300" height="108" fill={`url(#${dotsId})`} />
      {renderScene()}
    </svg>
  );
}
