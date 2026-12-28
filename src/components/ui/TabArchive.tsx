import { useState } from 'react';
import type { Character, GameState } from '../../types/index.ts';
import {
  ASSETS_DATA,
  LEGACY_PROJECT_TEMPLATES,
  MARKET_INSTRUMENTS,
  type MarketInstrumentEntry,
  TRAIT_CATALOG,
} from '../../data/index.ts';
import { formatPPUAsCurrency } from '../../engine/index.ts';
import type { GameUIMeta } from '../../store/uiHelpers.ts';
import { ModularAvatarSVG } from '../avatar/index.ts';
import { canInvest, KTP_LOCK_TEXT, needsKtp } from '../../store/ktp.ts';
import { AssetSilhouetteSVG, StampOverlay } from '../illustrations/index.ts';

export interface TabArchiveProps {
  game: GameState;
  focused: Character;
  uiMeta: GameUIMeta;
  onBuyCatalog: (charId: string, entry: MarketInstrumentEntry, qty: number) => void;
  onSellHolding: (charId: string, holdingId: string, qty: number) => void;
  onBuyProperty: (
    charId: string,
    prop: { id: string; symbol: string; name: string; pricePPU: number; annualYieldRate: number; appreciationRate: number },
    customLabel?: string,
  ) => void;
  onToggleRent: (charId: string, holdingId: string) => void;
  onBuyVehicle: (charId: string, vehicleId: string) => void;
  onBuyStory: (charId: string, storyId: string) => void;
  onTransferTreasury: (charId: string, dir: 'deposit' | 'withdraw', amount: number) => void;
  onFundLegacy: (charId: string, templateId: string, amount: number, useTreasury: boolean) => void;
  onOpenSaveDrawer: () => void;
  onUrusKtp: (charId: string) => void;
}

type ArchiveSubTab = 'invest' | 'assets' | 'legacy' | 'archive';

