import {
  Candle,
  IndicatorSeries,
  MarketStructureType,
  SupportResistance,
  TechnicalIndicators,
} from '../types/trading';

export function calcEMA(values: number[], period: number): number[] {
  if (values.length === 0) return [];
  const k = 2 / (period + 1);
  const result: number[] = [];
  let ema = values[0];
  for (let i = 0; i < values.length; i++) {
    if (i < period) {
      // Seed with SMA over initial window up to i
      const slice = values.slice(0, i + 1);
      ema = slice.reduce((acc, v) => acc + v, 0) / slice.length;
    } else {
      ema = values[i] * k + ema * (1 - k);
    }
    result.push(ema);
  }
  return result;
}

export function calcSMA(values: number[], period: number): number[] {
  const result: number[] = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    const denom = Math.min(i + 1, period);
    result.push(sum / denom);
  }
  return result;
}

export function calcRSI(closes: number[], period = 14): number[] {
  if (closes.length === 0) return [];
  const rsi: number[] = new Array(closes.length).fill(50);
  if (closes.length <= period) return rsi;

  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) avgGain += diff;
    else avgLoss += Math.abs(diff);
  }
  avgGain /= period;
  avgLoss /= period;
  rsi[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? Math.abs(diff) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    if (avgLoss === 0) rsi[i] = 100;
    else if (avgGain === 0) rsi[i] = 0;
    else {
      const rs = avgGain / avgLoss;
      rsi[i] = 100 - 100 / (1 + rs);
    }
  }
  return rsi;
}

export function calcMACD(
  closes: number[],
  fast = 12,
  slow = 26,
  signalPeriod = 9
): { line: number[]; signal: number[]; histogram: number[] } {
  const emaFast = calcEMA(closes, fast);
  const emaSlow = calcEMA(closes, slow);
  const line = closes.map((_, i) => emaFast[i] - emaSlow[i]);
  const signal = calcEMA(line, signalPeriod);
  const histogram = line.map((v, i) => v - signal[i]);
  return { line, signal, histogram };
}

export function calcBollingerBands(
  closes: number[],
  period = 20,
  mult = 2
): { upper: number[]; middle: number[]; lower: number[] } {
  const middle = calcSMA(closes, period);
  const upper: number[] = [];
  const lower: number[] = [];

  for (let i = 0; i < closes.length; i++) {
    const start = Math.max(0, i - period + 1);
    const slice = closes.slice(start, i + 1);
    const mean = middle[i];
    const variance =
      slice.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / slice.length;
    const std = Math.sqrt(variance);
    upper.push(mean + mult * std);
    lower.push(mean - mult * std);
  }
  return { upper, middle, lower };
}

export function calcVWAP(candles: Candle[]): number[] {
  // Rolling anchored VWAP per 24-bar session window so it adapts cleanly across timeframes
  const result: number[] = [];
  const sessionWindow = 48;
  for (let i = 0; i < candles.length; i++) {
    const start = Math.max(0, i - sessionWindow + 1);
    let pvSum = 0;
    let volSum = 0;
    for (let j = start; j <= i; j++) {
      const typical = (candles[j].high + candles[j].low + candles[j].close) / 3;
      pvSum += typical * candles[j].volume;
      volSum += candles[j].volume;
    }
    result.push(volSum > 0 ? pvSum / volSum : candles[i].close);
  }
  return result;
}

export function calcATR(candles: Candle[], period = 14): number[] {
  if (candles.length === 0) return [];
  const tr: number[] = [candles[0].high - candles[0].low];
  for (let i = 1; i < candles.length; i++) {
    const prevClose = candles[i - 1].close;
    const curr = candles[i];
    tr.push(
      Math.max(
        curr.high - curr.low,
        Math.abs(curr.high - prevClose),
        Math.abs(curr.low - prevClose)
      )
    );
  }
  return calcEMA(tr, period);
}

export function detectSupportResistance(candles: Candle[]): SupportResistance {
  const window = candles.slice(-100);
  if (window.length < 10) {
    const last = candles[candles.length - 1]?.close ?? 0;
    return {
      supports: [last * 0.98],
      resistances: [last * 1.02],
      nearestSupport: last * 0.98,
      nearestResistance: last * 1.02,
    };
  }
  const lastClose = window[window.length - 1].close;
  const swingLows: number[] = [];
  const swingHighs: number[] = [];

  for (let i = 2; i < window.length - 2; i++) {
    const c = window[i];
    if (
      c.low <= window[i - 1].low &&
      c.low <= window[i - 2].low &&
      c.low <= window[i + 1].low &&
      c.low <= window[i + 2].low
    ) {
      swingLows.push(c.low);
    }
    if (
      c.high >= window[i - 1].high &&
      c.high >= window[i - 2].high &&
      c.high >= window[i + 1].high &&
      c.high >= window[i + 2].high
    ) {
      swingHighs.push(c.high);
    }
  }

  const supports = swingLows
    .filter((p) => p < lastClose)
    .sort((a, b) => b - a)
    .slice(0, 3);
  const resistances = swingHighs
    .filter((p) => p > lastClose)
    .sort((a, b) => a - b)
    .slice(0, 3);

  const minLow = Math.min(...window.map((c) => c.low));
  const maxHigh = Math.max(...window.map((c) => c.high));

  if (supports.length === 0) supports.push(Math.min(minLow, lastClose * 0.985));
  if (resistances.length === 0) resistances.push(Math.max(maxHigh, lastClose * 1.015));

  return {
    supports,
    resistances,
    nearestSupport: supports[0],
    nearestResistance: resistances[0],
  };
}

