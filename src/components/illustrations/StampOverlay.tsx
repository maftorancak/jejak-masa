export type StampKind =
  | 'KRISIS'
  | 'LUCKY YEAR'
  | 'RAHASIA'
  | 'ECHO'
  | 'ERA BARU'
  | 'TERBONGKAR'
  | 'FIRE'
  | 'LUNAS';

export interface StampOverlayProps {
  label: StampKind | string;
  tone?: 'danger' | 'teal' | 'gold' | 'ink';
  rotateDeg?: number;
  size?: 'sm' | 'md';
  className?: string;
}

const TONE_MAP: Record<NonNullable<StampOverlayProps['tone']>, string> = {
  danger: 'text-[#B91C1C] border-[#B91C1C] bg-[#FEE2E2]/80 dark:text-[#FCA5A5] dark:border-[#F87171] dark:bg-[#7F1D1D]/55',
  teal: 'text-[#115E59] border-[#115E59] bg-[#CCFBF1]/80 dark:text-[#99F6E4] dark:border-[#5EEAD4] dark:bg-[#134E4A]/55',
  gold: 'text-[#92400E] border-[#B45309] bg-[#FEF3C7]/85 dark:text-[#FDE68A] dark:border-[#FBBF24] dark:bg-[#78350F]/55',
  ink: 'text-[var(--ink)] border-[var(--ink)] bg-[var(--paper-card)]/90',
};

function defaultTone(label: string): NonNullable<StampOverlayProps['tone']> {
  if (label === 'KRISIS' || label === 'TERBONGKAR') return 'danger';
  if (label === 'RAHASIA') return 'ink';
  if (label === 'LUCKY YEAR' || label === 'FIRE' || label === 'LUNAS') return 'gold';
  return 'teal';
}

export function StampOverlay({
  label,
  tone,
  rotateDeg = -7,
  size = 'sm',
  className = '',
}: StampOverlayProps) {
  const chosenTone = tone ?? defaultTone(label);
  const sizeClass =
    size === 'md'
      ? 'px-2.5 py-1 text-[11px] border-[2.5px] tracking-[0.14em]'
      : 'px-1.5 py-0.5 text-[9.5px] border-2 tracking-[0.12em]';

  return (
    <span
      className={`stamp-ink inline-flex items-center justify-center font-black uppercase rounded-sm select-none whitespace-nowrap ${sizeClass} ${TONE_MAP[chosenTone]} ${className}`}
      style={{ transform: `rotate(${rotateDeg}deg)` }}
    >
      {label}
    </span>
  );
}
