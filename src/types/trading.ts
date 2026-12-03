export type Timeframe = '5m' | '15m' | '1h' | '4h';

export type SignalDirection = 'LONG' | 'SHORT' | 'NO_TRADE';

export type ScreenId =
  | 'home'
  | 'signals'
  | 'signal-details'
  | 'charts'
  | 'scanner'
  | 'analysis'
  | 'futures-overview'
  | 'performance'
  | 'notifications'
  | 'research'
  | 'paper-trading'
  | 'settings'
  | 'admin'
  // Public marketing pages (no trading logic)
  | 'landing'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms';

export interface Candle {
  time: number; // Unix timestamp in seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type MarketRegime =
  | 'TRENDING_BULL'
  | 'TRENDING_BEAR'
  | 'RANGING'
  | 'HIGH_VOLATILITY';

export interface PairMeta {
  symbol: string;
  baseAsset: string;
  name: string;
  category: 'Layer 1' | 'Layer 2' | 'DeFi' | 'Payments' | 'Meme' | 'Infra';
  basePrice: number;
  tickSize: number;
  decimals: number;
  baselineVolumeM: number;
  baselineOiM: number;
}

export interface MarketTicker extends PairMeta {
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
  volume24h: number; // Quote USDT volume
  fundingRate: number; // e.g. 0.0001 = 0.01%
  openInterest: number; // USDT notional
  oiChange24h: number; // %
  longLiquidation24h: number; // USDT
  shortLiquidation24h: number; // USDT
  atrPct: number;
  regime: MarketRegime;
  lastUpdated: number;
}

export interface SupportResistance {
  supports: number[];
  resistances: number[];
  nearestSupport: number;
  nearestResistance: number;
}

export type MarketStructureType =
  | 'BULLISH_HH_HL'
  | 'BEARISH_LH_LL'
  | 'CONSOLIDATING';

export interface TechnicalIndicators {
  ema20: number;
  ema50: number;
  ema200: number;
  rsi14: number;
  macdLine: number;
  macdSignal: number;
  macdHistogram: number;
  bbUpper: number;
  bbMiddle: number;
  bbLower: number;
  bbWidthPct: number;
  bbPercentB: number;
  vwap: number;
  atr14: number;
  atrPct: number;
  volumeRatio: number; // current vol / 20-period SMA vol
  structure: MarketStructureType;
  sr: SupportResistance;
}

export interface IndicatorSeries {
  ema20: { time: number; value: number }[];
  ema50: { time: number; value: number }[];
  ema200: { time: number; value: number }[];
  bbUpper: { time: number; value: number }[];
  bbLower: { time: number; value: number }[];
  vwap: { time: number; value: number }[];
  rsi14: { time: number; value: number }[];
  macd: { time: number; line: number; signal: number; histogram: number }[];
}

export interface ModelVote {
  modelName: string;
  category: 'ML Gradient Boost' | 'Statistical Mean-Rev' | 'Orderflow & Derivatives' | 'Price Action';
  weight: number;
  vote: SignalDirection;
  confidence: number; // 0 - 100
  rationale: string;
}

export type SignalStatus =
  | 'ACTIVE'
  | 'ENTRY_HIT'
  | 'TP1_HIT'
  | 'TP2_HIT'
  | 'TP3_HIT'
  | 'SL_HIT'
  | 'EXPIRED'
  | 'INVALIDATED'
  | 'STALE'
  | 'NO_TRADE';

export interface TradingSignal {
  id: string;
  symbol: string;
  direction: SignalDirection;
  timeframe: Timeframe;
  entryZone: [number, number];
  entryPrice: number;
  entryConditions: string[];
  tp1: number;
  tp2: number;
  tp3: number;
  stopLoss: number;
  riskRewardRatio: number;
  score: number; // 0 - 100
  leverage: number;
  underlyingTpPct: number;
  underlyingSlPct: number;
  roiTpPct: number;
  roiSlPct: number;
  modelVotes: ModelVote[];
  explanation: string[];
  rejectionReasons: string[];
  expiresAt: number;
  invalidationPrice: number;
  invalidationCondition: string;
  createdAt: number;
  updatedAt?: number;
  closedAt?: number;
  status: SignalStatus;
  realizedPnlPct?: number; // underlying %
  realizedRoiPct?: number; // leveraged ROI %
  indicatorsSnapshot: TechnicalIndicators;
  fundingRateSnapshot: number;
  oiChangeSnapshot: number;
  strategyTag: string;
}

export interface RiskSettings {
  accountBalance: number;
  riskPerTradePct: number;
  defaultLeverage: number;
  defaultTakeProfitRoiPct: number; // +20% default
  defaultStopLossRoiPct: number; // -10% default
  autoBreakEvenAfterTp1: boolean;
  partialBooking: {
    tp1Pct: number;
    tp2Pct: number;
    tp3Pct: number;
  };
  takerFeePct: number; // 0.04%
  makerFeePct: number; // 0.02%
  slippagePct: number; // 0.03%
  fundingRate8hPct: number; // 0.01%
  maxConcurrentPositions: number;
  dailyMaxDrawdownPct: number;
}

export interface PositionSizingResult {
  marginRequired: number;
  positionNotional: number;
  quantity: number;
  riskAmountUsd: number;
  underlyingTp1Pct: number;
  underlyingTp2Pct: number;
  underlyingTp3Pct: number;
  underlyingSlPct: number;
  roiTp1Pct: number;
  roiTp2Pct: number;
  roiTp3Pct: number;
  roiSlPct: number;
  estimatedEntryFee: number;
  estimatedExitFee: number;
  estimatedSlippageCost: number;
  estimatedFunding8h: number;
  netRiskRewardRatio: number;
  liquidationPrice: number;
}

export interface PaperPosition {
  id: string;
  symbol: string;
  direction: 'LONG' | 'SHORT';
  orderType: 'MARKET' | 'LIMIT';
  status: 'PENDING' | 'OPEN' | 'CLOSED';
  entryPrice: number;
  currentPrice: number;
  quantity: number;
  remainingQty: number;
  marginUsed: number;
  leverage: number;
  notionalValue: number;
  tp1: number;
  tp2: number;
  tp3: number;
  stopLoss: number;
  initialStopLoss: number;
  tp1Hit: boolean;
  tp2Hit: boolean;
  tp3Hit: boolean;
  breakEvenActive: boolean;
  entryFee: number;
  exitFees: number;
  fundingAccrued: number;
  slippageCost: number;
  realizedPnl: number;
  unrealizedPnl: number;
  roiPct: number;
  liquidationPrice: number;
  signalId?: string;
  openedAt: number;
  closedAt?: number;
  closeReason?: 'TP1_TARGET' | 'TP2_TARGET' | 'TP3_TARGET' | 'STOP_LOSS' | 'MANUAL_CLOSE' | 'LIQUIDATED' | 'BREAK_EVEN_STOP';
}

export type NotificationType =
  | 'NEW_SIGNAL'
  | 'ENTRY_REACHED'
  | 'TP_APPROACHING'
  | 'TARGET_ACHIEVED'
  | 'STOP_LOSS_TRIGGERED'
  | 'MARKET_REVERSAL'
  | 'SIGNAL_INVALIDATED'
  | 'HIGH_VOLATILITY';

export interface SmartNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  symbol: string;
  timeframe?: Timeframe;
  signalId?: string;
  severity: 'info' | 'success' | 'warning' | 'danger';
  timestamp: number;
  read: boolean;
}

