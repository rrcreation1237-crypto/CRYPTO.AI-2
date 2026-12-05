import { PositionSizingResult, RiskSettings } from '../types/trading';
import { roundToTick, PAIR_MAP } from '../data/topPairs';

/**
 * Directional tick rounding: rounds down for SL on LONG, up for TP on LONG,
 * and the opposite for SHORT. Prevents rounding across the entry price.
 */
function roundDirectional(price: number, symbol: string, direction: 'down' | 'up'): number {
  const meta = PAIR_MAP[symbol];
  if (!meta) return Number(price.toFixed(4));
  const tickSize = meta.tickSize;
  const decimals = meta.decimals;
  const rounded =
    direction === 'down'
      ? Math.floor(price / tickSize) * tickSize
      : Math.ceil(price / tickSize) * tickSize;
  return Number(rounded.toFixed(decimals));
}

/**
 * Computes futures TP/SL prices, underlying price movement %, leveraged ROI %,
 * position sizing based on account balance & risk per trade, and net R:R after fees/slippage.
 */
export function calculateFuturesRiskPlan(params: {
  symbol: string;
  direction: 'LONG' | 'SHORT';
  entryPrice: number;
  settings: RiskSettings;
  leverageOverride?: number;
  customSlPrice?: number;
  customTp2Price?: number;
}): PositionSizingResult & {
  tp1: number;
  tp2: number;
  tp3: number;
  stopLoss: number;
  valid: boolean;
  validationErrors: string[];
} {
  const { symbol, direction, entryPrice, settings } = params;
  const leverage = Math.max(1, params.leverageOverride ?? settings.defaultLeverage);

  // Convert ROI % targets on margin to underlying price movement %
  // Example: +20% ROI at 5x leverage => +4.0% underlying move.
  const roiTp2Pct = Math.abs(settings.defaultTakeProfitRoiPct);
  const roiSlPct = Math.abs(settings.defaultStopLossRoiPct);

  let underlyingTp2Pct = roiTp2Pct / leverage;
  let underlyingSlPct = roiSlPct / leverage;

  let stopLoss: number;
  let tp2: number;

  // LONG: SL below entry (round down), TP above entry (round up)
  // SHORT: SL above entry (round up), TP below entry (round down)
  const slRoundDir = direction === 'LONG' ? 'down' : 'up';
  const tpRoundDir = direction === 'LONG' ? 'up' : 'down';

  if (params.customSlPrice && params.customSlPrice > 0) {
    stopLoss = roundDirectional(params.customSlPrice, symbol, slRoundDir);
    underlyingSlPct = (Math.abs(entryPrice - stopLoss) / entryPrice) * 100;
  } else {
    stopLoss = roundDirectional(
      direction === 'LONG'
        ? entryPrice * (1 - underlyingSlPct / 100)
        : entryPrice * (1 + underlyingSlPct / 100),
      symbol,
      slRoundDir
    );
  }

  if (params.customTp2Price && params.customTp2Price > 0) {
    tp2 = roundDirectional(params.customTp2Price, symbol, tpRoundDir);
    underlyingTp2Pct = (Math.abs(tp2 - entryPrice) / entryPrice) * 100;
  } else {
    tp2 = roundDirectional(
      direction === 'LONG'
        ? entryPrice * (1 + underlyingTp2Pct / 100)
        : entryPrice * (1 - underlyingTp2Pct / 100),
      symbol,
      tpRoundDir
    );
  }

  const underlyingTp1Pct = underlyingTp2Pct * 0.55;
  const underlyingTp3Pct = underlyingTp2Pct * 1.65;

  const tp1 = roundDirectional(
    direction === 'LONG'
      ? entryPrice * (1 + underlyingTp1Pct / 100)
      : entryPrice * (1 - underlyingTp1Pct / 100),
    symbol,
    tpRoundDir
  );
  const tp3 = roundDirectional(
    direction === 'LONG'
      ? entryPrice * (1 + underlyingTp3Pct / 100)
      : entryPrice * (1 - underlyingTp3Pct / 100),
    symbol,
    tpRoundDir
  );

  // Validate all levels are on the correct side of entry
  const validationErrors: string[] = [];
  if (direction === 'LONG') {
    if (stopLoss >= entryPrice) validationErrors.push('Stop loss must be below entry price for LONG');
    if (tp1 <= entryPrice) validationErrors.push('TP1 must be above entry price for LONG');
    if (tp2 <= entryPrice) validationErrors.push('TP2 must be above entry price for LONG');
    if (tp3 <= entryPrice) validationErrors.push('TP3 must be above entry price for LONG');
    if (!(tp1 < tp2 && tp2 < tp3)) validationErrors.push('TP levels must be progressively higher for LONG');
  } else {
    if (stopLoss <= entryPrice) validationErrors.push('Stop loss must be above entry price for SHORT');
    if (tp1 >= entryPrice) validationErrors.push('TP1 must be below entry price for SHORT');
    if (tp2 >= entryPrice) validationErrors.push('TP2 must be below entry price for SHORT');
    if (tp3 >= entryPrice) validationErrors.push('TP3 must be below entry price for SHORT');
    if (!(tp1 > tp2 && tp2 > tp3)) validationErrors.push('TP levels must be progressively lower for SHORT');
  }
  if (stopLoss === entryPrice) validationErrors.push('Stop loss cannot equal entry price');
  if (tp1 === entryPrice || tp2 === entryPrice || tp3 === entryPrice) validationErrors.push('Take profit cannot equal entry price');

  const isValid = validationErrors.length === 0;

  // Position sizing from account risk budget:
  // Risk $ = accountBalance * (riskPerTradePct / 100)
  // Loss at SL (before fees) = positionNotional * (underlyingSlPct / 100)
  // Plus round-trip taker fee + slippage overhead
  const riskAmountUsd = settings.accountBalance * (settings.riskPerTradePct / 100);
  const totalFrictionPct =
    settings.takerFeePct * 2 + settings.slippagePct * 2; // % of notional
  const effectiveLossPctOfNotional = Math.max(0.1, underlyingSlPct + totalFrictionPct);

  const rawNotional = (riskAmountUsd / effectiveLossPctOfNotional) * 100;
  // Cap margin used so it never exceeds 85% of available balance
  const maxNotional = settings.accountBalance * 0.85 * leverage;
  const positionNotional = Math.min(rawNotional, maxNotional);
  const marginRequired = positionNotional / leverage;
  const quantity = positionNotional / Math.max(1e-9, entryPrice);

  const estimatedEntryFee = positionNotional * (settings.takerFeePct / 100);
  const estimatedExitFee = positionNotional * (settings.takerFeePct / 100);
  const estimatedSlippageCost = positionNotional * ((settings.slippagePct * 2) / 100);
  const estimatedFunding8h = positionNotional * (settings.fundingRate8hPct / 100);

  const grossRewardUsd = positionNotional * (underlyingTp2Pct / 100);
  const grossRiskUsd = positionNotional * (underlyingSlPct / 100);
  const totalFrictionUsd = estimatedEntryFee + estimatedExitFee + estimatedSlippageCost + estimatedFunding8h;

  const netRewardUsd = Math.max(0, grossRewardUsd - totalFrictionUsd);
  const netRiskUsd = Math.max(1e-6, grossRiskUsd + totalFrictionUsd);
  const netRiskRewardRatio = Number((netRewardUsd / netRiskUsd).toFixed(2));

  // Isolated margin liquidation approximation (maintenance margin ~0.5%)
  const maintMarginRate = 0.005;
  const liqMoveFrac = Math.max(0.01, 1 / leverage - maintMarginRate);
  const liquidationPrice = roundToTick(
    direction === 'LONG'
      ? entryPrice * (1 - liqMoveFrac)
      : entryPrice * (1 + liqMoveFrac),
    symbol
  );

  return {
    tp1,
    tp2,
    tp3,
    stopLoss,
    marginRequired,
    positionNotional,
    quantity,
    riskAmountUsd,
    underlyingTp1Pct: Number(underlyingTp1Pct.toFixed(2)),
    underlyingTp2Pct: Number(underlyingTp2Pct.toFixed(2)),
    underlyingTp3Pct: Number(underlyingTp3Pct.toFixed(2)),
    underlyingSlPct: Number(underlyingSlPct.toFixed(2)),
    roiTp1Pct: Number((underlyingTp1Pct * leverage).toFixed(1)),
    roiTp2Pct: Number((underlyingTp2Pct * leverage).toFixed(1)),
    roiTp3Pct: Number((underlyingTp3Pct * leverage).toFixed(1)),
    roiSlPct: Number((underlyingSlPct * leverage).toFixed(1)),
    estimatedEntryFee,
    estimatedExitFee,
    estimatedSlippageCost,
    estimatedFunding8h,
    netRiskRewardRatio,
    liquidationPrice,
    valid: isValid,
    validationErrors,
  };
}
