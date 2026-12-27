import type {
  Character,
  CountryCode,
  CurrencyCode,
  CurrencyState,
  FireStatus,
  FutureEra,
  Holding,
  MarketAsset,
  RedenominationEvent,
} from '../types/index.ts';
import { clamp, type DeterministicRNG, roundTo } from './rng.ts';

const CURRENCY_CONFIG: Record<CountryCode, { code: CurrencyCode; symbol: string; baseNominal1950: number }> = {
  ID: { code: 'IDR', symbol: 'Rp', baseNominal1950: 1_500 },
  US: { code: 'USD', symbol: '$', baseNominal1950: 500 },
  DE: { code: 'EUR', symbol: '€', baseNominal1950: 450 },
  USSR: { code: 'RUB', symbol: '₽', baseNominal1950: 600 },
  BR: { code: 'BRL', symbol: 'R$', baseNominal1950: 400 },
};

/**
 * Ambang redenominasi otomatis agar tampilan harga tidak pernah overflow
 * meski simulasi melaju hingga 2150+ atau lebih.
 */
const REDENOMINATION_THRESHOLD = 1_000_000;
const REDENOMINATION_FACTOR = 1_000;

export function createInitialCurrencyState(country: CountryCode, startYear: number): CurrencyState {
  const cfg = CURRENCY_CONFIG[country];
  // Estimasi kasar indeks awal dari 1950 ke startYear agar nominal awal terasa realistis
  const yearsSince1950 = Math.max(0, startYear - 1950);
  const approxAnnual = country === 'ID' ? 0.11 : 0.038;
  let nominal = cfg.baseNominal1950 * Math.pow(1 + approxAnnual, Math.min(yearsSince1950, 76));
  let denomExponent = 0;
  const history: RedenominationEvent[] = [];

  while (nominal >= REDENOMINATION_THRESHOLD) {
    nominal /= REDENOMINATION_FACTOR;
    const prev = denomExponent;
    denomExponent += 3;
    history.push({
      year: startYear,
      factor: REDENOMINATION_FACTOR,
      previousExponent: prev,
      newExponent: denomExponent,
      reason: 'Kalibrasi awal agar nominal mudah dibaca.',
    });
  }

  return {
    code: cfg.code,
    symbol: cfg.symbol,
    nominalPerPPU: roundTo(nominal, 2),
    denomExponent,
    lastInflationRate: approxAnnual,
    redenominationHistory: history,
  };
}

/**
 * Memperbarui indeks mata uang dengan inflasi tahunan dan memicu redenominasi
 * otomatis jika ambang keterbacaan terlewati. Daya beli (PPU) pemain tidak pernah hilang.
 */
export function advanceCurrencyWithInflation(
  currency: CurrencyState,
  inflationRate: number,
  year: number,
): { currency: CurrencyState; redenominations: RedenominationEvent[] } {
  const safeInflation = clamp(inflationRate, -0.08, 1.2);
  let nextNominal = currency.nominalPerPPU * (1 + safeInflation);
  let denomExponent = currency.denomExponent;
  const history = [...currency.redenominationHistory];
  const newEvents: RedenominationEvent[] = [];

  // Guard anti-underflow
  if (!Number.isFinite(nextNominal) || nextNominal < 0.01) {
    nextNominal = Math.max(1, currency.nominalPerPPU);
  }

  while (nextNominal >= REDENOMINATION_THRESHOLD) {
    nextNominal /= REDENOMINATION_FACTOR;
    const previousExponent = denomExponent;
    denomExponent += 3;
    const event: RedenominationEvent = {
      year,
      factor: REDENOMINATION_FACTOR,
      previousExponent,
      newExponent: denomExponent,
      reason: `Redenominasi otomatis ${currency.code} (1.000:1) untuk menjaga keterbacaan nominal.`,
    };
    history.push(event);
    newEvents.push(event);
  }

  return {
    currency: {
      ...currency,
      nominalPerPPU: roundTo(nextNominal, 4),
      denomExponent,
      lastInflationRate: roundTo(safeInflation, 4),
      redenominationHistory: history.slice(-25),
    },
    redenominations: newEvents,
  };
}

