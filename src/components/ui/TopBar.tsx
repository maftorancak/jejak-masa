import type { Character, GameState } from '../../types/index.ts';
import { formatPPUAsCurrency } from '../../engine/index.ts';
import { getDecadeThemeForYear, type ThemeMode } from '../../utils/decadeTheme.ts';
import { resolveEffectiveAgeAndStage } from '../avatar/index.ts';

const STAGE_LABEL: Record<string, string> = {
  toddler: 'Balita',
  child: 'Anak',
  teen: 'Remaja',
  young_adult: 'Dewasa Muda',
  middle_adult: 'Dewasa Matang',
  senior: 'Lansia',
};

export interface TopBarProps {
  game: GameState;
  focused: Character;
  themeMode: ThemeMode;
  audioMuted: boolean;
  onCycleTheme: () => void;
  onToggleMute: () => void;
  onOpenSaveDrawer: () => void;
}

export function TopBar({
  game,
  focused,
  themeMode,
  audioMuted,
  onCycleTheme,
  onToggleMute,
  onOpenSaveDrawer,
}: TopBarProps) {
  const decade = getDecadeThemeForYear(game.currentYear);
  const activeEra = game.futureEras.find((e) => e.id === game.currentFutureEraId);
  const { effectiveStage } = resolveEffectiveAgeAndStage(focused.age, activeEra);

  const stats = [
    { key: 'SHT', val: focused.stats.health, color: 'bg-[#15803D] dark:bg-[#4ADE80]' },
    { key: 'BHG', val: focused.stats.happiness, color: 'bg-[#B45309] dark:bg-[#FBBF24]' },
    { key: 'CRD', val: focused.stats.smarts, color: 'bg-[#1D4ED8] dark:bg-[#60A5FA]' },
    { key: 'REP', val: focused.stats.reputation, color: 'bg-[#9F1239] dark:bg-[#FB7185]' },
  ];

  const themeIcon = themeMode === 'dark' ? '☾' : themeMode === 'light' ? '☀' : '◐';

  return (
    <header className="sticky top-0 z-30 border-b-[2.5px] border-[var(--ink)] bg-[var(--paper-card)]/95 backdrop-blur-sm px-3 pt-2 pb-2">
      {/* Baris atas: Tahun, Usia, Kontrol */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="font-editorial text-2xl font-black leading-none tracking-tight text-[var(--ink)]">
              {game.currentYear}
            </span>
            <span className="text-[11px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded border border-[var(--ink)] bg-[var(--paper-tint)] text-[var(--ink)]">
              {focused.age} th · {STAGE_LABEL[effectiveStage] ?? effectiveStage}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-bold text-[var(--ink-muted)] truncate">
            <span>{activeEra ? activeEra.name : decade.label}</span>
            {game.activeCrisisName && (
              <span className="text-[var(--riso-danger)] font-black uppercase">• KRISIS</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={audioMuted ? 'Aktifkan suara' : 'Bisukan suara'}
            title={audioMuted ? 'Suara mati' : 'Suara aktif'}
            className="w-9 h-9 rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-tint)] text-[var(--ink)] font-bold text-sm flex items-center justify-center riso-shadow-sm active:translate-x-[1px] active:translate-y-[1px]"
          >
            {audioMuted ? '🔇' : '🔊'}
          </button>
          <button
            type="button"
            onClick={onCycleTheme}
            aria-label="Ubah mode tema"
            title={`Tema: ${themeMode}`}
            className="w-9 h-9 rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-tint)] text-[var(--ink)] font-black text-base flex items-center justify-center riso-shadow-sm active:translate-x-[1px] active:translate-y-[1px]"
          >
            {themeIcon}
          </button>
          <button
            type="button"
            onClick={onOpenSaveDrawer}
            aria-label="Menu Simpan & Slot"
            title="Simpan / Slot / Ekspor"
            className="h-9 px-2 rounded-lg border-2 border-[var(--ink)] bg-[var(--riso-secondary)] text-[var(--riso-secondary-text)] font-black text-[10px] uppercase tracking-wider riso-shadow-sm active:translate-x-[1px] active:translate-y-[1px]"
          >
            Slot
          </button>
        </div>
      </div>

      {/* Baris tengah: Dompet Pribadi & Kas Keluarga */}
      <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10.5px]">
        <div className="rounded-md border border-[var(--ink)]/30 bg-[var(--paper-tint)] px-2 py-1 flex items-center justify-between gap-1">
          <span className="font-bold text-[var(--ink-muted)] uppercase">Dompet</span>
          <span className="font-black text-[var(--ink)] truncate">
            {formatPPUAsCurrency(focused.personalCashPPU, game.currency)}
          </span>
        </div>
        <div className="rounded-md border border-[var(--ink)]/30 bg-[var(--paper-tint)] px-2 py-1 flex items-center justify-between gap-1">
          <span className="font-bold text-[var(--ink-muted)] uppercase">Kas Kel.</span>
          <span className="font-black text-[var(--ink)] truncate">
            {formatPPUAsCurrency(game.dynasty.familyTreasuryPPU, game.currency)}
          </span>
        </div>
      </div>

      {/* Baris bawah: 4 stat mini */}
      <div className="mt-1.5 grid grid-cols-4 gap-1.5">
        {stats.map((s) => (
          <div key={s.key} className="flex flex-col gap-0.5">
            <div className="flex items-center justify-between text-[9.5px] font-extrabold leading-none text-[var(--ink-muted)]">
              <span>{s.key}</span>
              <span className="text-[var(--ink)]">{Math.round(s.val)}</span>
            </div>
            <div className="h-1.5 w-full rounded-full border border-[var(--ink)]/60 bg-[var(--paper)] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${s.color}`}
                style={{ width: `${Math.max(2, Math.min(100, s.val))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </header>
  );
}
