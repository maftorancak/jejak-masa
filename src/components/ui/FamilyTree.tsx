import { useState } from 'react';
import type { Character, GameState } from '../../types/index.ts';
import { getAncestors } from '../../store/ancestors.ts';
import { ModularAvatarSVG } from '../avatar/index.ts';

interface Node { id: string; role: string; name: string; birthYear: number; deathYear?: number; dna: Character['dna']; info: string }

export function FamilyTree({ game, focused, onFocus }: { game: GameState; focused: Character; onFocus: (id: string) => void }) {
  const [picked, setPicked] = useState<Node | null>(null);
  const get = (id: string) => game.characters[id] as Character | undefined;
  const node = (c: Character, role: string): Node => {
    const link = focused.relationships.find((r) => r.targetCharacterId === c.id);
    return { id: c.id, role, name: `${c.firstName} ${c.lastName}`, birthYear: c.birthYear, deathYear: c.deathYear, dna: c.dna,
      info: `${c.career?.title ?? 'Belum bekerja'} · kedekatan ${link?.closeness ?? '–'}` };
  };
  const list = (ids: string[], role: string) => ids.map(get).filter((c): c is Character => Boolean(c)).map((c) => node(c, role));
  const old = getAncestors(focused).map((a): Node => ({ ...a, deathYear: a.deathYear <= game.currentYear ? a.deathYear : undefined,
    info: `${a.job} · ${a.trait} · kedekatan ${a.closeness}` }));
  const parents = focused.parentIds.length ? list(focused.parentIds, 'Orang tua') : old.slice(0, 2);
  const grand = focused.parentIds.length
    ? list(focused.parentIds.flatMap((id) => get(id)?.parentIds ?? []), 'Kakek/Nenek')
    : old.slice(2);
  // Orang tua pendiri tetap terlihat sebagai akar bagi generasi penerus
  const roots = focused.parentIds.length
    ? focused.parentIds.map(get).flatMap((p) => (p ? getAncestors(p).slice(0, 2).map((a): Node => ({ ...a, role: 'Kakek/Nenek', deathYear: a.deathYear <= game.currentYear ? a.deathYear : undefined, info: `${a.job} · ${a.trait}` })) : []))
    : [];
  const partners = list(focused.relationships.filter((r) => r.role === 'spouse' || r.role === 'partner').map((r) => r.targetCharacterId), 'Pasangan');
  const children = list(focused.childrenIds, 'Anak');
  const rows = [[...grand, ...roots], parents, [node(focused, 'Kamu'), ...partners], children, list(children.flatMap((c) => get(c.id)?.childrenIds ?? []), 'Cucu')]
    .filter((r) => r.length);

  return (
    <div className="flex h-full flex-col">
      <h2 className="font-editorial px-3 pt-2 text-lg font-black">Pohon Keluarga {focused.lastName}</h2>
      <div className="min-h-0 flex-1 overflow-auto p-2">
        {rows.map((row, i) => (
          <div key={i} className="flex flex-col items-center">
            {i > 0 && <span className="h-4 w-0.5 bg-[var(--ink-muted)]" />}
            <div className={`flex max-w-full flex-wrap justify-center gap-2 ${row.length > 1 ? 'border-t-2 border-[var(--ink-muted)] pt-2' : ''}`}>
              {row.map((n) => (
                <button key={n.id} type="button" onClick={() => setPicked(n)}
                  className={`riso-card flex w-[92px] flex-col items-center rounded-xl p-1 text-[10px] leading-tight ${n.id === focused.id ? 'ring-4 ring-[var(--riso-accent)]' : ''}`}>
                  <span className={n.deathYear ? 'relative opacity-70 grayscale' : 'relative'}><ModularAvatarSVG dna={n.dna} age={(n.deathYear ?? game.currentYear) - n.birthYear} currentYear={game.currentYear} size={52} /></span>
                  {n.deathYear ? <svg viewBox="0 0 24 24" width="18" height="18" role="img" aria-label="Wafat" stroke="#3A2D28" strokeWidth="1.8"><path d="M5 21V10a7 7 0 0114 0v11z" fill="#F4F1E8" /><path d="M12 8v8M9 11h6M3 21h18" fill="none" /></svg> : null}
                  <b className="w-full truncate">{n.name}</b>
                  <span className="text-[var(--ink-muted)]">{n.role}</span>
                  <span>{n.deathYear ? `${n.birthYear}–${n.deathYear}` : `${game.currentYear - n.birthYear} th`}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      {picked && (
        <div className="riso-card m-2 shrink-0 rounded-xl p-3 text-xs">
          <b>{picked.name}</b> · {picked.role} · lahir {picked.birthYear} · {picked.deathYear ? `wafat ${picked.deathYear}` : 'hidup'}
          <p>{picked.info}</p>
          {get(picked.id)?.isAlive && picked.id !== focused.id && (
            <button type="button" onClick={() => onFocus(picked.id)} className="mr-3 mt-1 font-black underline">Lihat ceritanya</button>
          )}
          <button type="button" onClick={() => setPicked(null)} className="mt-1 font-black underline">Tutup</button>
        </div>
      )}
    </div>
  );
}
