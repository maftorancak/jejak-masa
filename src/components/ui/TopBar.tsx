import type { Character, GameState } from '../../types/index.ts';
import { formatPPUAsCurrency } from '../../engine/index.ts';
import { ModularAvatarSVG, resolveEffectiveAgeAndStage } from '../avatar/index.ts';

const STAGE_LABEL: Record<string, string> = {
  toddler: 'Balita',
  child: 'Anak',
  teen: 'Remaja',
  young_adult: 'Dewasa Muda',
  middle_adult: 'Dewasa Matang',
  senior: 'Lansia',
};

export function stageLabel(game: GameState, c: Character): string {
  if (c.age === 0) return 'Baru lahir';
  const era = game.futureEras.find((e) => e.id === game.currentFutureEraId);
  const { effectiveStage } = resolveEffectiveAgeAndStage(c.age, era);
  return STAGE_LABEL[effectiveStage] ?? effectiveStage;
}

export interface TopBarProps {
  game: GameState;
  focused: Character;
  onHome: () => void;
  onOpenAssets: () => void;
  onOpenMenu: () => void;
}

export function TopBar({ game, focused, onHome, onOpenAssets, onOpenMenu }: TopBarProps) {
  const stats = [
    ['Kesehatan', focused.stats.health],
    ['Bahagia', focused.stats.happiness],
    ['Pintar', focused.stats.smarts],
    ['Sosial', focused.stats.reputation],
  ] as const;

  return (
    <header className="shrink-0 bg-[var(--surface)] px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onHome} aria-label="Kembali ke Cerita"
          className="flex h-[52px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--warm-border)] bg-[var(--warm-track)]">
          <ModularAvatarSVG dna={focused.dna} age={focused.age} currentYear={game.currentYear} size={52} />
        </button>
        <div className="min-w-0 flex-1">
          <button type="button" onClick={onHome} className="block w-full text-left">
            <h1 className="truncate font-editorial text-[18px] font-black leading-tight">{focused.firstName} {focused.lastName}</h1>
            <p className="truncate text-[12px] text-[var(--warm-muted)]">
              {stageLabel(game, focused)} · {game.currentYear} · {focused.originCity ?? focused.country}
            </p>
          </button>
          <button type="button" onClick={onOpenAssets} aria-label="Uang, buka Aset"
            className="max-w-full truncate py-0.5 text-[13px] font-extrabold text-[var(--money)]">
            {formatPPUAsCurrency(focused.personalCashPPU, game.currency)} ›
          </button>
        </div>
        <button type="button" onClick={onOpenMenu} aria-label="Menu"
          className="h-10 w-10 shrink-0 rounded-full border border-[var(--warm-border)] text-lg font-black active:scale-95">
          ☰
        </button>
      </div>

      <div className="mt-2.5 grid grid-cols-4 gap-2.5">
        {stats.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <div className="flex items-baseline justify-between gap-0.5 text-[10.5px] leading-none">
              <span className="truncate text-[var(--warm-muted)]">{label}</span>
              <b>{Math.round(value)}</b>
            </div>
            <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}
              className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--warm-track)]">
              <div className="h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: value < 25 ? 'var(--bar-low)' : 'var(--bar)' }} />
            </div>
          </div>
        ))}
      </div>
    </header>
  );
}
