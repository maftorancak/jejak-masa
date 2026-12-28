import type { Character, GameState } from '../../types/index.ts';
import { BREAKUPS, DIVORCES, doTask, endRelationship, tasksFor } from '../../store/extras.ts';

const btn = 'min-h-11 rounded-xl border-2 border-[var(--ink)] px-2 text-xs font-bold active:scale-95';

export function TaskList({ c }: { c: Character }) {
  const tasks = tasksFor(c);
  return (
    <div className="mb-2 flex flex-col gap-1">
      <h2 className="text-sm font-black">Task {c.career && !c.career.isRetired ? c.career.title : 'sekolah'}</h2>
      {tasks.map((t) => <button key={t} type="button" className={btn} onClick={() => doTask(c.id, t)}>{t}</button>)}
      {!tasks.length && <p className="text-xs">Belum ada sekolah atau pekerjaan aktif.</p>}
    </div>
  );
}

export function RelationList({ game, c }: { game: GameState; c: Character }) {
  return (
    <ul className="flex flex-col gap-2">
      {c.relationships.map((r) => {
        const other = game.characters[r.targetCharacterId];
        if (!other) return null;
        const ways: Record<string, readonly [string, ...unknown[]]> = r.role === 'spouse' ? DIVORCES : /partner|dating|lover/.test(r.role) && !r.role.startsWith('ex') ? BREAKUPS : {};
        return (
          <li key={r.targetCharacterId} className="riso-card rounded-xl p-2 text-xs font-bold">
            {other.firstName} {other.lastName} · {r.role.replace('_', ' ')}
            <meter className="block w-full" min={0} max={100} value={r.closeness} aria-label="Kedekatan" />
            <div className="flex flex-wrap gap-1">
              {Object.entries(ways).map(([k, [label]]) => (
                <button key={k} type="button" className={btn} onClick={() => endRelationship(c.id, other.id, k as keyof typeof BREAKUPS)}>{label}</button>
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