function MiniPriceChart({ points, color }: { points: number[]; color: string }) {
  const safe = points.length >= 2 ? points : [points[0] ?? 10, points[0] ?? 10];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const range = Math.max(0.01, max - min);
  const poly = safe
    .map((v, i) => {
      const x = (i / (safe.length - 1)) * 100;
      const y = 32 - ((v - min) / range) * 26;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg viewBox="0 0 100 36" className="w-20 h-9 shrink-0 rounded border border-[var(--ink)]/25 bg-[var(--paper)]">
      <polyline fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" points={poly} />
    </svg>
  );
}

export function TabArchive({
  game,
  focused,
  uiMeta,
  onBuyCatalog,
  onSellHolding,
  onBuyProperty,
  onToggleRent,
  onBuyVehicle,
  onBuyStory,
  onTransferTreasury,
  onFundLegacy,
  onOpenSaveDrawer,
  onUrusKtp,
}: TabArchiveProps) {
  const [subTab, setSubTab] = useState<ArchiveSubTab>('invest');
  const [propLabel, setPropLabel] = useState('');
  const [treasuryAmt, setTreasuryAmt] = useState(5);

  const activeEra = game.futureEras.find((e) => e.id === game.currentFutureEraId);
  const availableInstruments = MARKET_INSTRUMENTS.filter((m) => m.launchYear <= game.currentYear);
  const availableProps = ASSETS_DATA.properties.filter((p) => p.launchYear <= game.currentYear);
  const availableVehicles = ASSETS_DATA.vehicles.filter((v) => v.launchYear <= game.currentYear);
  const lifePoints = uiMeta.lifeSnapshots[focused.id] ?? [];

  const propertyHoldings = focused.holdings.filter((h) => h.assetClass === 'property');
  const allChars = Object.values(game.characters);
  const locked = !canInvest(focused);
  const lockNotice = locked && (
    <div className="rounded-2xl border border-[var(--warm-border)] bg-[var(--surface)] p-3 text-xs font-bold">
      <p>🔒 {KTP_LOCK_TEXT}</p>
      {needsKtp(focused) && (
        <button type="button" onClick={() => onUrusKtp(focused.id)} className="mt-2 min-h-11 w-full rounded-xl bg-[var(--terracotta)] font-black text-white">
          Urus KTP
        </button>
      )}
    </div>
  );

  return (
    <div className="space-y-4 pb-6">
      <div className="grid grid-cols-4 gap-1">
        {([
          { id: 'invest', label: 'Pasar' },
          { id: 'assets', label: 'Aset' },
          { id: 'legacy', label: 'Legacy' },
          { id: 'archive', label: 'Arsip' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[44px] rounded-xl border-2 border-[var(--ink)] text-[11px] font-black ${
              subTab === t.id
                ? 'bg-[var(--riso-secondary)] text-[var(--riso-secondary-text)] riso-shadow-sm'
                : 'bg-[var(--paper-card)] text-[var(--ink)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* SUBTAB 1: INVESTASI REAL & FIRE */}
      {subTab === 'invest' && (
        <div className="space-y-3.5">
          {lockNotice}
          {/* Status FIRE */}
          <section className="riso-card rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-black uppercase text-[var(--ink-muted)]">Target Kebebasan Finansial (FIRE)</p>
                <h3 className="font-editorial text-lg font-black text-[var(--ink)]">
                  {focused.fireStatus.progressPct.toFixed(1)}%
                </h3>
              </div>
              {focused.fireStatus.isAchieved && <StampOverlay label="FIRE" tone="gold" rotateDeg={-5} />}
            </div>
            <div className="h-2.5 rounded-full border-2 border-[var(--ink)] bg-[var(--paper)] overflow-hidden">
              <div
                className="h-full bg-[var(--riso-gold)] transition-all"
                style={{ width: `${Math.min(100, focused.fireStatus.progressPct)}%` }}
              />
            </div>
            <div className="grid grid-cols-2 gap-2 text-[10.5px] font-bold text-[var(--ink-muted)]">
              <span>Kekayaan: <strong className="text-[var(--ink)]">{formatPPUAsCurrency(focused.fireStatus.totalNetWorthPPU, game.currency)}</strong></span>
              <span>Pasif/th: <strong className="text-[var(--riso-secondary)]">{formatPPUAsCurrency(focused.fireStatus.annualPassiveIncomePPU, game.currency)}</strong></span>
            </div>
          </section>

          {/* Portofolio Dimiliki */}
          {focused.holdings.length > 0 && (
            <section className="space-y-2">
              <p className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">Portofolio ({focused.holdings.length} posisi)</p>
              {focused.holdings.map((h) => {
                const asset = game.marketAssets.find((a) => a.id === h.assetId);
                const pnlPos = h.unrealizedPnLPPU >= 0;
                return (
                  <div key={h.id} className="riso-card-sm rounded-xl p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-black text-[var(--ink)] truncate">
                          {h.customLabel || h.symbol} · {h.quantity} unit
                        </div>
                        <div className="text-[10px] font-bold text-[var(--ink-muted)]">
                          Avg: {h.avgBuyPricePPU.toFixed(2)} · Kini: {h.currentPricePPU.toFixed(2)} PPU
                        </div>
                      </div>
                      <MiniPriceChart points={asset?.priceHistoryPPU ?? [h.avgBuyPricePPU, h.currentPricePPU]} color={pnlPos ? '#15803D' : '#B91C1C'} />
                    </div>
                    <div className="flex items-center justify-between text-[10.5px] font-black">
                      <span className={pnlPos ? 'text-[#15803D] dark:text-[#4ADE80]' : 'text-[var(--riso-danger)]'}>
                        P&L: {pnlPos ? '+' : ''}{h.unrealizedPnLPPU.toFixed(2)} ({pnlPos ? '+' : ''}{h.unrealizedPnLPct}%)
                      </span>
                      <span className="text-[var(--ink-muted)]">Yield: {h.totalYieldEarnedPPU.toFixed(2)}</span>
                    </div>
                    <div className="flex gap-1.5">
                      {h.assetClass === 'property' && (
                        <button
                          type="button"
                          onClick={() => onToggleRent(focused.id, h.id)}
                          className="flex-1 min-h-[38px] rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-tint)] text-[10px] font-black text-[var(--ink)]"
                        >
                          {h.isRented === false ? 'Ditempati' : 'Disewakan'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSellHolding(focused.id, h.id, h.quantity)}
                        className="flex-1 min-h-[38px] rounded-lg border-2 border-[var(--ink)] bg-[#FEE2E2] text-[#991B1B] text-[10.5px] font-black"
                      >
                        Jual Semua
                      </button>
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Pasar Tersedia */}
          <section className="space-y-2">
            <p className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">
              Instrumen Pasar ({availableInstruments.length})
            </p>
            {availableInstruments.map((entry) => {
              const live = game.marketAssets.find((a) => a.id === entry.id || a.symbol === entry.symbol);
              const price = live?.pricePPU ?? entry.basePricePPU;
              const prev = live?.previousPricePPU ?? price;
              const deltaPct = prev > 0 ? ((price - prev) / prev) * 100 : 0;
              return (
                <div key={entry.id} className="riso-card-sm rounded-xl p-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-black text-[var(--ink)]">{entry.symbol}</span>
                      <span className={`text-[10px] font-black ${deltaPct >= 0 ? 'text-[#15803D] dark:text-[#4ADE80]' : 'text-[var(--riso-danger)]'}`}>
                        {deltaPct >= 0 ? '▲' : '▼'} {Math.abs(deltaPct).toFixed(1)}%
                      </span>
                    </div>
                    <div className="text-[10.5px] font-bold text-[var(--ink-muted)] truncate">{entry.name}</div>
                    <div className="text-[10px] font-bold text-[var(--ink)]">
                      {formatPPUAsCurrency(price, game.currency)} · Yield {(entry.annualYieldRate * 100).toFixed(1)}%
                    </div>
                  </div>
                  <MiniPriceChart points={live?.priceHistoryPPU ?? [price, price]} color="var(--riso-secondary)" />
                  <button
                    type="button"
                    disabled={locked}
                    aria-label={locked ? `${entry.symbol} terkunci` : undefined}
                    onClick={() => onBuyCatalog(focused.id, entry, 1)}
                    className="shrink-0 min-h-[44px] px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--riso-accent)] text-[var(--riso-accent-text)] text-xs font-black disabled:opacity-40"
                  >
                    {locked ? '🔒' : 'Beli'}
                  </button>
                </div>
              );
            })}
          </section>
        </div>
      )}

      {/* SUBTAB 2: PROPERTI TANPA BATAS & KENDARAAN & KAS */}
      {subTab === 'assets' && (
        <div className="space-y-3.5">
          {/* Transfer Kas Keluarga */}
          <section className="riso-card rounded-2xl p-3.5 space-y-2.5">
            <h3 className="font-editorial text-base font-black text-[var(--ink)]">Kas Keluarga Bersama</h3>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                value={treasuryAmt}
                onChange={(e) => setTreasuryAmt(Math.max(1, Number(e.target.value)))}
                className="w-24 h-11 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] px-2 text-sm font-black text-[var(--ink)]"
              />
              <button
                type="button"
                onClick={() => onTransferTreasury(focused.id, 'deposit', treasuryAmt)}
                className="flex-1 min-h-[44px] rounded-xl border-2 border-[var(--ink)] bg-[var(--riso-secondary)] text-[var(--riso-secondary-text)] text-xs font-black"
              >
                Setor
              </button>
              <button
                type="button"
                onClick={() => onTransferTreasury(focused.id, 'withdraw', treasuryAmt)}
                className="flex-1 min-h-[44px] rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-tint)] text-[var(--ink)] text-xs font-black"
              >
                Tarik
              </button>
            </div>
          </section>

          {/* Properti Tanpa Batas */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">
                Properti (Dimiliki: {propertyHoldings.length} — Tanpa Batas 2 Unit!)
              </p>
            </div>
            {lockNotice}
            <input
              value={propLabel}
              onChange={(e) => setPropLabel(e.target.value)}
              placeholder="Label kustom (mis. Kos Kemang / Villa Ubud)"
              className="w-full h-10 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] px-3 text-xs font-bold text-[var(--ink)]"
            />
            {availableProps.map((prop) => (
              <div key={prop.id} className="riso-card-sm rounded-xl p-2.5 flex items-center gap-2.5">
                <AssetSilhouetteSVG assetId={prop.id} assetClass="property" year={game.currentYear} size={58} />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-black text-[var(--ink)] truncate">{prop.name}</div>
                  <div className="text-[10px] font-bold text-[var(--ink-muted)]">
                    {formatPPUAsCurrency(prop.pricePPU, game.currency)} · Sewa {(prop.annualYieldRate * 100).toFixed(1)}%/th
                  </div>
                </div>
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => {
                    onBuyProperty(focused.id, prop, propLabel || undefined);
                    setPropLabel('');
                  }}
                  className="shrink-0 min-h-[44px] px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--riso-accent)] text-[var(--riso-accent-text)] text-xs font-black disabled:opacity-40"
                >
                  {locked ? '🔒' : 'Beli'}
                </button>
              </div>
            ))}
          </section>

          {/* Kendaraan */}
          <section className="space-y-2">
            <p className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">
              Kendaraan ({uiMeta.ownedVehicles.length} dimiliki)
            </p>
            {availableVehicles.map((v) => (
              <div key={v.id} className="riso-card-sm rounded-xl p-2.5 flex items-center gap-2.5">
                <AssetSilhouetteSVG assetId={v.id} year={game.currentYear} size={58} />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-black text-[var(--ink)] truncate">{v.name}</div>
                  <div className="text-[10px] font-bold text-[var(--ink-muted)]">
                    {formatPPUAsCurrency(v.pricePPU, game.currency)} · +{v.happinessBonus} Bhg
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onBuyVehicle(focused.id, v.id)}
                  className="shrink-0 min-h-[44px] px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-tint)] text-[var(--ink)] text-xs font-black"
                >
                  Beli
                </button>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* SUBTAB 3: LEGACY PROJECTS & THINGS WITH A STORY */}
      {subTab === 'legacy' && (
        <div className="space-y-3.5">
          <section className="space-y-2">
            <p className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">Legacy Projects Dinasti</p>
            {LEGACY_PROJECT_TEMPLATES.map((tpl) => {
              const built = game.dynasty.legacyProjects.find((p) => p.type === tpl.type);
              const pct = built ? Math.min(100, (built.investedPPU / built.targetCostPPU) * 100) : 0;
              return (
                <div key={tpl.id} className="riso-card rounded-2xl p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-black text-[var(--ink)]">{tpl.name}</div>
                      <p className="text-[10px] font-bold text-[var(--ink-muted)] mt-0.5">{tpl.description}</p>
                    </div>
                    {built?.isCompleted && <StampOverlay label="LUNAS" tone="gold" />}
                  </div>
                  <div className="h-2 rounded-full border border-[var(--ink)] bg-[var(--paper)] overflow-hidden">
                    <div className="h-full bg-[var(--riso-secondary)]" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-bold text-[var(--ink-muted)]">
                    <span>{pct.toFixed(0)}%</span>
                    <span>Target {formatPPUAsCurrency(tpl.targetCostPPU, game.currency)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onFundLegacy(focused.id, tpl.id, 20, false)}
                      className="min-h-[40px] rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-tint)] text-[10.5px] font-black text-[var(--ink)]"
                    >
                      Setor 20 (Dompet)
                    </button>
                    <button
                      type="button"
                      onClick={() => onFundLegacy(focused.id, tpl.id, 20, true)}
                      className="min-h-[40px] rounded-lg border-2 border-[var(--ink)] bg-[var(--riso-secondary)] text-[var(--riso-secondary-text)] text-[10.5px] font-black"
                    >
                      Setor 20 (Kas Kel.)
                    </button>
                  </div>
                </div>
              );
            })}
          </section>

          <section className="space-y-2">
            <p className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">Things with a Story (Pusaka)</p>
            {ASSETS_DATA.thingsWithAStory.map((s) => {
              const owned = uiMeta.ownedStories.some((o) => o.storyId === s.id);
              return (
                <div key={s.id} className="riso-card-sm rounded-xl p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-black text-[var(--ink)]">{s.name}</div>
                    <p className="text-[10px] font-bold text-[var(--ink-muted)] leading-snug">{s.description}</p>
                    <span className="text-[10px] font-black text-[var(--riso-accent)]">
                      {formatPPUAsCurrency(s.pricePPU, game.currency)} · +{s.prestigeBonus} prestise
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={owned}
                    onClick={() => onBuyStory(focused.id, s.id)}
                    className="shrink-0 min-h-[42px] px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-tint)] text-[10.5px] font-black text-[var(--ink)] disabled:opacity-40"
                  >
                    {owned ? 'Dimiliki' : 'Koleksi'}
                  </button>
                </div>
              );
            })}
          </section>
        </div>
      )}

      {/* SUBTAB 4: YEARBOOK POLAROID, ERA PASSPORT, LIFE CHART, EXPORT/IMPORT */}
      {subTab === 'archive' && (
        <div className="space-y-3.5">
          {/* Life Chart SVG */}
          <section className="riso-card rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-base font-black text-[var(--ink)]">Life Chart · {focused.firstName}</h3>
              <span className="text-[10px] font-bold text-[var(--ink-muted)]">{lifePoints.length} th terekam</span>
            </div>
            {lifePoints.length >= 2 ? (
              <svg viewBox="0 0 280 96" className="w-full h-24 rounded-lg border-2 border-[var(--ink)] bg-[var(--paper)] p-1">
                <polyline
                  fill="none"
                  stroke="#15803D"
                  strokeWidth="2.6"
                  points={lifePoints.map((p, i) => `${(i / (lifePoints.length - 1)) * 270 + 5},${88 - (p.health / 100) * 78}`).join(' ')}
                />
                <polyline
                  fill="none"
                  stroke="#B45309"
                  strokeWidth="2.6"
                  points={lifePoints.map((p, i) => `${(i / (lifePoints.length - 1)) * 270 + 5},${88 - (p.happiness / 100) * 78}`).join(' ')}
                />
              </svg>
            ) : (
              <p className="text-xs font-bold text-[var(--ink-muted)]">Majukan beberapa tahun untuk melihat grafik perjalanan hidup.</p>
            )}
            <div className="flex gap-3 text-[10px] font-black">
              <span className="text-[#15803D] dark:text-[#4ADE80]">● Kesehatan</span>
              <span className="text-[#B45309] dark:text-[#FBBF24]">● Kebahagiaan</span>
            </div>

            {focused.traitSummaryAt18 && (
              <div className="rounded-xl border border-dashed border-[var(--ink)]/50 bg-[var(--paper-tint)] p-2.5 text-[11px] font-bold text-[var(--ink)]">
                {focused.traitSummaryAt18.summaryNote}
              </div>
            )}

            {/* Top traits */}
            <div className="flex flex-wrap gap-1 pt-1">
              {TRAIT_CATALOG.filter((t) => (focused.traits[t.id] ?? 0) >= 62).slice(0, 6).map((t) => (
                <span key={t.id} className="px-2 py-0.5 rounded-full border border-[var(--ink)] bg-[var(--paper-tint)] text-[10px] font-black text-[var(--ink)]">
                  {t.label} ({focused.traits[t.id]})
                </span>
              ))}
            </div>
          </section>

          {/* Era Passport Berstempel */}
          <section className="riso-card rounded-2xl p-3.5 space-y-2">
            <h3 className="font-editorial text-base font-black text-[var(--ink)]">Era Passport</h3>
            <div className="flex flex-wrap gap-2">
              {uiMeta.visitedEras.length === 0 ? (
                <StampOverlay label={`ERA ${game.currentYear}`} tone="teal" rotateDeg={-3} />
              ) : (
                uiMeta.visitedEras.map((e, idx) => (
                  <StampOverlay
                    key={e.id}
                    label={`${e.label} '${String(e.year).slice(-2)}`}
                    tone={e.kind === 'crisis' ? 'danger' : e.kind === 'future' ? 'teal' : 'gold'}
                    rotateDeg={idx % 2 === 0 ? -4 : 5}
                  />
                ))
              )}
            </div>
            {game.currency.redenominationHistory.length > 0 && (
              <p className="text-[10.5px] font-bold text-[var(--ink-muted)]">
                Redenominasi otomatis tercatat: {game.currency.redenominationHistory.length}x (daya beli PPU aman).
              </p>
            )}
          </section>

          {/* Yearbook Polaroid */}
          <section className="riso-card rounded-2xl p-3.5 space-y-2">
            <h3 className="font-editorial text-base font-black text-[var(--ink)]">Yearbook Polaroid</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {allChars.slice(0, 8).map((c, idx) => (
                <div
                  key={c.id}
                  className="bg-[#FFFDF8] text-[#1A1614] border-2 border-[#1A1614] p-2 pb-3 rounded-sm shadow-[3px_3px_0_0_#1A1614]"
                  style={{ transform: `rotate(${idx % 2 === 0 ? -1.5 : 1.5}deg)` }}
                >
                  <div className="flex justify-center bg-[#EFE8DA] py-1 rounded-xs">
                    <ModularAvatarSVG dna={c.dna} age={c.age} currentYear={game.currentYear} character={c} activeEra={activeEra} size={74} showFrame={false} deceased={!c.isAlive} />
                  </div>
                  <div className="mt-1.5 text-center font-editorial text-xs font-black truncate">
                    {c.firstName} {c.lastName}
                  </div>
                  <div className="text-center text-[9.5px] font-bold opacity-75">
                    {c.birthYear}–{c.deathYear ?? 'kini'} · Gen {c.generation}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <button
            type="button"
            onClick={onOpenSaveDrawer}
            className="w-full riso-btn rounded-xl bg-[var(--riso-accent)] text-[var(--riso-accent-text)] text-xs font-black uppercase tracking-wider"
          >
            Kelola 3 Slot & Export / Import JSON
          </button>
        </div>
      )}
    </div>
  );
}
