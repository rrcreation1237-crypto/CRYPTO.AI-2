import { TOP_20_PAIRS, PAIR_MAP, roundToTick, derivePairMeta } from '../data/topPairs';
import { PairMeta } from '../types/trading';
import { Candle, MarketRegime, MarketTicker, Timeframe } from '../types/trading';

export const TIMEFRAME_SECONDS: Record<Timeframe, number> = {
  '5m': 300,
  '15m': 900,
  '1h': 3600,
  '4h': 14400,
};

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: number): () => number {
  let s = seed || 123456789;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function classifyRegime(candles: Candle[], atrPct: number): MarketRegime {
  if (atrPct > 2.4) return 'HIGH_VOLATILITY';
  if (candles.length < 30) return 'RANGING';
  const start = candles[candles.length - 30].close;
  const end = candles[candles.length - 1].close;
  const movePct = ((end - start) / start) * 100;
  if (movePct > 2.0) return 'TRENDING_BULL';
  if (movePct < -2.0) return 'TRENDING_BEAR';
  return 'RANGING';
}

/**
 * Generates realistic multi-regime historical OHLCV candles ending at current time.
 * Uses deterministic PRNG seeded per symbol + timeframe so switching tabs preserves chart history.
 */
export function generateRealisticCandles(
  symbol: string,
  timeframe: Timeframe,
  count = 260,
  targetLastPrice?: number
): Candle[] {
  const meta = PAIR_MAP[symbol] ?? TOP_20_PAIRS[0];
  const stepSec = TIMEFRAME_SECONDS[timeframe];
  const nowSec = Math.floor(Date.now() / 1000);
  const alignedEnd = Math.floor(nowSec / stepSec) * stepSec;
  const rng = createRng(hashSeed(`${symbol}:${timeframe}:2026`));

  // Assign distinct market bias per symbol so scanner shows realistic LONG, SHORT, and NO_TRADE variety
  const symbolIdx = TOP_20_PAIRS.findIndex((p) => p.symbol === symbol);
  const regimePhase = symbolIdx % 5; // 0,1: bull trend; 2: bear trend; 3: ranging; 4: high-vol reversal

  const tfVolScale =
    timeframe === '5m'
      ? 0.0032
      : timeframe === '15m'
      ? 0.0055
      : timeframe === '1h'
      ? 0.011
      : 0.021;

  const rawPrices: number[] = [meta.basePrice * (0.94 + rng() * 0.08)];

  for (let i = 1; i < count; i++) {
    const prev = rawPrices[i - 1];
    let drift = 0;
    const progress = i / count;

    if (regimePhase === 0) {
      // Strong uptrend with pullback in last 20% then bounce
      drift = progress < 0.78 ? 0.0011 : progress < 0.9 ? -0.0014 : 0.0022;
    } else if (regimePhase === 1) {
      // Steady bullish continuation
      drift = 0.00085 + Math.sin(i / 14) * 0.0006;
    } else if (regimePhase === 2) {
      // Bearish breakdown structure
      drift = progress < 0.72 ? -0.0007 : -0.0018;
    } else if (regimePhase === 3) {
      // Choppy ranging consolidation (should trigger NO_TRADE often!)
      drift = Math.sin(i / 6) * 0.0012;
    } else {
      // Volatile spike + mean reversion
      drift = progress > 0.85 ? -0.0021 : Math.cos(i / 9) * 0.0015;
    }

    const noise = (rng() - 0.5) * 2 * tfVolScale;
    const next = Math.max(meta.tickSize * 10, prev * (1 + drift + noise));
    rawPrices.push(next);
  }

  // Optional anchor to live price
  const scaleFactor =
    targetLastPrice && targetLastPrice > 0
      ? targetLastPrice / rawPrices[rawPrices.length - 1]
      : 1;

  const candles: Candle[] = [];
  for (let i = 0; i < count; i++) {
    const close = roundToTick(rawPrices[i] * scaleFactor, symbol);
    const open =
      i === 0
        ? roundToTick(close * (1 + (rng() - 0.5) * tfVolScale * 0.6), symbol)
        : candles[i - 1].close;
    const wickUp = Math.abs(rng() * tfVolScale * 0.85);
    const wickDown = Math.abs(rng() * tfVolScale * 0.85);
    const high = roundToTick(Math.max(open, close) * (1 + wickUp), symbol);
    const low = roundToTick(Math.min(open, close) * (1 - wickDown), symbol);

    const bodyMove = Math.abs(close - open) / Math.max(1e-9, open);
    const baseBarVol =
      (meta.baselineVolumeM * 1_000_000) / (86400 / stepSec) / Math.max(1e-6, close);
    const spike = i > count - 6 && regimePhase !== 3 ? 1.35 + rng() * 0.7 : 0.6 + rng() * 0.9;
    const volume = Number((baseBarVol * spike * (1 + bodyMove * 28)).toFixed(2));

    candles.push({
      time: alignedEnd - (count - 1 - i) * stepSec,
      open,
      high,
      low,
      close,
      volume,
    });
  }

  return candles;
}

export function buildInitialTickers(): MarketTicker[] {
  const now = Date.now();
  return TOP_20_PAIRS.map((meta, idx) => {
    const rng = createRng(hashSeed(`ticker:${meta.symbol}`));
    const candles = generateRealisticCandles(meta.symbol, '1h', 60);
    const last = candles[candles.length - 1];
    const prev24 = candles[Math.max(0, candles.length - 25)];
    const change24h = Number((((last.close - prev24.close) / prev24.close) * 100).toFixed(2));
    const high24h = Math.max(...candles.slice(-24).map((c) => c.high));
    const low24h = Math.min(...candles.slice(-24).map((c) => c.low));
    const atrPct = Number((0.75 + rng() * 1.9).toFixed(2));
    const fundingBase = idx % 3 === 2 ? -0.00018 : 0.00012;
    const fundingRate = Number((fundingBase + (rng() - 0.45) * 0.00025).toFixed(6));
    const oiUsd = meta.baselineOiM * 1_000_000 * (0.94 + rng() * 0.14);
    const oiChange24h = Number(((rng() - 0.42) * 14).toFixed(2));
    const totalLiq = meta.baselineVolumeM * 1_000_000 * 0.0035 * (0.7 + rng() * 0.8);
    const longShare = change24h < 0 ? 0.68 : 0.34;

    return {
      ...meta,
      price: last.close,
      change24h,
      high24h,
      low24h,
      volume24h: meta.baselineVolumeM * 1_000_000 * (0.85 + rng() * 0.35),
      fundingRate,
      openInterest: oiUsd,
      oiChange24h,
      longLiquidation24h: Math.round(totalLiq * longShare),
      shortLiquidation24h: Math.round(totalLiq * (1 - longShare)),
      atrPct,
      regime: classifyRegime(candles, atrPct),
      lastUpdated: now,
    };
  });
}

export type FeedSourceMode = 'BINANCE_LIVE' | 'SIMULATED_LIVE';

interface BinanceTicker24h {
  symbol: string;
  lastPrice: string;
  priceChangePercent: string;
  highPrice: string;
  lowPrice: string;
  quoteVolume: string;
}

interface BinancePremiumIndex {
  symbol: string;
  lastFundingRate: string;
}

/**
 * Attempts to fetch live Binance USDT-M Futures tickers & funding rates.
 * Returns null cleanly if unreachable or geo-blocked so the UI falls back seamlessly.
 */
export interface BinanceExchangeSymbol {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  status: string;
  contractType: string;
  pricePrecision: number;
  quantityPrecision: number;
}

/**
 * Fetches Binance USDT-M Futures exchange info to discover all eligible trading pairs.
 * Returns an array of PairMeta derived from exchange symbols.
 */
export async function fetchBinanceExchangeInfo(): Promise<PairMeta[] | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch('https://fapi.binance.com/fapi/v1/exchangeInfo', {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as { symbols: BinanceExchangeSymbol[] };
    if (!data.symbols || !Array.isArray(data.symbols)) return null;

    const pairs: PairMeta[] = [];
    for (const s of data.symbols) {
      // Only USDT-M perpetual futures that are actively trading
      if (s.quoteAsset !== 'USDT') continue;
      if (s.status !== 'TRADING') continue;
      if (s.contractType !== 'PERPETUAL') continue;
      pairs.push(derivePairMeta(s));
    }
    return pairs.length > 0 ? pairs : null;
  } catch {
    return null;
  }
}
export async function fetchBinanceFuturesSnapshot(): Promise<
  Map<string, Partial<MarketTicker>> | null
> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const [tickerRes, fundingRes] = await Promise.all([
      fetch('https://fapi.binance.com/fapi/v1/ticker/24hr', { signal: controller.signal }),
      fetch('https://fapi.binance.com/fapi/v1/premiumIndex', { signal: controller.signal }),
    ]);
    clearTimeout(timer);

    if (!tickerRes.ok || !fundingRes.ok) return null;
    const tickers = (await tickerRes.json()) as BinanceTicker24h[];
    const fundings = (await fundingRes.json()) as BinancePremiumIndex[];

    const fundingMap = new Map<string, number>();
    for (const f of fundings) {
      fundingMap.set(f.symbol, Number(f.lastFundingRate));
    }

    const result = new Map<string, Partial<MarketTicker>>();
    for (const t of tickers) {
      // Include all USDT pairs that are in PAIR_MAP (dynamically populated)
      // or derive metadata on the fly
      if (!PAIR_MAP[t.symbol]) {
        // Derive basic metadata if not in PAIR_MAP
        const baseAsset = t.symbol.replace('USDT', '');
        // Skip non-standard symbols
        if (!/^[A-Z0-9]+$/.test(baseAsset)) continue;
      }
      result.set(t.symbol, {
        price: Number(t.lastPrice),
        change24h: Number(t.priceChangePercent),
        high24h: Number(t.highPrice),
        low24h: Number(t.lowPrice),
        volume24h: Number(t.quoteVolume),
        fundingRate: fundingMap.get(t.symbol) ?? 0.0001,
        lastUpdated: Date.now(),
      });
    }
    return result.size > 0 ? result : null;
  } catch {
    return null;
  }
}