export function detectMarketStructure(candles: Candle[]): MarketStructureType {
  const recent = candles.slice(-40);
  if (recent.length < 16) return 'CONSOLIDATING';
  const highs: number[] = [];
  const lows: number[] = [];
  for (let i = 2; i < recent.length - 2; i++) {
    const c = recent[i];
    if (c.high > recent[i - 1].high && c.high > recent[i + 1].high) highs.push(c.high);
    if (c.low < recent[i - 1].low && c.low < recent[i + 1].low) lows.push(c.low);
  }
  if (highs.length >= 2 && lows.length >= 2) {
    const hh = highs[highs.length - 1] > highs[highs.length - 2];
    const hl = lows[lows.length - 1] > lows[lows.length - 2];
    const lh = highs[highs.length - 1] < highs[highs.length - 2];
    const ll = lows[lows.length - 1] < lows[lows.length - 2];
    if (hh && hl) return 'BULLISH_HH_HL';
    if (lh && ll) return 'BEARISH_LH_LL';
  }
  const firstClose = recent[0].close;
  const lastClose = recent[recent.length - 1].close;
  const pct = (lastClose - firstClose) / firstClose;
  if (pct > 0.018) return 'BULLISH_HH_HL';
  if (pct < -0.018) return 'BEARISH_LH_LL';
  return 'CONSOLIDATING';
}

export function computeIndicatorSeries(candles: Candle[]): IndicatorSeries {
  const closes = candles.map((c) => c.close);
  const ema20Arr = calcEMA(closes, 20);
  const ema50Arr = calcEMA(closes, 50);
  const ema200Arr = calcEMA(closes, 200);
  const bb = calcBollingerBands(closes, 20, 2);
  const vwapArr = calcVWAP(candles);
  const rsiArr = calcRSI(closes, 14);
  const macd = calcMACD(closes, 12, 26, 9);

  return {
    ema20: candles.map((c, i) => ({ time: c.time, value: ema20Arr[i] })),
    ema50: candles.map((c, i) => ({ time: c.time, value: ema50Arr[i] })),
    ema200: candles.map((c, i) => ({ time: c.time, value: ema200Arr[i] })),
    bbUpper: candles.map((c, i) => ({ time: c.time, value: bb.upper[i] })),
    bbLower: candles.map((c, i) => ({ time: c.time, value: bb.lower[i] })),
    vwap: candles.map((c, i) => ({ time: c.time, value: vwapArr[i] })),
    rsi14: candles.map((c, i) => ({ time: c.time, value: rsiArr[i] })),
    macd: candles.map((c, i) => ({
      time: c.time,
      line: macd.line[i],
      signal: macd.signal[i],
      histogram: macd.histogram[i],
    })),
  };
}

export function computeAllIndicators(candles: Candle[]): TechnicalIndicators {
  const last = candles[candles.length - 1];
  const closes = candles.map((c) => c.close);
  const vols = candles.map((c) => c.volume);
  const ema20Arr = calcEMA(closes, 20);
  const ema50Arr = calcEMA(closes, 50);
  const ema200Arr = calcEMA(closes, 200);
  const rsiArr = calcRSI(closes, 14);
  const macd = calcMACD(closes, 12, 26, 9);
  const bb = calcBollingerBands(closes, 20, 2);
  const vwapArr = calcVWAP(candles);
  const atrArr = calcATR(candles, 14);
  const volSma = calcSMA(vols, 20);

  const idx = candles.length - 1;
  const bbUpper = bb.upper[idx];
  const bbMiddle = bb.middle[idx];
  const bbLower = bb.lower[idx];
  const bbRange = Math.max(1e-9, bbUpper - bbLower);
  const atr14 = atrArr[idx] ?? last.close * 0.01;
  const avgVol = Math.max(1e-9, volSma[idx] ?? last.volume);

  return {
    ema20: ema20Arr[idx],
    ema50: ema50Arr[idx],
    ema200: ema200Arr[idx],
    rsi14: rsiArr[idx],
    macdLine: macd.line[idx],
    macdSignal: macd.signal[idx],
    macdHistogram: macd.histogram[idx],
    bbUpper,
    bbMiddle,
    bbLower,
    bbWidthPct: (bbRange / Math.max(1e-9, bbMiddle)) * 100,
    bbPercentB: (last.close - bbLower) / bbRange,
    vwap: vwapArr[idx],
    atr14,
    atrPct: (atr14 / Math.max(1e-9, last.close)) * 100,
    volumeRatio: last.volume / avgVol,
    structure: detectMarketStructure(candles),
    sr: detectSupportResistance(candles),
  };
}
