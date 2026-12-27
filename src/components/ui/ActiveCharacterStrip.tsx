import type { GameState } from '../../types/index.ts';
import { ModularAvatarSVG } from '../avatar/index.ts';

export interface ActiveCharacterStripProps {
  game: GameState;
  pendingEvents: Record<string, string>;
  onSelect: (characterId: string) => void;
  onAutoAll: () => void;
}

export function ActiveCharacterStrip({
  game,
  pendingEvents,
  onSelect,
  onAutoAll,
}: ActiveCharacterStripProps) {
  const activeEra = game.futureEras.find((e) => e.id === game.currentFutureEraId);
  const activeIds = game.dynasty.activeCharacterIds.slice(0, 4);
  const unactedCount = activeIds.filter((id) => {
    const c = game.characters[id];
    return c && c.isAlive && !c.actedThisYear;
  }).length;

  return (
    <section className="border-b-2 border-[var(--ink)] bg-[var(--paper-tint)] px-2.5 py-2 flex items-center gap-2">
      <div className="flex items-center gap-1.5 flex-1 min-w-0 overflow-x-auto no-scrollbar">
        {activeIds.map((id) => {
          const char = game.characters[id];
          if (!char) return null;
          const isFocused = game.dynasty.focusedCharacterId === id;
          const hasEvent = Boolean(pendingEvents[id]);
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              className={`relative flex flex-col items-center shrink-0 rounded-xl px-1 pt-1 pb-0.5 transition-all ${
                isFocused
                  ? 'bg-[var(--paper-card)] border-2 border-[var(--riso-accent)] shadow-[2px_2px_0_0_var(--ink)]'
                  : 'bg-transparent border-2 border-transparent opacity-80 hover:opacity-100'
              }`}
              aria-label={`Fokus ke ${char.firstName}, usia ${char.age}`}
            >
              <ModularAvatarSVG
                dna={char.dna}
                age={char.age}
                currentYear={game.currentYear}
                character={char}
                activeEra={activeEra}
                size={42}
                showFrame={false}
                deceased={!char.isAlive}
                hasEventDot={hasEvent}
              />
              <span className="mt-0.5 text-[9.5px] font-black leading-none text-[var(--ink)] max-w-[48px] truncate">
                {char.firstName}
              </span>
              <span className="text-[8.5px] font-bold text-[var(--ink-muted)] leading-tight">
                {char.age}th{char.actedThisYear ? ' ✓' : ''}
              </span>
            </button>
          );
        })}

        {/* Slot kosong (maks 4) */}
        {Array.from({ length: Math.max(0, 4 - activeIds.length) }).map((_, i) => (
          <div
            key={`empty-${i}`}
            className="w-[46px] h-[62px] shrink-0 rounded-xl border-2 border-dashed border-[var(--ink)]/30 flex items-center justify-center text-[9px] font-bold text-[var(--ink-muted)]"
            title="Slot Aktif kosong (promosikan di tab Keluarga)"
          >
            +{activeIds.length + i + 1}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onAutoAll}
        className="shrink-0 min-h-[48px] px-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-card)] text-[var(--ink)] riso-shadow-sm active:translate-x-[1px] active:translate-y-[1px] flex flex-col items-center justify-center leading-tight"
      >
        <span className="text-[9.5px] font-black uppercase tracking-tight">Otomatis</span>
        <span className="text-[8.5px] font-bold text-[var(--ink-muted)]">Tahun Ini</span>
        {unactedCount > 0 && (
          <span className="mt-0.5 text-[8.5px] font-black text-[var(--riso-accent)]">
            ({unactedCount})
          </span>
        )}
      </button>
    </section>
  );
}