export async function fetchBinanceKlines(
  symbol: string,
  timeframe: Timeframe,
  limit = 250
): Promise<Candle[] | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const url = `https://fapi.binance.com/fapi/v1/klines?symbol=${symbol}&interval=${timeframe}&limit=${limit}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const raw = (await res.json()) as Array<[number, string, string, string, string, string]>;
    if (!Array.isArray(raw) || raw.length < 50) return null;
    return raw.map((row) => ({
      time: Math.floor(row[0] / 1000),
      open: Number(row[1]),
      high: Number(row[2]),
      low: Number(row[3]),
      close: Number(row[4]),
      volume: Number(row[5]),
    }));
  } catch {
    return null;
  }
}

export function subscribeBinanceMiniTickers(
  onTick: (updates: Array<{ symbol: string; price: number; high: number; low: number; volume: number }>) => void,
  onStatus: (connected: boolean) => void
): () => void {
  let ws: WebSocket | null = null;
  let closed = false;

  try {
    ws = new WebSocket('wss://fstream.binance.com/stream?streams=!miniTicker@arr');
    ws.onopen = () => {
      if (!closed) onStatus(true);
    };
    ws.onmessage = (evt) => {
      if (closed) return;
      try {
        const parsed = JSON.parse(evt.data);
        const list = Array.isArray(parsed?.data) ? parsed.data : [];
        const updates: Array<{
          symbol: string;
          price: number;
          high: number;
          low: number;
          volume: number;
        }> = [];
        for (const item of list) {
          if (item?.s && PAIR_MAP[item.s]) {
            updates.push({
              symbol: item.s,
              price: Number(item.c),
              high: Number(item.h),
              low: Number(item.l),
              volume: Number(item.q),
            });
          }
        }
        if (updates.length > 0) onTick(updates);
      } catch {
        // Ignore malformed tick frames
      }
    };
    ws.onerror = () => {
      if (!closed) onStatus(false);
    };
    ws.onclose = () => {
      if (!closed) onStatus(false);
    };
  } catch {
    onStatus(false);
  }

  return () => {
    closed = true;
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
      ws.close();
    }
  };
}
