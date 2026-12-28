import { ModularAvatarSVG } from '../avatar/ModularAvatarSVG.tsx';
import { relationCard } from '../../store/relations.ts';
import { rp } from '../../store/rp.ts';
import { doTask, pendingRequired, tasksFor } from '../../store/extras.ts';
import { needsKtp } from '../../store/ktp.ts';
import { useGameStore } from '../../store/gameStore.ts';
import { useEffect, useState } from 'react';
import type { Character, GameState } from '../../types/index.ts';
import { getEventById, type GameUIMeta } from '../../store/uiHelpers.ts';
import { StoryArt } from './StoryArt.tsx';
import { needsPath, pathOptions } from '../../store/path.ts';
import { buildYearCards, localizeEvent, localizeText } from '../../store/story.ts';
import { stageLabel } from './TopBar.tsx';
import type { CenterAction } from './BottomNav.tsx';
import { formatPPUAsCurrency } from '../../engine/marketEngine.ts';
import { soundEngine } from '../../utils/soundEngine.ts';

const STATS = { health: 'Sehat', happiness: 'Bahagia', smarts: 'Cerdas', reputation: 'Reputasi', stress: 'Stres' } as const;

const BTN = 'min-h-12 rounded-xl border-2 border-[#3A2D28] bg-[var(--story-bg)] px-3 py-2 text-left text-sm font-black active:scale-95 active:bg-[#E5B356]';

interface Props {
  game: GameState;
  focused: Character;
  uiMeta: GameUIMeta;
  onResolve: (characterId: string, optionId: string) => void;
  onNextYear: () => void;
  children: (stage: React.ReactNode, next: CenterAction) => React.ReactNode;
}

