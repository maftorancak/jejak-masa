import { useEffect, useState } from 'react';
import type { Character, GameState } from '../../types/index.ts';
import { getEventById, type GameUIMeta } from '../../store/uiHelpers.ts';
import { EventIllustration } from './EventIllustration.tsx';
import { buildYearCards } from '../../store/story.ts';
import { formatPPUAsCurrency } from '../../engine/marketEngine.ts';
import { soundEngine } from '../../utils/soundEngine.ts';

const STATS = { health: 'Sehat', happiness: 'Bahagia', smarts: 'Cerdas', reputation: 'Reputasi', stress: 'Stres' } as const;

interface Props {
  game: GameState;
  focused: Character;
  uiMeta: GameUIMeta;
  onResolve: (characterId: string, optionId: string) => void;
  onNextYear: () => void;
  children: (next: { label: string; disabled: boolean; onNext: () => void }) => React.ReactNode;
}

export function StoryStage({ game, focused, uiMeta, onResolve, onNextYear, children }: Props) {
  const [step, setStep] = useState(0);
  const [deltas, setDeltas] = useState<string[]>([]);
  useEffect(() => { setStep(0); setDeltas([]); }, [game.currentYear, focused.id, game.saveId]);

  const cards = buildYearCards(game, focused);
  const event = getEventById(uiMeta.pendingEvents[focused.id]);
  const done = uiMeta.recentOutcomes[focused.id];
  const outcome = done?.year === game.currentYear ? done : undefined;
  const hasChoice = Boolean(event || outcome);
  const total = cards.length + (hasChoice ? 1 : 0);
  const i = Math.min(step, total - 1);
  // Urutan: pembuka → pilihan/hasil → kejadian lain
  const choiceNow = hasChoice && i === 1;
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
  return (
    <>
      <main className="relative flex-1 min-h-0 p-3 flex flex-col gap-2">
        <div className="flex justify-center gap-1.5" aria-label={`Kejadian ${i + 1} dari ${total}`}>
          {Array.from({ length: total }, (_, n) => (
            <span key={n} className={`h-1.5 w-6 rounded-full ${n <= i ? 'bg-[var(--riso-accent)]' : 'bg-[var(--paper-tint)]'}`} />
          ))}
          <span className="text-[10px] font-black text-[var(--ink-muted)]">{i + 1}/{total}</span>
        </div>
        <article
          key={`${game.currentYear}-${focused.id}-${i}`}
          aria-live="polite"
          className={`riso-card story-in rounded-2xl p-4 flex-1 min-h-0 overflow-y-auto flex flex-col gap-3 text-[var(--ink)] ${card?.tone === 'big' ? 'story-glow' : ''}`}
        >
          <EventIllustration key={choiceNow ? (event?.id ?? outcome?.eventId) : card?.title}
            text={choiceNow ? `${event?.id ?? outcome?.eventId} ${event?.title ?? outcome?.title} ${event?.prompt ?? ''}` : `${card?.title} ${card?.text.split('Kabar')[0]}`} />
          <h2 className="font-editorial text-xl font-black leading-tight">{choiceNow ? (event?.title ?? outcome?.title) : card?.title}</h2>
          <p className="text-sm leading-relaxed">
            {card ? card.text : event ? event.prompt : `Kamu menahan napas sejenak. ${outcome?.outcomeText}`}
          </p>
          {choiceNow && event && (
            <div className="mt-auto flex flex-col gap-2">
              {event.options.map((o) => (
                <button key={o.id} type="button" onClick={() => choose(o.id)}
                  className="min-h-11 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-tint)] px-3 py-2 text-left text-sm font-bold active:scale-95 transition-transform">
                  {o.label}
                </button>
              ))}
            </div>
          )}
        </article>
        <div className="pointer-events-none absolute inset-x-0 top-1/3 flex flex-col items-center gap-1">
          {deltas.map((d) => (
            <span key={d} className="stat-float rounded-full bg-[var(--ink)] px-3 py-1 text-xs font-black text-[var(--paper)]">{d}</span>
          ))}
        </div>
      </main>
      {children({
        label: last ? 'Tahun Berikutnya' : 'Lanjut',
        disabled: choiceNow && Boolean(event),
        onNext: () => { setDeltas([]); if (last) { setStep(0); onNextYear(); } else setStep(i + 1); },
      })}
    </>
  );
}
