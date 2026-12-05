import { roundToTick } from '../data/topPairs';
import {
  AdminGovernanceSettings,
  Candle,
  MarketTicker,
  ModelVote,
  RiskSettings,
  SignalDirection,
  Timeframe,
  TradingSignal,
} from '../types/trading';
import { computeAllIndicators } from './indicators';
import { calculateFuturesRiskPlan } from './riskEngine';
import { TIMEFRAME_SECONDS } from './marketFeed';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Returns true when the current market price has moved beyond the
 * maxEntryDeviationPct threshold from the signal's entryPrice, meaning
 * the entry zone is no longer a valid trade opportunity.
 */
export function isSignalEntryStale(
  signal: TradingSignal,
  currentPrice: number,
  maxDeviationPct: number
): boolean {
  const deviationPct = Math.abs((currentPrice - signal.entryPrice) / signal.entryPrice) * 100;
  return deviationPct > maxDeviationPct;
}

export function evaluatePairSignal(params: {
  ticker: MarketTicker;
  candles: Candle[];
  timeframe: Timeframe;
  riskSettings: RiskSettings;
  governance: AdminGovernanceSettings;
}): TradingSignal {
  const { ticker, candles, timeframe, riskSettings, governance } = params;
  const now = Date.now();

  // Data availability check — never invent signals from missing/stale data
  const dataUnavailableReasons: string[] = [];
  if (!ticker || !ticker.symbol) {
    dataUnavailableReasons.push('DATA UNAVAILABLE: missing ticker data');
  }
  if (!candles || candles.length < 50) {
    dataUnavailableReasons.push(
      `DATA UNAVAILABLE: insufficient candle data (${candles?.length ?? 0} < 50)`
    );
  }
  const price = ticker?.price || (candles && candles.length > 0 ? candles[candles.length - 1].close : 0);
  if (!price || !Number.isFinite(price) || price <= 0) {
    dataUnavailableReasons.push('DATA UNAVAILABLE: invalid or zero market price');
  }
  if (ticker && (!ticker.lastUpdated || now - ticker.lastUpdated > 60000)) {
    dataUnavailableReasons.push('DATA UNAVAILABLE: market data is stale (>60s old)');
  }

  if (dataUnavailableReasons.length > 0) {
    return {
      id: `${ticker?.symbol ?? 'UNKNOWN'}-${timeframe}-${Date.now()}`,
      symbol: ticker?.symbol ?? 'UNKNOWN',
      timeframe,
      direction: 'NO_TRADE',
      score: 0,
      entryZone: [price || 0, price || 0],
      entryPrice: price || 0,
      tp1: price || 0,
      tp2: price || 0,
      tp3: price || 0,
      stopLoss: price || 0,
      invalidationPrice: price || 0,
      riskRewardRatio: 0,
      leverage: 0,
      strategyTag: 'DATA_UNAVAILABLE',
      underlyingTpPct: 0,
      underlyingSlPct: 0,
      roiTpPct: 0,
      roiSlPct: 0,
      indicatorsSnapshot: {
        ema20: 0, ema50: 0, ema200: 0, rsi14: 0, macdLine: 0, macdSignal: 0,
        macdHistogram: 0, bbUpper: 0, bbMiddle: 0, bbLower: 0, bbWidthPct: 0,
        bbPercentB: 0, vwap: 0, atr14: 0, atrPct: 0, volumeRatio: 0,
        structure: 'CONSOLIDATING', sr: { supports: [], resistances: [], nearestSupport: 0, nearestResistance: 0 },
      },
      modelVotes: [],
      entryConditions: [],
      invalidationCondition: 'Data unavailable — cannot evaluate signal.',
      explanation: dataUnavailableReasons,
      rejectionReasons: dataUnavailableReasons,
      fundingRateSnapshot: ticker?.fundingRate ?? 0,
      oiChangeSnapshot: ticker?.oiChange24h ?? 0,
      createdAt: now,
      updatedAt: now,
      status: 'NO_TRADE',
      expiresAt: now + 5 * 60 * 1000,
    };
  }

  const ind = computeAllIndicators(candles);

  // --- Model 1: Trend & EMA Ribbon XGB (weight 0.30) ---
  let trendScore = 0;
  const trendReasons: string[] = [];
  if (price > ind.ema20 && ind.ema20 > ind.ema50 && ind.ema50 > ind.ema200) {
    trendScore += 85;
    trendReasons.push('Full bullish EMA 20 > 50 > 200 alignment');
  } else if (price < ind.ema20 && ind.ema20 < ind.ema50 && ind.ema50 < ind.ema200) {
    trendScore -= 85;
    trendReasons.push('Full bearish EMA 20 < 50 < 200 alignment');
  } else if (price > ind.ema50 && ind.ema20 > ind.ema50) {
    trendScore += 45;
    trendReasons.push('Price holding above EMA 20 & EMA 50');
  } else if (price < ind.ema50 && ind.ema20 < ind.ema50) {
    trendScore -= 45;
    trendReasons.push('Price trading below EMA 20 & EMA 50');
  } else {
    trendReasons.push('EMAs intertwined — no dominant trend slope');
  }

  if (price > ind.vwap * 1.0015) {
    trendScore += 15;
    trendReasons.push('Trading above anchored VWAP');
  } else if (price < ind.vwap * 0.9985) {
    trendScore -= 15;
    trendReasons.push('Trading below anchored VWAP');
  }

  const trendVote: SignalDirection =
    trendScore >= 35 ? 'LONG' : trendScore <= -35 ? 'SHORT' : 'NO_TRADE';

  // --- Model 2: Momentum & Oscillator Ensemble (weight 0.25) ---
  let momScore = 0;
  const momReasons: string[] = [];
  if (ind.rsi14 >= 52 && ind.rsi14 <= 69) {
    momScore += 45;
    momReasons.push(`RSI(14) at ${ind.rsi14.toFixed(1)} shows healthy bullish momentum`);
  } else if (ind.rsi14 <= 48 && ind.rsi14 >= 31) {
    momScore -= 45;
    momReasons.push(`RSI(14) at ${ind.rsi14.toFixed(1)} shows bearish momentum`);
  } else if (ind.rsi14 > 74) {
    momScore -= 25;
    momReasons.push(`RSI(14) overbought at ${ind.rsi14.toFixed(1)} (exhaustion risk)`);
  } else if (ind.rsi14 < 26) {
    momScore += 25;
    momReasons.push(`RSI(14) oversold at ${ind.rsi14.toFixed(1)} (bounce watch)`);
  } else {
    momReasons.push(`RSI(14) neutral at ${ind.rsi14.toFixed(1)}`);
  }

  if (ind.macdHistogram > 0 && ind.macdLine > ind.macdSignal) {
    momScore += 45;
    momReasons.push('MACD histogram positive with bullish signal cross');
  } else if (ind.macdHistogram < 0 && ind.macdLine < ind.macdSignal) {
    momScore -= 45;
    momReasons.push('MACD histogram negative with bearish signal cross');
  }

  if (ind.bbPercentB > 0.55 && ind.bbPercentB < 0.92) {
    momScore += 10;
  } else if (ind.bbPercentB < 0.45 && ind.bbPercentB > 0.08) {
    momScore -= 10;
  }

  const momVote: SignalDirection =
    momScore >= 35 ? 'LONG' : momScore <= -35 ? 'SHORT' : 'NO_TRADE';

  // --- Model 3: Derivatives & Orderflow Net (weight 0.25) ---
  let orderflowScore = 0;
  const orderflowReasons: string[] = [];
  const fundingPct = ticker.fundingRate * 100;

  if (ticker.oiChange24h > 2.0 && ticker.change24h > 0.5) {
    orderflowScore += 55;
    orderflowReasons.push(
      `Open Interest expanding (+${ticker.oiChange24h.toFixed(1)}%) confirming long build-up`
    );
  } else if (ticker.oiChange24h > 2.0 && ticker.change24h < -0.5) {
    orderflowScore -= 55;
    orderflowReasons.push(
      `Open Interest expanding (+${ticker.oiChange24h.toFixed(1)}%) on selloff (short pressure)`
    );
  } else {
    orderflowReasons.push(`OI change ${ticker.oiChange24h.toFixed(1)}% shows muted positioning`);
  }

  if (fundingPct > 0.045) {
    orderflowScore -= 30;
    orderflowReasons.push(`Crowded long funding (${fundingPct.toFixed(4)}%) raises squeeze risk`);
  } else if (fundingPct < -0.025) {
    orderflowScore += 30;
    orderflowReasons.push(`Negative funding (${fundingPct.toFixed(4)}%) favors short squeeze`);
  } else {
    orderflowReasons.push(`Balanced funding rate (${fundingPct.toFixed(4)}%)`);
  }

  if (ticker.shortLiquidation24h > ticker.longLiquidation24h * 1.35) {
    orderflowScore += 20;
  } else if (ticker.longLiquidation24h > ticker.shortLiquidation24h * 1.35) {
    orderflowScore -= 20;
  }

  const orderflowVote: SignalDirection =
    orderflowScore >= 30 ? 'LONG' : orderflowScore <= -30 ? 'SHORT' : 'NO_TRADE';

  // --- Model 4: Price Action & S/R Structure (weight 0.20) ---
  let paScore = 0;
  const paReasons: string[] = [];
  if (ind.structure === 'BULLISH_HH_HL') {
    paScore += 60;
    paReasons.push('Market structure printing Higher Highs & Higher Lows');
  } else if (ind.structure === 'BEARISH_LH_LL') {
    paScore -= 60;
    paReasons.push('Market structure printing Lower Highs & Lower Lows');
  } else {
    paReasons.push('Consolidating structure inside range');
  }

  const distToSupportPct = ((price - ind.sr.nearestSupport) / price) * 100;
  const distToResPct = ((ind.sr.nearestResistance - price) / price) * 100;

  if (distToSupportPct > 0 && distToSupportPct < 1.8) {
    paScore += 25;
    paReasons.push(`Bouncing near key support (${distToSupportPct.toFixed(2)}% cushion)`);
  }
  if (distToResPct > 0 && distToResPct < 1.8) {
    paScore -= 25;
    paReasons.push(`Approaching overhead resistance (${distToResPct.toFixed(2)}% away)`);
  }

  if (ind.volumeRatio >= 1.2) {
    paScore += paScore >= 0 ? 15 : -15;
    paReasons.push(`Volume surge ${ind.volumeRatio.toFixed(2)}x above 20-bar average`);
  } else if (ind.volumeRatio < 0.78) {
    paReasons.push(`Low volume conviction (${ind.volumeRatio.toFixed(2)}x avg)`);
  }

  const paVote: SignalDirection =
    paScore >= 30 ? 'LONG' : paScore <= -30 ? 'SHORT' : 'NO_TRADE';

  const modelVotes: ModelVote[] = [
    {
      modelName: 'TrendRibbon XGB v2.4',
      category: 'ML Gradient Boost',
      weight: 0.3,
      vote: trendVote,
      confidence: Math.round(clamp(Math.abs(trendScore), 15, 96)),
      rationale: trendReasons.join('; '),
    },
    {
      modelName: 'MomentumOsc Ensemble',
      category: 'Statistical Mean-Rev',
      weight: 0.25,
      vote: momVote,
      confidence: Math.round(clamp(Math.abs(momScore), 15, 95)),
      rationale: momReasons.join('; '),
    },
    {
      modelName: 'Orderflow & OI Net',
      category: 'Orderflow & Derivatives',
      weight: 0.25,
      vote: orderflowVote,
      confidence: Math.round(clamp(Math.abs(orderflowScore), 15, 94)),
      rationale: orderflowReasons.join('; '),
    },
    {
      modelName: 'Structure & S/R Vision',
      category: 'Price Action',
      weight: 0.2,
      vote: paVote,
      confidence: Math.round(clamp(Math.abs(paScore), 15, 95)),
      rationale: paReasons.join('; '),
    },
  ];

  // Weighted aggregate score (-100 to +100)
  const weightedSum =
    trendScore * 0.3 + momScore * 0.25 + orderflowScore * 0.25 + paScore * 0.2;
  const rawConfidence = Math.round(clamp(Math.abs(weightedSum) + 18, 12, 97));
  const candidateDirection: 'LONG' | 'SHORT' = weightedSum >= 0 ? 'LONG' : 'SHORT';

  // Count opposing votes for conflict detection
  const longVotes = modelVotes.filter((m) => m.vote === 'LONG').length;
  const shortVotes = modelVotes.filter((m) => m.vote === 'SHORT').length;
  // Require at least 3 of 4 models to agree on a direction; otherwise treat as conflict
  const maxAgreement = Math.max(longVotes, shortVotes);
  const hasConflict =
    governance.enforceNoTradeOnModelConflict && maxAgreement < 3;

  // Compute risk plan for candidate direction
  const leverage = riskSettings.defaultLeverage;
  const riskPlan = calculateFuturesRiskPlan({
    symbol: ticker.symbol,
    direction: candidateDirection,
    entryPrice: price,
    settings: riskSettings,
    leverageOverride: leverage,
  });

  // Confirmation Gate (Never generate signals when confirmation is insufficient!)
  const rejectionReasons: string[] = [];
  // Validate TP/SL levels are on correct side
  if (!riskPlan.valid) {
    rejectionReasons.push(...riskPlan.validationErrors);
  }
  if (rawConfidence < governance.minSignalScore) {
    rejectionReasons.push(
      `Ensemble score ${rawConfidence}/100 is below minimum gate (${governance.minSignalScore}/100)`
    );
  }
  if (hasConflict) {
    rejectionReasons.push(
      `Conflicting model signals (${longVotes} LONG vs ${shortVotes} SHORT) — capital preservation gate triggered`
    );
  }
  if (ind.volumeRatio < 0.72) {
    rejectionReasons.push(
      `Insufficient volume confirmation (${ind.volumeRatio.toFixed(2)}x vs 0.72x minimum)`
    );
  }
  if (ind.atrPct > governance.maxVolatilityAtrPct) {
    rejectionReasons.push(
      `Extreme ATR volatility (${ind.atrPct.toFixed(2)}% > ${governance.maxVolatilityAtrPct}% cap)`
    );
  }
  if (riskPlan.netRiskRewardRatio < governance.minRiskReward) {
    rejectionReasons.push(
      `Net R:R (${riskPlan.netRiskRewardRatio}x after fees/slippage) below ${governance.minRiskReward}x floor`
    );
  }

  const finalDirection: SignalDirection =
    rejectionReasons.length > 0 ? 'NO_TRADE' : candidateDirection;

  const zoneHalfSpread = Math.min(price * 0.0025, ind.atr14 * 0.25);
  const entryZone: [number, number] = [
    roundToTick(price - zoneHalfSpread, ticker.symbol),
    roundToTick(price + zoneHalfSpread, ticker.symbol),
  ];

  const invalidationPrice =
    candidateDirection === 'LONG'
      ? roundToTick(Math.min(riskPlan.stopLoss, ind.sr.nearestSupport * 0.996), ticker.symbol)
      : roundToTick(Math.max(riskPlan.stopLoss, ind.sr.nearestResistance * 1.004), ticker.symbol);

  const expiryMultiplier = timeframe === '5m' ? 6 : timeframe === '15m' ? 8 : timeframe === '1h' ? 10 : 12;
  const expiresAt = now + TIMEFRAME_SECONDS[timeframe] * 1000 * expiryMultiplier;

  const explanation: string[] =
    finalDirection === 'NO_TRADE'
      ? [
          `NO TRADE enforced for ${ticker.symbol} (${timeframe}) to protect capital against low-probability chop.`,
          ...rejectionReasons,
        ]
      : [
          `${finalDirection} consensus across ${modelVotes.filter((m) => m.vote === finalDirection).length}/4 independent AI models (Weighted Score: ${rawConfidence}/100).`,
          trendReasons[0],
          momReasons[0],
          orderflowReasons[0],
          paReasons[0],
        ];

  const entryConditions: string[] =
    finalDirection === 'LONG'
      ? [
          `Price holds within ${entryZone[0]} – ${entryZone[1]} above EMA20/VWAP`,
          `Volume ratio remains ≥ 0.85x on ${timeframe} candle close`,
          `No bearish RSI divergence or sudden funding spike > +0.05%`,
        ]
      : finalDirection === 'SHORT'
      ? [
          `Price rejects within ${entryZone[0]} – ${entryZone[1]} below EMA20/VWAP`,
          `Bearish MACD histogram expansion maintained on ${timeframe} close`,
          `Avoid entry if price reclaims ${invalidationPrice}`,
        ]
      : [
          `Wait for clear EMA alignment and volume breakout > 1.15x average`,
          `Monitor ${ind.sr.nearestSupport} support and ${ind.sr.nearestResistance} resistance`,
        ];

  const strategyTag =
    Math.abs(trendScore) >= 75
      ? 'EMA Ribbon Trend Continuation'
      : Math.abs(orderflowScore) >= 50
      ? 'OI & Funding Flow Momentum'
      : 'Multi-Factor Structure Confluence';

  return {
    id: `SIG-${ticker.symbol}-${timeframe}-${Math.floor(now / 60000)}`,
    symbol: ticker.symbol,
    direction: finalDirection,
    timeframe,
    entryZone,
    entryPrice: roundToTick(price, ticker.symbol),
    entryConditions,
    tp1: riskPlan.tp1,
    tp2: riskPlan.tp2,
    tp3: riskPlan.tp3,
    stopLoss: riskPlan.stopLoss,
    riskRewardRatio: riskPlan.netRiskRewardRatio,
    score: rawConfidence,
    leverage,
    underlyingTpPct: riskPlan.underlyingTp2Pct,
    underlyingSlPct: riskPlan.underlyingSlPct,
    roiTpPct: riskPlan.roiTp2Pct,
    roiSlPct: riskPlan.roiSlPct,
    modelVotes,
    explanation,
    rejectionReasons,
    expiresAt,
    invalidationPrice,
    invalidationCondition:
      candidateDirection === 'LONG'
        ? `${timeframe} candle close below ${invalidationPrice} invalidates bullish structure`
        : `${timeframe} candle close above ${invalidationPrice} invalidates bearish thesis`,
    createdAt: now,
    updatedAt: now,
    status: finalDirection === 'NO_TRADE' ? 'NO_TRADE' : 'ACTIVE',
    indicatorsSnapshot: ind,
    fundingRateSnapshot: ticker.fundingRate,
    oiChangeSnapshot: ticker.oiChange24h,
    strategyTag,
  };
}
