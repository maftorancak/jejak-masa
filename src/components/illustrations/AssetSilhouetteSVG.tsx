export interface AssetSilhouetteSVGProps {
  assetId: string;
  assetClass?: string;
  year?: number;
  size?: number;
  className?: string;
}

export function AssetSilhouetteSVG({
  assetId,
  assetClass,
  year = 2000,
  size = 64,
  className = '',
}: AssetSilhouetteSVGProps) {
  const id = assetId.toLowerCase();

  const renderShape = () => {
    // Kendaraan
    if (id.includes('onthel')) {
      return (
        <g stroke="var(--ink)" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="22" cy="48" r="11" fill="var(--paper-card)" />
          <circle cx="62" cy="48" r="11" fill="var(--paper-card)" />
          <path d="M 22 48 L 36 32 L 54 32 L 62 48 M 36 32 L 42 48 L 22 48 M 54 32 L 50 22 H 58 M 32 28 H 40" stroke="var(--riso-accent)" />
        </g>
      );
    }
    if (id.includes('vespa') || id.includes('bebek')) {
      return (
        <g stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round">
          <circle cx="24" cy="49" r="9" fill="var(--paper-card)" />
          <circle cx="60" cy="49" r="9" fill="var(--paper-card)" />
          <path d="M 18 46 Q 22 30 40 34 L 54 32 L 56 22 L 48 22" fill="var(--riso-accent)" />
          <rect x="24" y="31" width="18" height="6" rx="2" fill="var(--ink)" />
        </g>
      );
    }
    if (id.includes('evtol')) {
      return (
        <g stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round">
          <ellipse cx="42" cy="40" rx="22" ry="9" fill="var(--riso-secondary)" />
          <path d="M 12 28 H 30 M 54 28 H 72 M 21 28 V 36 M 63 28 V 36" strokeWidth="3" strokeLinecap="round" />
          <path d="M 32 36 Q 42 30 52 36 Z" fill="var(--paper-card)" />
          <circle cx="42" cy="52" r="3" fill="var(--riso-accent)" />
        </g>
      );
    }
    if (id.includes('ev_modern') || id.includes('sedan') || id.includes('suv') || id.includes('sport') || id.includes('veh_')) {
      const isSport = id.includes('sport');
      const isSuv = id.includes('suv');
      return (
        <g stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round">
          <path
            d={
              isSport
                ? 'M 10 46 L 18 36 L 36 28 L 54 28 L 68 38 L 74 46 Z'
                : isSuv
                ? 'M 12 46 L 14 26 H 52 L 62 34 L 72 37 V 46 Z'
                : 'M 12 46 L 18 35 L 28 28 H 50 L 60 36 L 72 39 V 46 Z'
            }
            fill={id.includes('ev_') ? 'var(--riso-secondary)' : 'var(--riso-accent)'}
          />
          <circle cx="24" cy="48" r="7.5" fill="var(--paper-card)" />
          <circle cx="60" cy="48" r="7.5" fill="var(--paper-card)" />
          <circle cx="24" cy="48" r="3" fill="var(--ink)" />
          <circle cx="60" cy="48" r="3" fill="var(--ink)" />
          {id.includes('ev_') && <path d="M 42 32 L 38 39 H 44 L 40 44" fill="none" stroke="#FFFDF7" strokeWidth="2" />}
        </g>
      );
    }

    // Properti sesuai era / tipe
    if (id.includes('pod') || id.includes('maritim') || (year >= 2035 && assetClass === 'property')) {
      return (
        <g stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round">
          <path d="M 10 50 Q 26 44 42 50 Q 58 56 74 50" fill="none" stroke="var(--riso-secondary)" strokeWidth="3.5" />
          <path d="M 20 48 C 20 22, 64 22, 64 48 Z" fill="var(--paper-card)" />
          <ellipse cx="42" cy="36" rx="12" ry="6" fill="var(--riso-secondary)" />
          <line x1="42" y1="18" x2="42" y2="26" />
        </g>
      );
    }
    if (id.includes('apartemen') || id.includes('aprt')) {
      return (
        <g stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round">
          <rect x="24" y="10" width="36" height="46" fill="var(--riso-secondary)" />
          {[18, 28, 38, 48].map((y) => (
            <g key={y} fill="var(--paper-card)" strokeWidth="1.6">
              <rect x="30" y={y} width="6" height="5" />
              <rect x="39" y={y} width="6" height="5" />
              <rect x="48" y={y} width="6" height="5" />
            </g>
          ))}
        </g>
      );
    }
    if (id.includes('villa') || id.includes('ubud') || id.includes('homestay')) {
      return (
        <g stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round">
          <path d="M 14 34 L 42 14 L 70 34 Z" fill="var(--riso-accent)" />
          <rect x="20" y="34" width="44" height="22" fill="var(--paper-card)" />
          <rect x="36" y="42" width="12" height="14" fill="var(--riso-secondary)" />
          <path d="M 64 56 V 32 M 64 32 Q 72 24 76 34" fill="none" stroke="var(--riso-secondary)" strokeWidth="2.5" />
        </g>
      );
    }
    if (id.includes('sawah') || id.includes('sawh')) {
      return (
        <g stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round">
          <rect x="10" y="38" width="64" height="18" fill="var(--riso-secondary)" />
          <path d="M 12 46 Q 42 40 72 46 M 12 52 Q 42 48 72 52" fill="none" stroke="var(--paper-card)" strokeWidth="2" />
          <circle cx="60" cy="22" r="9" fill="var(--riso-accent)" />
          <path d="M 16 38 L 28 24 L 40 38 Z" fill="var(--paper-card)" />
        </g>
      );
    }
    if (id.includes('ruko')) {
      return (
        <g stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round">
          <rect x="16" y="18" width="52" height="38" fill="var(--paper-card)" />
          <rect x="14" y="14" width="56" height="6" fill="var(--riso-accent)" />
          <rect x="22" y="25" width="14" height="10" fill="var(--riso-secondary)" />
          <rect x="48" y="25" width="14" height="10" fill="var(--riso-secondary)" />
          <rect x="22" y="42" width="40" height="14" fill="var(--riso-accent)" fillOpacity="0.35" />
        </g>
      );
    }
    if (id.includes('mewah') || id.includes('mnsn')) {
      return (
        <g stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round">
          <path d="M 10 34 L 42 12 L 74 34 Z" fill="var(--riso-accent)" />
          <rect x="14" y="34" width="56" height="22" fill="var(--paper-card)" />
          <line x1="26" y1="34" x2="26" y2="56" strokeWidth="3" />
          <line x1="58" y1="34" x2="58" y2="56" strokeWidth="3" />
          <path d="M 36 56 V 42 Q 42 36 48 42 V 56 Z" fill="var(--riso-secondary)" />
        </g>
      );
    }
    if (id.includes('kost') || id.includes('rmh') || assetClass === 'property') {
      return (
        <g stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round">
          <path d="M 14 34 L 42 15 L 70 34 Z" fill="var(--riso-accent)" />
          <rect x="18" y="34" width="48" height="22" fill="var(--paper-card)" />
          <rect x="24" y="41" width="9" height="15" fill="var(--riso-secondary)" />
          <rect x="38" y="41" width="9" height="15" fill="var(--riso-secondary)" />
          <rect x="52" y="41" width="9" height="15" fill="var(--riso-secondary)" />
        </g>
      );
    }

    // Default / Pusaka / Pasar
    return (
      <g stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round">
        <rect x="18" y="18" width="48" height="36" rx="4" fill="var(--paper-card)" />
        <path d="M 24 44 L 36 32 L 46 38 L 60 24" fill="none" stroke="var(--riso-accent)" strokeWidth="3.2" strokeLinecap="round" />
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 84 64"
      width={size}
      height={Math.round(size * 0.76)}
      className={`shrink-0 rounded-md border-2 border-[var(--ink)] bg-[var(--paper-tint)] ${className}`}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="78" height="58" rx="4" fill="var(--riso-secondary)" fillOpacity="0.1" />
      {renderShape()}
    </svg>
  );
}
