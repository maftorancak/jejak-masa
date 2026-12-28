import { rp } from '../../store/rp.ts';
import type { Character, GameState } from '../../types/index.ts';
import { getNewsForYear } from '../../data/index.ts';
import { getEventById, QUICK_ACTIONS, type GameUIMeta } from '../../store/uiHelpers.ts';
import { ModularAvatarSVG, resolveExpression } from '../avatar/index.ts';
import { HeaderEventSVG, StampOverlay, type IllustrationKind } from '../illustrations/index.ts';

export interface TabYearProps {
  game: GameState;
  focused: Character;
  uiMeta: GameUIMeta;
  onResolveEvent: (characterId: string, optionId: string) => void;
  onDismissOutcome: (characterId: string) => void;
  onQuickAction: (characterId: string, actionId: string) => void;
  onFocusCharacter: (characterId: string) => void;
  onAutoPilotOne: (characterId: string) => void;
  onAdvanceYear: (years?: number) => void;
  onAddSecretTest: (characterId: string) => void;
}

export function TabYear({
  game,
  focused,
  uiMeta,
  onResolveEvent,
  onDismissOutcome,
  onQuickAction,
  onFocusCharacter,
  onAutoPilotOne,
  onAdvanceYear,
  onAddSecretTest,
}: TabYearProps) {
  const activeEra = game.futureEras.find((e) => e.id === game.currentFutureEraId);
  const news = getNewsForYear(game.currentYear);
  const illustrationCat: IllustrationKind = activeEra
    ? game.activeCrisisName
      ? 'crisis'
      : 'future'
    : news?.illustrationCategory ?? (game.activeCrisisName ? 'crisis' : 'world');

  const echoesThisYear = game.lifeLog.filter(
    (entry) =>
      entry.year >= game.currentYear - 1 &&
      (entry.severity === 'echo' || entry.severity === 'secret' || entry.severity === 'crisis'),
  );

  const activeEvent = getEventById(uiMeta.pendingEvents[focused.id]);
  const recentOutcome = uiMeta.recentOutcomes[focused.id];
  const quickUsed = new Set(uiMeta.quickActionsUsed[focused.id] ?? []);
  const expr = resolveExpression(focused.stats, {
    isInPrison: focused.underworld.isInPrison,
    hasSecret: focused.memoryFlagIds.length > 0,
  });

  // Smart Inbox: karakter aktif lain yang punya event / belum bertindak
  const otherInbox = game.dynasty.activeCharacterIds
    .filter((id) => id !== focused.id)
    .map((id) => game.characters[id])
    .filter((c): c is Character => Boolean(c && c.isAlive && (uiMeta.pendingEvents[c.id] || !c.actedThisYear)));

  const eraIsNew = activeEra && activeEra.startYear === game.currentYear;

  return (
    <div className="space-y-4 pb-6">
      {/* Kartu Hero Karakter Fokus */}
      <section className="riso-card rounded-2xl p-3.5 animate-card-in flex items-center gap-3 halftone-card">
        <ModularAvatarSVG
          dna={focused.dna}
          age={focused.age}
          currentYear={game.currentYear}
          character={focused}
          activeEra={activeEra}
          size={82}
          showLabel
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h2 className="font-editorial text-lg font-black leading-tight text-[var(--ink)] truncate">
              {focused.firstName} {focused.lastName}
            </h2>
            {focused.underworld.isActive && (
              <StampOverlay label={focused.underworld.mode === 'secret' ? 'RAHASIA' : '18+'} tone="ink" rotateDeg={-3} />
            )}
          </div>
          <p className="text-xs font-bold text-[var(--ink-muted)] mt-0.5 truncate">
            {focused.underworld.isInPrison
              ? `Tahanan (${focused.underworld.prisonYearsRemaining} th tersisa)`
              : focused.career
              ? `${focused.career.title} (Lv ${focused.career.level})`
              : focused.education.isEnrolled
              ? `Pelajar / Mahasiswa`
              : 'Mencari Arah'}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-black">
            <span className="px-2 py-0.5 rounded-full border border-[var(--ink)] bg-[var(--paper-tint)] text-[var(--ink)]">
              Mood: {expr.label}
            </span>
            <span className="px-2 py-0.5 rounded-full border border-[var(--ink)] bg-[var(--paper-tint)] text-[var(--ink)]">
              Gen {focused.generation}
            </span>
            {focused.stats.stigma > 0 && (
              <span className="px-2 py-0.5 rounded-full border border-[var(--riso-danger)] text-[var(--riso-danger)] bg-[var(--paper-card)]">
                Stigma {Math.round(focused.stats.stigma)}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* CARD STACK 1: Berita Tahun Ini */}
      <article className="riso-card rounded-2xl p-3.5 animate-card-in space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--riso-accent)]">
              Edisi {game.currentYear}
            </span>
            {news?.economyTag && (
              <span className="text-[9.5px] font-extrabold uppercase px-1.5 py-0.5 rounded border border-[var(--ink)]/30 bg-[var(--paper-tint)] text-[var(--ink-muted)]">
                {news.economyTag.replace('_', ' ')}
              </span>
            )}
          </div>
          <div className="flex gap-1.5">
            {game.activeCrisisName && <StampOverlay label="KRISIS" tone="danger" rotateDeg={-6} />}
            {eraIsNew && <StampOverlay label="ERA BARU" tone="teal" rotateDeg={5} />}
            {!game.activeCrisisName && uiMeta.luckyYear && (
              <StampOverlay label="LUCKY YEAR" tone="gold" rotateDeg={-4} />
            )}
          </div>
        </div>

        <HeaderEventSVG category={illustrationCat} height={96} />

        <div>
          <h3 className="font-editorial text-base font-black leading-snug text-[var(--ink)]">
            {news ? news.indonesiaHeadline : game.currentHeadline}
          </h3>
          {news ? (
            <div className="mt-2 space-y-1 text-xs font-medium text-[var(--ink-muted)] leading-relaxed">
              <p><strong className="text-[var(--ink)]">Regional:</strong> {news.regionalNote}</p>
              <p><strong className="text-[var(--ink)]">Dunia:</strong> {news.worldHeadline}</p>
              <p className="italic text-[11px]">✦ {news.culturalEvent}</p>
            </div>
          ) : (
            activeEra && (
              <p className="mt-1.5 text-xs font-medium text-[var(--ink-muted)] leading-relaxed">
                {activeEra.tagline} · Harapan hidup{' '}
                <strong className="text-[var(--ink)]">
                  {activeEra.lifeExpectancyDelta >= 0 ? '+' : ''}
                  {activeEra.lifeExpectancyDelta} th
                </strong>
                .
              </p>
            )
          )}
        </div>
      </article>

      {/* CARD STACK 2: Echoes & Rahasia Terbongkar */}
      {echoesThisYear.length > 0 && (
        <section className="riso-card rounded-2xl p-3.5 animate-card-in space-y-2 border-[var(--riso-secondary)]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wider text-[var(--ink)]">
              Gema & Catatan Penting
            </h3>
            <StampOverlay label="ECHO" tone="teal" rotateDeg={4} />
          </div>
          {echoesThisYear.slice(0, 3).map((entry) => (
            <div
              key={entry.id}
              className="rounded-xl border-2 border-[var(--ink)]/30 bg-[var(--paper-tint)] p-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-black text-[var(--ink)]">{entry.title}</span>
                {entry.severity === 'secret' && <StampOverlay label="TERBONGKAR" tone="danger" rotateDeg={-3} />}
              </div>
              <p className="mt-1 text-[var(--ink-muted)] leading-snug">{entry.detail}</p>
            </div>
          ))}
        </section>
      )}

      {/* CARD STACK 3: Event Aktif Bercabang */}
      {activeEvent ? (
        <section className="riso-card rounded-2xl p-3.5 animate-card-in space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[var(--riso-secondary)]">
                Keputusan Tahun Ini · {focused.firstName}
              </p>
              <h3 className="font-editorial text-base font-black text-[var(--ink)] mt-0.5 leading-snug">
                {activeEvent.title}
              </h3>
            </div>
            <StampOverlay label={activeEvent.underworldProfession ? 'RAHASIA' : 'PILIHAN'} rotateDeg={6} />
          </div>

          <p className="text-xs font-medium leading-relaxed text-[var(--ink)]">
            {activeEvent.prompt}
          </p>

          {activeEvent.historyModeNotes && (
            <p className="rounded-lg border border-dashed border-[var(--ink)]/40 bg-[var(--paper-tint)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--ink-muted)]">
              {game.settings.historyMode === 'historical_realistic'
                ? activeEvent.historyModeNotes.historical_realistic
                : activeEvent.historyModeNotes.free}
            </p>
          )}

          <div className="space-y-2">
            {activeEvent.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onResolveEvent(focused.id, opt.id)}
                className="w-full riso-btn rounded-xl bg-[var(--paper-tint)] hover:bg-[var(--riso-secondary)] hover:text-[var(--riso-secondary-text)] text-[var(--ink)] px-3.5 py-2.5 text-left transition-colors"
              >
                <div className="text-xs font-black leading-snug">{opt.label}</div>
                <div className="mt-1 flex flex-wrap gap-1 text-[10px] font-bold opacity-85">
                  {opt.effects.cashDeltaPPU ? (
                    <span>{opt.effects.cashDeltaPPU > 0 ? '+' : ''}{opt.effects.cashDeltaPPU} PPU</span>
                  ) : null}
                  {opt.effects.stats?.happiness ? (
                    <span>· Bahagia {opt.effects.stats.happiness > 0 ? '+' : ''}{opt.effects.stats.happiness}</span>
                  ) : null}
                  {opt.effects.stats?.reputation ? (
                    <span>· Rep {opt.effects.stats.reputation > 0 ? '+' : ''}{opt.effects.stats.reputation}</span>
                  ) : null}
                  {opt.effects.spawnFlag && (
                    <span>· Flag: {opt.effects.spawnFlag.visibility === 'secret' ? 'Rahasia' : 'Publik'}</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </section>
      ) : recentOutcome && recentOutcome.year === game.currentYear ? (
        <section className="riso-card-sm rounded-2xl p-3.5 bg-[var(--paper-tint)] space-y-2 animate-card-in">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-[var(--riso-secondary)]">
              Hasil Pilihan: {recentOutcome.title}
            </span>
            <button
              type="button"
              onClick={() => onDismissOutcome(focused.id)}
              className="text-xs font-black text-[var(--ink-muted)] px-2 py-1"
            >
              Tutup
            </button>
          </div>
          <p className="text-xs font-bold text-[var(--ink)] leading-relaxed">{recentOutcome.outcomeText}</p>
        </section>
      ) : (
        <section className="riso-card-sm rounded-2xl p-3.5 text-center space-y-2">
          <p className="text-xs font-bold text-[var(--ink-muted)]">
            Tidak ada event aktif tersisa untuk {focused.firstName} tahun ini.
          </p>
          <button
            type="button"
            onClick={() => onAddSecretTest(focused.id)}
            className="min-h-[40px] px-3 rounded-lg border-2 border-dashed border-[var(--ink)]/50 text-[11px] font-black text-[var(--ink)]"
          >
            + Sisipkan Jejak Rahasia (Uji Echoes)
          </button>
        </section>
      )}

      {/* Smart Inbox 1 Ketukan */}
      {otherInbox.length > 0 && (
        <section className="riso-card-sm rounded-2xl p-3 space-y-2">
          <p className="text-[10.5px] font-black uppercase tracking-wider text-[var(--ink-muted)]">
            Smart Inbox Karakter Aktif Lain
          </p>
          <div className="space-y-1.5">
            {otherInbox.map((c) => {
              const ev = getEventById(uiMeta.pendingEvents[c.id]);
              return (
                <div
                  key={c.id}
                  className="flex items-center gap-2 rounded-xl border-2 border-[var(--ink)]/40 bg-[var(--paper)] px-2 py-1.5"
                >
                  <button
                    type="button"
                    onClick={() => onFocusCharacter(c.id)}
                    className="flex-1 min-w-0 flex items-center gap-2 text-left min-h-[44px]"
                  >
                    <ModularAvatarSVG dna={c.dna} age={c.age} currentYear={game.currentYear} character={c} size={36} showFrame={false} hasEventDot={Boolean(ev)} />
                    <div className="min-w-0">
                      <div className="text-xs font-black text-[var(--ink)] truncate">{c.firstName} ({c.age} th)</div>
                      <div className="text-[10.5px] font-bold text-[var(--ink-muted)] truncate">
                        {ev ? ev.title : 'Belum bertindak tahun ini'}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAutoPilotOne(c.id)}
                    className="shrink-0 min-h-[40px] px-2.5 rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-tint)] text-[10px] font-black text-[var(--ink)]"
                  >
                    Auto
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Kegiatan & Hobi */}
      <section className="riso-card-sm rounded-2xl p-3 space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-[10.5px] font-black uppercase tracking-wider text-[var(--ink-muted)]">
            Aksi Cepat Gratis
          </p>
          <span className="text-[10px] font-bold text-[var(--riso-secondary)]">per bulan</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {QUICK_ACTIONS.filter((a) => focused.age >= a.minAge).map((a) => {
            const done = quickUsed.has(a.id);
            return (
              <button
                key={a.id}
                type="button"
                disabled={done}
                onClick={() => onQuickAction(focused.id, a.id)}
                className="min-h-[48px] rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] px-2.5 py-2 text-left riso-shadow-sm disabled:opacity-45 active:translate-x-[1px] active:translate-y-[1px]"
              >
                <div className="text-[11px] font-black text-[var(--ink)] leading-tight">
                  {done ? '✓ ' : ''}{a.label}
                </div>
                <div className="text-[9.5px] font-bold text-[var(--ink-muted)] mt-0.5">{rp(a.hint ?? '')}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Tombol Lewati Tahun & Tutup Tahun */}
      <section className="grid grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => onAdvanceYear(5)}
          className="riso-btn rounded-xl bg-[var(--paper-card)] text-[var(--ink)] px-3 py-2 flex flex-col items-center justify-center"
        >
          <span className="text-xs font-black uppercase">Lewati Tahun</span>
          <span className="text-[10px] font-bold text-[var(--ink-muted)]">Lompat +5 th</span>
        </button>
        <button
          type="button"
          onClick={() => onAdvanceYear(1)}
          className="riso-btn rounded-xl bg-[var(--riso-accent)] text-[var(--riso-accent-text)] px-3 py-2 flex flex-col items-center justify-center"
        >
          <span className="text-xs font-black uppercase">Tutup Tahun →</span>
          <span className="text-[10px] font-bold opacity-90">Ke {game.currentYear + 1}</span>
        </button>
      </section>
    </div>
  );
}