/** Mengubah nilai PPU internal ke tampilan mata uang lokal yang rapi. */
export function formatPPUAsCurrency(ppu: number, currency: CurrencyState): string {
  const nominal = ppu * currency.nominalPerPPU;
  const abs = Math.abs(nominal);
  const sign = nominal < 0 ? '-' : '';

  const suffix =
    currency.denomExponent > 0 ? ` (New ${currency.denomExponent / 3}x)` : '';

  if (abs >= 1_000_000_000) {
    return `${sign}${currency.symbol} ${(abs / 1_000_000_000).toFixed(2)}M${suffix}`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${currency.symbol} ${(abs / 1_000_000).toFixed(2)}jt${suffix}`;
  }
  if (abs >= 1_000) {
    return `${sign}${currency.symbol} ${Math.round(abs).toLocaleString('id-ID')}${suffix}`;
  }
  return `${sign}${currency.symbol} ${abs.toFixed(0)}${suffix}`;
}

export function createInitialMarketAssets(startYear: number): MarketAsset[] {
  const baseCatalog: Omit<MarketAsset, 'previousPricePPU' | 'priceHistoryPPU'>[] = [
    {
      id: 'idx_bluechip',
      symbol: 'NUSX',
      name: 'Indeks Saham Nusantara',
      assetClass: 'equity',
      launchYear: 1950,
      pricePPU: 12,
      expectedAnnualReturn: 0.085,
      volatility: 0.17,
      annualYieldRate: 0.025,
      unlimitedUnits: true,
    },
    {
      id: 'gov_bond',
      symbol: 'OBLG',
      name: 'Obligasi Negara Ritel',
      assetClass: 'bond',
      launchYear: 1950,
      pricePPU: 10,
      expectedAnnualReturn: 0.032,
      volatility: 0.04,
      annualYieldRate: 0.045,
      unlimitedUnits: true,
    },
    {
      id: 'gold_bar',
      symbol: 'EMAS',
      name: 'Emas Batangan Antam',
      assetClass: 'commodity',
      launchYear: 1950,
      pricePPU: 15,
      expectedAnnualReturn: 0.042,
      volatility: 0.1,
      annualYieldRate: 0,
      unlimitedUnits: true,
    },
    {
      id: 'prop_house',
      symbol: 'RMH',
      name: 'Rumah Tinggal / Kontrakan',
      assetClass: 'property',
      launchYear: 1950,
      pricePPU: 65,
      expectedAnnualReturn: 0.048,
      volatility: 0.075,
      annualYieldRate: 0.055,
      unlimitedUnits: true, // Tidak dibatasi 2 unit!
    },
    {
      id: 'prop_villa',
      symbol: 'VILA',
      name: 'Villa & Lahan Produktif',
      assetClass: 'property',
      launchYear: 1950,
      pricePPU: 140,
      expectedAnnualReturn: 0.056,
      volatility: 0.095,
      annualYieldRate: 0.068,
      unlimitedUnits: true, // Tidak dibatasi 2 unit!
    },
    {
      id: 'crypto_btc',
      symbol: 'KPTN',
      name: 'Aset Kripto Global',
      assetClass: 'crypto',
      launchYear: 2010,
      pricePPU: 22,
      expectedAnnualReturn: 0.14,
      volatility: 0.45,
      annualYieldRate: 0,
      unlimitedUnits: true,
    },
  ];

  return baseCatalog.map((a) => ({
    ...a,
    previousPricePPU: a.pricePPU,
    priceHistoryPPU: [a.pricePPU],
    pricePPU: startYear > a.launchYear ? roundTo(a.pricePPU * (1 + Math.min(0.6, (startYear - a.launchYear) * 0.008)), 2) : a.pricePPU,
  }));
}

export function injectFutureEraAssets(
  currentAssets: readonly MarketAsset[],
  era: FutureEra,
): MarketAsset[] {
  const existingIds = new Set(currentAssets.map((a) => a.id));
  const additions: MarketAsset[] = [];

  for (const def of era.newAssets) {
    if (existingIds.has(def.id)) continue;
    additions.push({
      id: def.id,
      symbol: def.symbol,
      name: def.name,
      assetClass: def.assetClass,
      launchYear: era.startYear,
      pricePPU: def.basePricePPU,
      previousPricePPU: def.basePricePPU,
      expectedAnnualReturn: def.expectedReturn,
      volatility: def.volatility,
      annualYieldRate: def.yieldRate,
      unlimitedUnits: true,
      priceHistoryPPU: [def.basePricePPU],
      originFutureEraId: era.id,
    });
  }

  return additions.length > 0 ? [...currentAssets, ...additions] : [...currentAssets];
}

export function advanceMarketPrices(
  assets: readonly MarketAsset[],
  year: number,
  marketReturnBias: number,
  rng: DeterministicRNG,
): MarketAsset[] {
  return assets.map((asset) => {
    if (year < asset.launchYear) return asset;
    if (asset.delistYear !== undefined && year > asset.delistYear) return asset;

    const prevPrice = asset.pricePPU;
    const shock = rng.normal(0, asset.volatility);
    const totalReturn = clamp(asset.expectedAnnualReturn + marketReturnBias + shock, -0.65, 0.95);
    const nextPrice = roundTo(clamp(prevPrice * (1 + totalReturn), 0.25, 1_000_000), 3);

    const history = [...asset.priceHistoryPPU, nextPrice].slice(-30);
    return {
      ...asset,
      previousPricePPU: prevPrice,
      pricePPU: nextPrice,
      priceHistoryPPU: history,
    };
  });
}

/**
 * Menyelaraskan semua holding dengan harga pasar terbaru, menghitung unrealized P&L,
 * serta membayarkan dividen/pendapatan sewa tahunan ke Dompet Pribadi.
 */
export function syncHoldingsAndPayYield(
  character: Character,
  assets: readonly MarketAsset[],
): { character: Character; annualPassiveIncomePPU: number } {
  const assetMap = new Map(assets.map((a) => [a.id, a]));
  let annualPassiveIncomePPU = 0;

  const updatedHoldings: Holding[] = character.holdings.map((holding) => {
    const asset = assetMap.get(holding.assetId);
    const currentPricePPU = asset ? asset.pricePPU : holding.currentPricePPU;
    const marketValuePPU = roundTo(holding.quantity * currentPricePPU, 3);
    const unrealizedPnLPPU = roundTo(
      (currentPricePPU - holding.avgBuyPricePPU) * holding.quantity,
      3,
    );
    const costBasis = holding.avgBuyPricePPU * holding.quantity;
    const unrealizedPnLPct = costBasis > 0 ? roundTo((unrealizedPnLPPU / costBasis) * 100, 2) : 0;

    const canEarnYield =
      holding.assetClass !== 'property' || holding.isRented !== false;
    const annualYieldRate = asset?.annualYieldRate ?? 0;
    const lastAnnualYieldPPU = canEarnYield
      ? roundTo(marketValuePPU * annualYieldRate, 3)
      : 0;

    annualPassiveIncomePPU += lastAnnualYieldPPU;

    return {
      ...holding,
      currentPricePPU,
      marketValuePPU,
      unrealizedPnLPPU,
      unrealizedPnLPct,
      lastAnnualYieldPPU,
      totalYieldEarnedPPU: roundTo(holding.totalYieldEarnedPPU + lastAnnualYieldPPU, 3),
    };
  });

  const nextCash = roundTo(character.personalCashPPU + annualPassiveIncomePPU, 3);
  const holdingsValue = updatedHoldings.reduce((acc, h) => acc + h.marketValuePPU, 0);
  const netWorth = roundTo(nextCash + holdingsValue - character.personalDebtPPU, 3);

  const fireStatus = computeFireStatus(
    character.fireStatus,
    character.annualLivingExpensePPU,
    annualPassiveIncomePPU,
    netWorth,
    character.birthYear + character.age,
  );

  return {
    character: {
      ...character,
      personalCashPPU: nextCash,
      holdings: updatedHoldings,
      fireStatus,
    },
    annualPassiveIncomePPU: roundTo(annualPassiveIncomePPU, 3),
  };
}

export function computeFireStatus(
  previous: FireStatus,
  annualLivingExpensePPU: number,
  annualPassiveIncomePPU: number,
  totalNetWorthPPU: number,
  currentYear: number,
): FireStatus {
  const safeExpense = Math.max(1, annualLivingExpensePPU);
  const fireNumberPPU = roundTo(safeExpense * 25, 2);
  const progressPct = roundTo(clamp((totalNetWorthPPU / fireNumberPPU) * 100, 0, 999), 1);
  const achievesNow =
    annualPassiveIncomePPU >= safeExpense || totalNetWorthPPU >= fireNumberPPU;
  const isAchieved = previous.isAchieved || achievesNow;

  return {
    isAchieved,
    annualLivingExpensePPU: roundTo(safeExpense, 2),
    annualPassiveIncomePPU: roundTo(annualPassiveIncomePPU, 2),
    totalNetWorthPPU: roundTo(totalNetWorthPPU, 2),
    fireNumberPPU,
    progressPct,
    achievedYear: previous.achievedYear ?? (achievesNow ? currentYear : undefined),
  };
}

/**
 * Membeli aset (tanpa batas 2 unit properti) & memperbarui avgBuyPricePPU secara akurat.
 */
export function buyAssetForCharacter(
  character: Character,
  asset: MarketAsset,
  quantity: number,
  year: number,
  customLabel?: string,
): { ok: boolean; character: Character; error?: string } {
  const qty = roundTo(quantity, 4);
  if (qty <= 0) {
    return { ok: false, character, error: 'Jumlah pembelian harus lebih dari 0.' };
  }
  const totalCost = roundTo(asset.pricePPU * qty, 3);
  if (character.personalCashPPU < totalCost) {
    return { ok: false, character, error: 'Saldo dompet pribadi tidak mencukupi.' };
  }

  // Untuk properti berlabel khusus, buat entry terpisah agar koleksi properti tak terbatas bisa dilabeli
  const matchIdx =
    asset.assetClass === 'property' && customLabel
      ? -1
      : character.holdings.findIndex((h) => h.assetId === asset.id);

  const holdings = [...character.holdings];
  if (matchIdx >= 0) {
    const existing = holdings[matchIdx];
    const newQty = roundTo(existing.quantity + qty, 4);
    const newAvg = roundTo(
      (existing.avgBuyPricePPU * existing.quantity + totalCost) / newQty,
      4,
    );
    const marketValue = roundTo(newQty * asset.pricePPU, 3);
    const pnl = roundTo((asset.pricePPU - newAvg) * newQty, 3);
    const costBasis = newAvg * newQty;
    holdings[matchIdx] = {
      ...existing,
      quantity: newQty,
      avgBuyPricePPU: newAvg,
      currentPricePPU: asset.pricePPU,
      marketValuePPU: marketValue,
      unrealizedPnLPPU: pnl,
      unrealizedPnLPct: costBasis > 0 ? roundTo((pnl / costBasis) * 100, 2) : 0,
    };
  } else {
    const newHolding: Holding = {
      id: `hold_${asset.id}_${year}_${holdings.length + 1}`,
      assetId: asset.id,
      symbol: asset.symbol,
      assetClass: asset.assetClass,
      quantity: qty,
      avgBuyPricePPU: asset.pricePPU,
      currentPricePPU: asset.pricePPU,
      marketValuePPU: totalCost,
      unrealizedPnLPPU: 0,
      unrealizedPnLPct: 0,
      totalYieldEarnedPPU: 0,
      lastAnnualYieldPPU: 0,
      customLabel,
      acquiredYear: year,
      isRented: asset.assetClass === 'property' ? true : undefined,
    };
    holdings.push(newHolding);
  }

  return {
    ok: true,
    character: {
      ...character,
      personalCashPPU: roundTo(character.personalCashPPU - totalCost, 3),
      holdings,
    },
  };
}

/**
 * Menjual sebagian atau seluruh holding berdasarkan ID holding.
 */
export function sellHoldingForCharacter(
  character: Character,
  holdingId: string,
  asset: MarketAsset,
  quantity: number,
): { ok: boolean; character: Character; proceedsPPU: number; realizedPnLPPU: number; error?: string } {
  const idx = character.holdings.findIndex((h) => h.id === holdingId);
  if (idx < 0) {
    return { ok: false, character, proceedsPPU: 0, realizedPnLPPU: 0, error: 'Aset tidak ditemukan di portofolio.' };
  }
  const existing = character.holdings[idx];
  const qty = roundTo(Math.min(quantity, existing.quantity), 4);
  if (qty <= 0) {
    return { ok: false, character, proceedsPPU: 0, realizedPnLPPU: 0, error: 'Jumlah penjualan harus > 0.' };
  }

  const proceedsPPU = roundTo(qty * asset.pricePPU, 3);
  const realizedPnLPPU = roundTo((asset.pricePPU - existing.avgBuyPricePPU) * qty, 3);
  const remainingQty = roundTo(existing.quantity - qty, 4);

  const holdings = [...character.holdings];
  if (remainingQty <= 0.0001) {
    holdings.splice(idx, 1);
  } else {
    const marketValue = roundTo(remainingQty * asset.pricePPU, 3);
    const pnl = roundTo((asset.pricePPU - existing.avgBuyPricePPU) * remainingQty, 3);
    const costBasis = existing.avgBuyPricePPU * remainingQty;
    holdings[idx] = {
      ...existing,
      quantity: remainingQty,
      currentPricePPU: asset.pricePPU,
      marketValuePPU: marketValue,
      unrealizedPnLPPU: pnl,
      unrealizedPnLPct: costBasis > 0 ? roundTo((pnl / costBasis) * 100, 2) : 0,
    };
  }

  return {
    ok: true,
    character: {
      ...character,
      personalCashPPU: roundTo(character.personalCashPPU + proceedsPPU, 3),
      holdings,
    },
    proceedsPPU,
    realizedPnLPPU,
  };
}