export function StoryStage({ game, focused, uiMeta, onResolve, onNextYear, children }: Props) {
  const [step, setStep] = useState(0);
  const [deltas, setDeltas] = useState<string[]>([]);
  useEffect(() => { setStep(0); setDeltas([]); }, [game.currentYear, focused.id, game.saveId]);

  const cards = buildYearCards(game, focused);
  const rawEvent = getEventById(uiMeta.pendingEvents[focused.id]);
  const event = rawEvent && localizeEvent(rawEvent, focused);
  const done = uiMeta.recentOutcomes[focused.id];
  const outcome = done?.year === game.currentYear ? done : undefined;
  const hasChoice = Boolean(event || outcome);
  // Satu task wajib per giliran, tampil di panggung tengah setelah cerita selesai.
  const mustId = game.dynasty.activeCharacterIds.find((id) => pendingRequired({ ...game, dynasty: { ...game.dynasty, activeCharacterIds: [id] } }, uiMeta).length);
  const must = mustId ? game.characters[mustId] : undefined;
  const seen = (key: string) => Boolean(must && uiMeta.quickActionsUsed[must.id]?.includes(key));
  const mark = (key: string) => {
    const { uiMeta: m } = useGameStore.getState();
    useGameStore.setState({ uiMeta: { ...m, quickActionsUsed: { ...m.quickActionsUsed, [must!.id]: [...(m.quickActionsUsed[must!.id] ?? []), key] } } });
  };
  const pathNow = Boolean(must && needsPath(must) && !seen('path:tunda'));
  const rel = must && !needsKtp(must) && !pathNow && !seen('rel:done') ? relationCard(must, game) : null;
  const total = cards.length + (hasChoice ? 1 : 0) + (must ? 1 : 0);
  const i = Math.min(step, total - 1);
  // Urutan: pembuka → pilihan/hasil → kejadian lain
  const choiceNow = hasChoice && i === 1;
  const showMust = Boolean(must) && i === total - 1;
  const card = choiceNow ? undefined : cards[hasChoice && i > 1 ? i - 1 : i];

  useEffect(() => {
    if (card?.tone === 'big') soundEngine.play(focused.age === 0 ? 'birth' : 'decade');
    if (card?.tone === 'bad') soundEngine.play('bad');
  }, [card?.title, card?.tone, focused.age]);

  const choose = (optionId: string) => {
    const fx = event?.options.find((o) => o.id === optionId)?.effects;
    const list = Object.entries(STATS).flatMap(([k, label]) => {
      const v = fx?.stats?.[k as keyof typeof STATS];
      return v ? [`${v > 0 ? '+' : ''}${v} ${label}`] : [];
    });
    if (fx?.cashDeltaPPU) list.push(`${fx.cashDeltaPPU > 0 ? '+' : ''}${formatPPUAsCurrency(fx.cashDeltaPPU, game.currency)}`);
    setDeltas(list);
    navigator.vibrate?.(12);
    onResolve(focused.id, optionId);
    soundEngine.play((fx?.stats?.happiness ?? 0) < 0 ? 'bad' : 'happy');
  };

  const last = i >= total - 1;
  const stage = (
    <main className="relative flex min-h-0 flex-1 flex-col bg-[var(--story-bg)]">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-9 pt-3">
        <div className="flex items-baseline justify-between gap-2">
          <p><b className="text-xl text-[var(--terracotta-text)]">{game.currentYear}</b>
            <span className="text-[13px] text-[var(--warm-muted)]"> · {stageLabel(game, focused).toLowerCase()} · {focused.age} th</span></p>
          <div className="flex items-center gap-1" aria-label={`Kejadian ${i + 1} dari ${total}`}>
            {Array.from({ length: total }, (_, n) => (
              <span key={n} className={`h-1.5 w-3 rounded-full ${n <= i ? 'bg-[var(--terracotta)]' : 'bg-[var(--warm-track)]'}`} />
            ))}
          </div>
        </div>
        {showMust && must ? (
          <article className="story-in mt-3 flex flex-col gap-3 rounded-2xl border border-[var(--warm-border)] bg-[var(--surface)] p-4">
            <StoryArt c={must} year={game.currentYear} />
            {rel ? (<>
              <div className="flex items-center gap-3">
                <ModularAvatarSVG dna={rel.dna} age={rel.age} currentYear={game.currentYear} size={64} />
                <h2 className="font-editorial text-xl font-black leading-tight">{rel.title}</h2>
              </div>
              <p className="text-[15px] leading-relaxed">{rel.text}</p>
              {rel.options.map((o) => <button key={o.label} type="button" className={BTN} onClick={() => { mark('rel:done'); o.run(); }}>{o.label}</button>)}
              <button type="button" className={BTN} onClick={() => mark('rel:done')}>Nanti dulu (Gratis)</button>
            </>) : needsKtp(must) || !pathNow ? (<>
              <h2 className="font-editorial text-xl font-black leading-tight">Tugas wajib {must.firstName}</h2>
              <p className="text-[15px] leading-relaxed">Sebab: tahun belum bisa ditutup. Akibat: selesai sekarang, kinerja atau nilaimu naik.</p>
              <button type="button" className={BTN} onClick={() => (needsKtp(must) ? useGameStore.getState().urusKtp(must.id) : doTask(must.id, tasksFor(must)[0]))}>
                {needsKtp(must) ? 'Urus KTP' : tasksFor(must)[0]}
              </button>
            </>) : (<>
              <h2 className="font-editorial text-xl font-black leading-tight">Persimpangan {must.firstName}</h2>
              <p className="text-[15px] leading-relaxed">Masa sekolah atau pekerjaan lama sudah lewat. Pilihan ini menentukan penghasilan dan jalanmu berikutnya.</p>
              {pathOptions(must, game.currentYear).map((o) => <button key={o.id} type="button" className={BTN} onClick={o.run}>{o.label}</button>)}
              <button type="button" className={BTN} onClick={() => {
                const { uiMeta: m } = useGameStore.getState();
                useGameStore.setState({ uiMeta: { ...m, quickActionsUsed: { ...m.quickActionsUsed, [must.id]: [...(m.quickActionsUsed[must.id] ?? []), 'path:tunda'] } } });
              }}>Tunggu setahun (tanpa penghasilan)</button>
            </>)}
          </article>
        ) : (
        <article
          key={`${game.currentYear}-${focused.id}-${i}`}
          aria-live="polite"
          className={`story-in mt-3 flex flex-col gap-3 rounded-2xl border border-[var(--warm-border)] bg-[var(--surface)] p-4 ${card?.tone === 'big' ? 'story-glow' : ''}`}
        >
          <StoryArt c={focused} year={game.currentYear} bad={card?.tone === 'bad'} />
          {card?.news && (
            <p role="status" className="rounded-xl border-2 border-[#3A2D28] bg-[#C95B42] px-3 py-2 text-sm font-bold text-white">
              <span className="mr-2 rounded bg-[#E5B356] px-1.5 text-[11px] font-black text-[#3A2D28]">BERITA</span>{card.news}
            </p>
          )}
          <h2 className="font-editorial text-xl font-black leading-tight">{choiceNow ? (event?.title ?? localizeText(outcome?.title ?? '', focused)) : card?.title}</h2>
          <p className="text-[15px] leading-relaxed">
            {card ? rp(card.text) : event ? event.prompt : `Kamu menahan napas sejenak. ${outcome?.outcomeText}`}
          </p>
          {choiceNow && event && (
            <div className="flex flex-col gap-2">
              {event.options.map((o) => (
                <button key={o.id} type="button" onClick={() => choose(o.id)}
                  className={BTN}>
                  {o.label}
                </button>
              ))}
            </div>
          )}
        </article>
        )}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-1/3 flex flex-col items-center gap-1">
        {deltas.map((d) => (
          <span key={d} className="stat-float rounded-full bg-[var(--ink)] px-3 py-1 text-xs font-black text-[var(--paper)]">{d}</span>
        ))}
      </div>
    </main>
  );

  return <>{children(stage, {
    label: (choiceNow && event) || showMust ? 'Pilih dulu' : last ? '+1 thn' : 'Lanjut',
    disabled: (choiceNow && Boolean(event)) || showMust,
    pending: !last || Boolean(event) || showMust,
    onPress: () => { setDeltas([]); if (last) { setStep(0); onNextYear(); } else setStep(i + 1); },
  })}</>;
}