export interface StrategySource {
  id: string;
  name: string;
  category: 'BOOK' | 'YOUTUBE' | 'TELEGRAM' | 'QUANT_ML';
  authorOrChannel: string;
  description: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'MONITORING';
  suspendReason?: string;
  outOfSampleWinRate: number;
  profitFactor: number;
  maxDrawdownPct: number;
  totalTradesTested: number;
  sharpeRatio: number;
  rulesSummary: string;
}

export interface BacktestTrade {
  entryTime: number;
  exitTime: number;
  direction: 'LONG' | 'SHORT';
  entryPrice: number;
  exitPrice: number;
  netPnlPct: number;
  netRoiPct: number;
  feesAndSlippageUsd: number;
  outcome: 'WIN' | 'LOSS';
  exitReason: 'TP' | 'SL' | 'END_OF_DATA';
  sampleSplit: 'IN_SAMPLE' | 'OUT_OF_SAMPLE';
}

export interface BacktestResult {
  id: string;
  strategyId: string;
  strategyName: string;
  symbol: string;
  timeframe: Timeframe;
  totalCandles: number;
  inSampleTrades: number;
  outOfSampleTrades: number;
  winRate: number;
  outOfSampleWinRate: number;
  profitFactor: number;
  outOfSampleProfitFactor: number;
  maxDrawdownPct: number;
  netReturnPct: number;
  totalFeesAndSlippageUsd: number;
  expectancyR: number;
  equityCurve: { index: number; time: number; equity: number; drawdownPct: number }[];
  trades: BacktestTrade[];
  passedValidation: boolean;
  validationNotes: string[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'TRADER' | 'ADMIN';
  jwtToken: string;
  paperOnlyMode: boolean;
  lastLogin: number;
}

export interface NotificationPrefs {
  newSignal: boolean;
  entryReached: boolean;
  tpApproaching: boolean;
  targetAchieved: boolean;
  stopLossTriggered: boolean;
  marketReversal: boolean;
  signalInvalidated: boolean;
  highVolatility: boolean;
  browserPushEnabled: boolean;
}

export interface AdminGovernanceSettings {
  minSignalScore: number;
  minRiskReward: number;
  maxVolatilityAtrPct: number;
  autoSuspendProfitFactorBelow: number;
  enforceNoTradeOnModelConflict: boolean;
  realExecutionLocked: boolean;
  maxEntryDeviationPct: number;
}

export interface AdminAuditEntry {
  id: string;
  timestamp: number;
  actor: string;
  action: string;
  target: string;
  details: string;
  severity: 'info' | 'warning' | 'critical';
}
