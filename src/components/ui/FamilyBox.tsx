import type { Character, GameState } from '../../types/index.ts';
import { formatPPUAsCurrency } from '../../engine/marketEngine.ts';
import { useGameStore } from '../../store/gameStore.ts';

const BTN = 'min-h-11 rounded-lg border-2 border-[var(--ink)] px-2 text-xs font-black active:scale-95 disabled:opacity-40';

/** Slot aktif, Kas Keluarga berikut riwayatnya, dan lingkar pertemanan. */
export function FamilyBox({ game, c }: { game: GameState; c: Character }) {
  const { dynasty } = game;
  const money = (n: number) => formatPPUAsCurrency(n, game.currency);
  const spouses = c.relationships.filter((r) => r.role === 'spouse').map((r) => r.targetCharacterId);
  const candidates = [...new Set([...spouses, ...c.childrenIds])].map((id) => game.characters[id])
    .filter((x): x is Character => Boolean(x?.isAlive) && !dynasty.activeCharacterIds.includes(x!.id));
  const move = (dir: 'deposit' | 'withdraw') => {
    const store = useGameStore.getState();
    const before = dynasty.familyTreasuryPPU;
    store.transferTreasury(c.id, dir, 1);
    const now = useGameStore.getState().game!;
    const diff = now.dynasty.familyTreasuryPPU - before;
    if (!diff) return;
    const entry = `${now.currentYear}: ${c.firstName} ${diff > 0 ? 'menyetor' : 'menarik'} ${money(Math.abs(diff))}`;
    useGameStore.setState({ game: { ...now, dynasty: { ...now.dynasty, treasuryLog: [entry, ...(now.dynasty.treasuryLog ?? [])].slice(0, 6) } } });
    store.focusCharacter(c.id); // menyimpan ke slot
  };
  return (
    <div className="mb-2 flex flex-col gap-2 rounded-xl border-2 border-[var(--ink)] p-3 text-xs">
      <b>Kas Keluarga: {money(dynasty.familyTreasuryPPU)}</b>
      <span>Dompet {c.firstName}: {money(c.personalCashPPU)}</span>
      <div className="grid grid-cols-2 gap-1">
        <button type="button" className={BTN} disabled={c.age < 18 || c.personalCashPPU < 1} onClick={() => move('deposit')}>Setor {money(1)}</button>
        <button type="button" className={BTN} disabled={c.age < 18 || dynasty.familyTreasuryPPU < 1} onClick={() => move('withdraw')}>Tarik {money(1)}</button>
      </div>
      {dynasty.treasuryLog?.map((l, n) => <span key={n} className="opacity-70">{l}</span>)}
      <b>Slot aktif {dynasty.activeCharacterIds.length}/4</b>
      {candidates.map((x) => (
        <button key={x.id} type="button" className={BTN} disabled={dynasty.activeCharacterIds.length >= 4}
          onClick={() => useGameStore.getState().promoteToActive(x.id)}>Mainkan juga {x.firstName} ({x.age} thn)</button>
      ))}
      {c.circle?.map((f) => <span key={f.name}>{f.name} · {f.kind} sejak {f.since}</span>)}
    </div>
  );
}
