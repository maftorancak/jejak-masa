import { rp } from '../../store/rp.ts';
import { useMemo, useState } from 'react';
import type { Character, GameState, RelationshipLink, WillDocument } from '../../types/index.ts';
import { formatPPUAsCurrency } from '../../engine/index.ts';
import type { DatingCandidate, GameUIMeta } from '../../store/uiHelpers.ts';
import type { MarryOptions } from '../../store/gameStore.ts';
import { ModularAvatarSVG } from '../avatar/index.ts';
import { StampOverlay } from '../illustrations/index.ts';

export interface TabFamilyProps {
  game: GameState;
  focused: Character;
  uiMeta: GameUIMeta;
  onFocus: (id: string) => void;
  onPromote: (id: string, demoteId?: string) => void;
  onRefreshDates: (id: string) => void;
  onMarry: (charId: string, candidate: DatingCandidate, options: MarryOptions) => void;
  onUpdatePartner: (charId: string, partnerId: string, patch: Partial<RelationshipLink>) => void;
  onDivorceOrReconcile: (charId: string, partnerId: string, action: 'divorce' | 'reconcile') => void;
  onChild: (charId: string, mode: 'bio' | 'adopt') => void;
  onSaveWill: (charId: string, will: WillDocument) => void;
}

type FamilySubTab = 'tree' | 'love' | 'will';

