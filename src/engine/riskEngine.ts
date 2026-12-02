import { PositionSizingResult, RiskSettings } from '../types/trading';
import { roundToTick } from '../data/topPairs';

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

  if (params.customSlPrice && params.customSlPrice > 0) {
    stopLoss = roundToTick(params.customSlPrice, symbol);
    underlyingSlPct = (Math.abs(entryPrice - stopLoss) / entryPrice) * 100;
  } else {
    stopLoss = roundToTick(
      direction === 'LONG'
        ? entryPrice * (1 - underlyingSlPct / 100)
        : entryPrice * (1 + underlyingSlPct / 100),
      symbol
    );
  }

  if (params.customTp2Price && params.customTp2Price > 0) {
    tp2 = roundToTick(params.customTp2Price, symbol);
    underlyingTp2Pct = (Math.abs(tp2 - entryPrice) / entryPrice) * 100;
  } else {
    tp2 = roundToTick(
      direction === 'LONG'
        ? entryPrice * (1 + underlyingTp2Pct / 100)
        : entryPrice * (1 - underlyingTp2Pct / 100),
      symbol
    );
  }

  const underlyingTp1Pct = underlyingTp2Pct * 0.55;
  const underlyingTp3Pct = underlyingTp2Pct * 1.65;

  const tp1 = roundToTick(
    direction === 'LONG'
      ? entryPrice * (1 + underlyingTp1Pct / 100)
      : entryPrice * (1 - underlyingTp1Pct / 100),
    symbol
  );
  const tp3 = roundToTick(
    direction === 'LONG'
      ? entryPrice * (1 + underlyingTp3Pct / 100)
      : entryPrice * (1 - underlyingTp3Pct / 100),
    symbol
  );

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
  };
}