export function TabFamily({
  game,
  focused,
  uiMeta,
  onFocus,
  onPromote,
  onRefreshDates,
  onMarry,
  onUpdatePartner,
  onDivorceOrReconcile,
  onChild,
  onSaveWill,
}: TabFamilyProps) {
  const [subTab, setSubTab] = useState<FamilySubTab>('tree');
  const [receptionScale, setReceptionScale] = useState<NonNullable<MarryOptions['receptionScale']>>('modest');
  const [sharedSurname, setSharedSurname] = useState(true);
  const [charityPct, setCharityPct] = useState(focused.will.charityDonationPct);
  const [willNotes, setWillNotes] = useState(focused.will.notes);
  const [allocMap, setAllocMap] = useState<Record<string, number>>(() => {
    const m: Record<string, number> = {};
    for (const a of focused.will.allocations) m[a.beneficiaryCharacterId] = a.sharePct;
    return m;
  });

  const activeEra = game.futureEras.find((e) => e.id === game.currentFutureEraId);
  const allChars = Object.values(game.characters);
  const generations = useMemo(() => {
    const byGen = new Map<number, Character[]>();
    for (const c of allChars) {
      const arr = byGen.get(c.generation) ?? [];
      arr.push(c);
      byGen.set(c.generation, arr);
    }
    return Array.from(byGen.entries()).sort((a, b) => a[0] - b[0]);
  }, [allChars]);

  const activePartners = focused.relationships.filter((r) => r.role === 'spouse' || r.role === 'partner');
  const exPartners = focused.relationships.filter((r) => r.role === 'ex_spouse' || r.role === 'ex_partner');
  const candidates = uiMeta.datingPools[focused.id] ?? [];
  const livingHeirs = allChars.filter((c) => c.isAlive && c.id !== focused.id);

  const handleSaveWill = () => {
    const allocations = livingHeirs
      .map((h) => ({ beneficiaryCharacterId: h.id, sharePct: Number(allocMap[h.id] ?? 0) }))
      .filter((a) => a.sharePct > 0);
    onSaveWill(focused.id, {
      lastUpdatedYear: game.currentYear,
      allocations,
      charityDonationPct: charityPct,
      notes: willNotes,
    });
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="grid grid-cols-3 gap-1.5">
        {([
          { id: 'tree', label: 'Pohon' },
          { id: 'love', label: 'Cinta & Poli' },
          { id: 'will', label: 'Wasiat' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[44px] rounded-xl border-2 border-[var(--ink)] text-xs font-black ${
              subTab === t.id
                ? 'bg-[var(--riso-secondary)] text-[var(--riso-secondary-text)] riso-shadow-sm'
                : 'bg-[var(--paper-card)] text-[var(--ink)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* SUBTAB 1: POHON KELUARGA INTERAKTIF */}
      {subTab === 'tree' && (
        <div className="space-y-3.5">
          {/* Legenda Kode Garis */}
          <section className="riso-card-sm rounded-xl p-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-bold text-[var(--ink)]">
            <span className="flex items-center gap-1"><i className="inline-block w-4 h-0.5 bg-[var(--ink)]" /> Nikah</span>
            <span className="flex items-center gap-1"><i className="inline-block w-4 border-t-2 border-dashed border-[var(--riso-danger)]" /> Cerai</span>
            <span className="flex items-center gap-1"><i className="inline-block w-4 border-t-4 border-double border-[var(--riso-gold)]" /> Poligami</span>
            <span className="flex items-center gap-1"><i className="inline-block w-4 h-1 bg-[var(--riso-secondary)]" /> Kandung</span>
            <span className="flex items-center gap-1"><i className="inline-block w-4 border-t-2 border-dotted border-[var(--riso-secondary)]" /> Adopsi</span>
          </section>

          {/* Baris per Generasi */}
          <div className="space-y-3">
            {generations.map(([gen, members]) => (
              <div key={gen} className="riso-card rounded-2xl p-3 space-y-2 relative">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[var(--riso-accent)]">
                    Generasi {gen} ({members.length} jiwa)
                  </span>
                  <span className="text-[10px] font-bold text-[var(--ink-muted)]">
                    {members.filter((m) => m.slotMode === 'active' && m.isAlive).length} aktif
                  </span>
                </div>

                {/* Konektor vertikal visual */}
                {gen > 1 && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-1 h-3 bg-[var(--riso-secondary)]" />
                )}

                <div className="flex flex-wrap gap-2">
                  {members.map((m) => {
                    const isActiveSlot = game.dynasty.activeCharacterIds.includes(m.id);
                    const isFocused = game.dynasty.focusedCharacterId === m.id;
                    const rel = focused.relationships.find((r) => r.targetCharacterId === m.id);
                    const lineClass =
                      rel?.role === 'ex_spouse' || rel?.role === 'ex_partner'
                        ? 'border-dashed border-[var(--riso-danger)]'
                        : rel?.role === 'adopted_child'
                        ? 'border-dotted border-[var(--riso-secondary)]'
                        : (rel?.role === 'spouse' || rel?.role === 'partner') && focused.polyHarmony.isActive
                        ? 'border-double border-[var(--riso-gold)]'
                        : 'border-[var(--ink)]';

                    return (
                      <div
                        key={m.id}
                        className={`w-[calc(50%-4px)] rounded-xl border-2 p-2 bg-[var(--paper)] ${lineClass} ${
                          isFocused ? 'ring-2 ring-[var(--riso-accent)]' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onFocus(m.id)}
                          className="w-full flex items-center gap-2 text-left"
                        >
                          <ModularAvatarSVG
                            dna={m.dna}
                            age={m.age}
                            currentYear={game.currentYear}
                            character={m}
                            activeEra={activeEra}
                            size={44}
                            showFrame={false}
                            deceased={!m.isAlive}
                          />
                          <div className="min-w-0">
                            <div className="text-[11px] font-black text-[var(--ink)] truncate">{m.firstName}</div>
                            <div className="text-[9.5px] font-bold text-[var(--ink-muted)]">
                              {m.isAlive ? `${m.age} th` : `Wafat ${m.deathYear}`}
                            </div>
                            {rel && (
                              <div className="text-[9px] font-black uppercase text-[var(--riso-secondary)] truncate">
                                {rel.role.replace('_', ' ')}
                              </div>
                            )}
                          </div>
                        </button>

                        {m.isAlive && !isActiveSlot && (
                          <button
                            type="button"
                            onClick={() => onPromote(m.id, game.dynasty.activeCharacterIds.length >= 4 ? game.dynasty.activeCharacterIds[3] : undefined)}
                            className="mt-1.5 w-full min-h-[34px] rounded-lg border border-[var(--ink)] bg-[var(--paper-tint)] text-[9.5px] font-black text-[var(--ink)]"
                          >
                            {game.dynasty.activeCharacterIds.length >= 4 ? 'Tukar ke Slot Aktif' : '+ Slot Aktif'}
                          </button>
                        )}
                        {isActiveSlot && m.isAlive && (
                          <div className="mt-1.5 text-center text-[9px] font-black uppercase text-[var(--riso-accent)]">
                            ● Slot Aktif
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Anak & Adopsi */}
          <section className="riso-card-sm rounded-2xl p-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={focused.age < 18}
              onClick={() => onChild(focused.id, 'bio')}
              className="riso-btn rounded-xl bg-[var(--riso-secondary)] text-[var(--riso-secondary-text)] text-xs font-black px-2 disabled:opacity-40"
            >
              + Punya Anak (1.5 PPU)
            </button>
            <button
              type="button"
              disabled={focused.age < 20}
              onClick={() => onChild(focused.id, 'adopt')}
              className="riso-btn rounded-xl bg-[var(--paper-tint)] text-[var(--ink)] text-xs font-black px-2 disabled:opacity-40"
            >
              + Adopsi Anak (6 PPU)
            </button>
          </section>
        </div>
      )}

      {/* SUBTAB 2: CINTA, KENCAN & POLIGAMI */}
      {subTab === 'love' && (
        <div className="space-y-3.5">
          {/* Bar Keharmonisan Poligami/Poliamori */}
          {focused.polyHarmony.isActive && (
            <section className="riso-card rounded-2xl p-3.5 space-y-2 border-[var(--riso-gold)]">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase text-[var(--ink)]">
                  Keharmonisan Antar-Pasangan ({focused.polyHarmony.partnerCount})
                </h3>
                <span className="text-xs font-black text-[var(--riso-gold)]">{focused.polyHarmony.harmonyScore}/100</span>
              </div>
              <div className="h-2.5 rounded-full border-2 border-[var(--ink)] bg-[var(--paper)] overflow-hidden">
                <div
                  className="h-full bg-[var(--riso-gold)] transition-all"
                  style={{ width: `${focused.polyHarmony.harmonyScore}%` }}
                />
              </div>
              <p className="text-[10.5px] font-bold text-[var(--ink-muted)]">
                Pengaturan saat ini: {focused.polyHarmony.arrangement === 'separate_home' ? 'Rumah Terpisah (+stabil)' : 'Rumah Bersama'}.
              </p>
            </section>
          )}

          {/* Pasangan Aktif */}
          {activePartners.length > 0 && (
            <section className="space-y-2">
              <p className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">Pasangan Aktif</p>
              {activePartners.map((link) => {
                const p = game.characters[link.targetCharacterId];
                if (!p) return null;
                return (
                  <div key={p.id} className="riso-card rounded-2xl p-3 space-y-2">
                    <div className="flex items-center gap-2.5">
                      <ModularAvatarSVG dna={p.dna} age={p.age} currentYear={game.currentYear} character={p} size={52} showFrame={false} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-sm font-black text-[var(--ink)] truncate">{p.firstName} {p.lastName}</span>
                          <span className="text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded bg-[var(--paper-tint)] border border-[var(--ink)]/40 text-[var(--ink)]">
                            {link.role}
                          </span>
                        </div>
                        <p className="text-[10.5px] font-bold text-[var(--ink-muted)]">
                          Restu mertua: {link.parentalBlessing ? '✓ Restu' : 'Belum'} · Resepsi: {link.receptionScale ?? 'sederhana'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px] font-bold">
                      <div>
                        <div className="flex justify-between text-[var(--ink-muted)]"><span>Kedekatan</span><span>{link.closeness}</span></div>
                        <div className="h-1.5 rounded-full border border-[var(--ink)] bg-[var(--paper)] overflow-hidden">
                          <div className="h-full bg-[var(--riso-accent)]" style={{ width: `${link.closeness}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[var(--ink-muted)]"><span>Kepercayaan</span><span>{link.trust}</span></div>
                        <div className="h-1.5 rounded-full border border-[var(--ink)] bg-[var(--paper)] overflow-hidden">
                          <div className="h-full bg-[var(--riso-secondary)]" style={{ width: `${link.trust}%` }} />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdatePartner(focused.id, p.id, { arrangement: link.arrangement === 'separate_home' ? 'together' : 'separate_home' })}
                        className="min-h-[38px] rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-tint)] text-[10px] font-black text-[var(--ink)]"
                      >
                        {link.arrangement === 'separate_home' ? 'Rumah Terpisah' : 'Rumah Bersama'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdatePartner(focused.id, p.id, { partnerConsent: !link.partnerConsent })}
                        className="min-h-[38px] rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-tint)] text-[10px] font-black text-[var(--ink)]"
                      >
                        Izin: {link.partnerConsent ? 'Disetujui' : 'Tertahan'}
                      </button>
                    </div>

                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdatePartner(focused.id, p.id, { closeness: Math.min(100, link.closeness + 6) })}
                        className="flex-1 min-h-[38px] rounded-lg border-2 border-[var(--ink)] bg-[var(--riso-secondary)] text-[var(--riso-secondary-text)] text-[10.5px] font-black"
                      >
                        Kencan Romantis
                      </button>
                      <button
                        type="button"
                        onClick={() => onDivorceOrReconcile(focused.id, p.id, 'divorce')}
                        className="px-3 min-h-[38px] rounded-lg border-2 border-[var(--ink)] bg-[#FEE2E2] text-[#991B1B] text-[10.5px] font-black"
                      >
                        Cerai
                      </button>
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Mantan / Rujuk */}
          {exPartners.length > 0 && (
            <section className="space-y-1.5">
              <p className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">Mantan Pasangan</p>
              {exPartners.map((ex) => {
                const p = game.characters[ex.targetCharacterId];
                if (!p) return null;
                return (
                  <div key={p.id} className="riso-card-sm rounded-xl p-2.5 flex items-center justify-between gap-2 border-dashed">
                    <div className="text-xs font-black text-[var(--ink)]">{p.firstName} {p.lastName} (pisah {ex.endedYear})</div>
                    <button
                      type="button"
                      onClick={() => onDivorceOrReconcile(focused.id, p.id, 'reconcile')}
                      className="min-h-[36px] px-2.5 rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-tint)] text-[10.5px] font-black text-[var(--ink)]"
                    >
                      Rujuk
                    </button>
                  </div>
                );
              })}
            </section>
          )}

          {/* Kencan 3 Kandidat Sesuai Orientasi & Era */}
          <section className="riso-card rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-editorial text-base font-black text-[var(--ink)]">Kencan & Jodoh</h3>
                <p className="text-[10.5px] font-bold text-[var(--ink-muted)] capitalize">
                  {focused.orientation} · {game.settings.historyMode === 'free' ? 'Mode Bebas' : 'Realistis Sejarah'}
                </p>
              </div>
              <button
                type="button"
                disabled={focused.age < 18}
                onClick={() => onRefreshDates(focused.id)}
                className="min-h-[40px] px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--riso-accent)] text-[var(--riso-accent-text)] text-xs font-black disabled:opacity-40"
              >
                Cari 3 Kandidat
              </button>
            </div>

            {candidates.length > 0 && (
              <>
                <div className="flex items-center gap-2 text-[10.5px] font-bold text-[var(--ink)]">
                  <select
                    value={receptionScale}
                    onChange={(e) => setReceptionScale(e.target.value as NonNullable<MarryOptions['receptionScale']>)}
                    className="h-9 rounded-lg border-2 border-[var(--ink)] bg-[var(--paper)] px-2 font-black"
                  >
                    <option value="intimate">Resepsi Intim ({rp('2 PPU')})</option>
                    <option value="modest">Sederhana ({rp('8 PPU')})</option>
                    <option value="grand">Mewah ({rp('18 PPU')})</option>
                    <option value="royal">Kerajaan ({rp('35 PPU')})</option>
                  </select>
                  <label className="flex items-center gap-1">
                    <input type="checkbox" checked={sharedSurname} onChange={(e) => setSharedSurname(e.target.checked)} className="w-4 h-4 accent-[var(--riso-secondary)]" />
                    Marga Sama
                  </label>
                </div>

                <div className="space-y-2">
                  {candidates.map((cand) => (
                    <div key={cand.id} className="rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] p-2.5 space-y-2">
                      <div className="flex items-center gap-2.5">
                        <ModularAvatarSVG dna={cand.dna} age={cand.age} currentYear={game.currentYear} size={50} showFrame={false} />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-black text-[var(--ink)] truncate">{cand.firstName} {cand.lastName} ({cand.age} th)</div>
                          <div className="text-[10px] font-bold text-[var(--ink-muted)] truncate">{cand.jobTitle} · {formatPPUAsCurrency(cand.wealthPPU, game.currency)}</div>
                          <div className="text-[9.5px] font-bold text-[var(--riso-secondary)]">Via {cand.meetMethod}</div>
                        </div>
                      </div>
                      <p className="text-[10px] italic text-[var(--ink-muted)]">{cand.eraNote}</p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => onMarry(focused.id, cand, { asSpouse: false, sharedSurname: false, parentalBlessing: cand.parentalBlessingLikely, partnerConsent: true })}
                          className="min-h-[40px] rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-tint)] text-[10.5px] font-black text-[var(--ink)]"
                        >
                          Pacaran
                        </button>
                        <button
                          type="button"
                          onClick={() => onMarry(focused.id, cand, { asSpouse: true, receptionScale, sharedSurname, parentalBlessing: cand.parentalBlessingLikely, partnerConsent: true, arrangement: activePartners.length > 0 ? 'separate_home' : 'together' })}
                          className="min-h-[40px] rounded-lg border-2 border-[var(--ink)] bg-[var(--riso-accent)] text-[var(--riso-accent-text)] text-[10.5px] font-black"
                        >
                          {activePartners.length > 0 ? 'Nikah (Poligami)' : 'Nikahi'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* SUBTAB 3: SURAT WASIAT */}
      {subTab === 'will' && (
        <section className="riso-card rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-lg font-black text-[var(--ink)]">Surat Wasiat</h3>
            <StampOverlay label="RESMI" tone="teal" rotateDeg={5} />
          </div>
          <label className="block text-xs font-bold text-[var(--ink)]">
            Donasi Amal / Yayasan: <strong>{charityPct}%</strong>
            <input
              type="range"
              min={0}
              max={100}
              value={charityPct}
              onChange={(e) => setCharityPct(Number(e.target.value))}
              className="w-full mt-1 accent-[var(--riso-accent)]"
            />
          </label>
          <div className="space-y-2">
            {livingHeirs.length === 0 ? (
              <p className="text-xs font-bold text-[var(--ink-muted)]">Belum ada ahli waris lain; sisa harta akan masuk ke Kas Keluarga.</p>
            ) : (
              livingHeirs.map((h) => (
                <div key={h.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-black text-[var(--ink)] truncate">{h.firstName} {h.lastName}</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={allocMap[h.id] ?? 0}
                    onChange={(e) => setAllocMap((prev) => ({ ...prev, [h.id]: Number(e.target.value) }))}
                    className="w-20 h-9 rounded-lg border-2 border-[var(--ink)] bg-[var(--paper)] px-2 text-right font-black text-[var(--ink)]"
                  />
                </div>
              ))
            )}
          </div>
          <textarea
            value={willNotes}
            onChange={(e) => setWillNotes(e.target.value)}
            rows={2}
            placeholder="Pesan terakhir untuk anak cucu..."
            className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] p-2 text-xs font-medium text-[var(--ink)]"
          />
          <button
            type="button"
            onClick={handleSaveWill}
            className="w-full riso-btn rounded-xl bg-[var(--riso-secondary)] text-[var(--riso-secondary-text)] text-xs font-black"
          >
            Simpan & Normalisasi Wasiat
          </button>
        </section>
      )}
    </div>
  );
}
