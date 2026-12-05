import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { formatPrice, roundToTick } from '../data/topPairs';
import {
  SEED_AUDIT_LOG,
  SEED_HISTORICAL_SIGNALS,
  SEED_NOTIFICATIONS,
  SEED_PAPER_POSITIONS,
} from '../data/seedHistory';
import { INITIAL_STRATEGY_SOURCES } from '../engine/backtestEngine';
import {
  FeedSourceMode,
  TIMEFRAME_SECONDS,
  buildInitialTickers,
  fetchBinanceExchangeInfo,
  fetchBinanceFuturesSnapshot,
  fetchBinanceKlines,
  generateRealisticCandles,
  subscribeBinanceMiniTickers,
} from '../engine/marketFeed';
import { evaluatePairSignal, isSignalEntryStale } from '../engine/signalEngine';
import { updatePairMap } from '../data/topPairs';
import { PAIR_MAP } from '../data/topPairs';
import {
  AdminAuditEntry,
  AdminGovernanceSettings,
  Candle,
  MarketTicker,
  NotificationPrefs,
  NotificationType,
  PaperPosition,
  RiskSettings,
  ScreenId,
  SignalStatus,
  SmartNotification,
  StrategySource,
  Timeframe,
  TradingSignal,
  UserProfile,
} from '../types/trading';

const DEFAULT_RISK_SETTINGS: RiskSettings = {
  accountBalance: 10000,
  riskPerTradePct: 1.5,
  defaultLeverage: 5,
  defaultTakeProfitRoiPct: 20,
  defaultStopLossRoiPct: 10,
  autoBreakEvenAfterTp1: true,
  partialBooking: {
    tp1Pct: 35,
    tp2Pct: 35,
    tp3Pct: 30,
  },
  takerFeePct: 0.04,
  makerFeePct: 0.02,
  slippagePct: 0.03,
  fundingRate8hPct: 0.01,
  maxConcurrentPositions: 5,
  dailyMaxDrawdownPct: 5,
};

const DEFAULT_GOVERNANCE: AdminGovernanceSettings = {
  minSignalScore: 68,
  minRiskReward: 1.5,
  maxVolatilityAtrPct: 3.4,
  autoSuspendProfitFactorBelow: 1.1,
  enforceNoTradeOnModelConflict: true,
  realExecutionLocked: true,
  maxEntryDeviationPct: 2.0,
};

const DEFAULT_NOTIF_PREFS: NotificationPrefs = {
  newSignal: true,
  entryReached: true,
  tpApproaching: true,
  targetAchieved: true,
  stopLossTriggered: true,
  marketReversal: true,
  signalInvalidated: true,
  highVolatility: true,
  browserPushEnabled: false,
};

const DEFAULT_USER: UserProfile = {
  id: 'USR-DEMO-01',
  name: 'Alex Mercer',
  email: 'alex.mercer@crypto.ai',
  role: 'TRADER',
  jwtToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJVU1ItREVNTy0wMSIsInBhcGVyT25seSI6dHJ1ZX0.verified',
  paperOnlyMode: true,
  lastLogin: Date.now(),
};

function loadSaved<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeSetItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore write errors (e.g., private browsing mode, quota exceeded)
  }
}

export interface OpenPaperOrderInput {
  symbol: string;
  direction: 'LONG' | 'SHORT';
  orderType: 'MARKET' | 'LIMIT';
  entryPrice?: number;
  marginUsd: number;
  leverage: number;
  tp1: number;
  tp2: number;
  tp3: number;
  stopLoss: number;
  signalId?: string;
}

interface CryptoStoreValue {
  screen: ScreenId;
  setScreen: (s: ScreenId) => void;
  selectedSymbol: string;
  setSelectedSymbol: (sym: string) => void;
  selectedTimeframe: Timeframe;
  setSelectedTimeframe: (tf: Timeframe) => void;
  selectedSignalId: string | null;
  openSignalDetails: (signalId: string) => void;

  feedMode: FeedSourceMode;
  wsConnected: boolean;
  lastDataUpdate: number;
  tickers: MarketTicker[];
  getTicker: (symbol: string) => MarketTicker;
  getCandles: (symbol: string, timeframe: Timeframe) => Candle[];
  loadCandlesForPair: (symbol: string, timeframe: Timeframe) => Promise<Candle[]>;

  liveSignals: TradingSignal[];
  historicalSignals: TradingSignal[];
  runFullScan: (timeframe?: Timeframe) => void;
  isScanning: boolean;
  lastScanTime: number;

  paperBalance: number;
  paperPositions: PaperPosition[];
  openPaperOrder: (input: OpenPaperOrderInput) => { ok: boolean; error?: string };
  closePaperPosition: (posId: string) => void;
  movePositionToBreakEven: (posId: string) => void;
  resetPaperAccount: (newBalance?: number) => void;

  notifications: SmartNotification[];
  unreadCount: number;
  paperCompleted: number;
  paperWins: number;
  paperLosses: number;
  paperWinRate: string;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  pushNotification: (
    n: Omit<SmartNotification, 'id' | 'timestamp' | 'read'>
  ) => void;
  notificationPrefs: NotificationPrefs;
  setNotificationPrefs: React.Dispatch<React.SetStateAction<NotificationPrefs>>;

  riskSettings: RiskSettings;
  setRiskSettings: React.Dispatch<React.SetStateAction<RiskSettings>>;

  strategies: StrategySource[];
  setStrategies: React.Dispatch<React.SetStateAction<StrategySource[]>>;
  toggleStrategyStatus: (id: string, status: StrategySource['status'], reason?: string) => void;

  governance: AdminGovernanceSettings;
  setGovernance: React.Dispatch<React.SetStateAction<AdminGovernanceSettings>>;
  auditLog: AdminAuditEntry[];
  addAuditEntry: (entry: Omit<AdminAuditEntry, 'id' | 'timestamp'>) => void;

  user: UserProfile;
  updateUserProfile: (patch: Partial<UserProfile>) => void;
  switchUserRole: (role: 'TRADER' | 'ADMIN') => void;
}

const CryptoStoreContext = createContext<CryptoStoreValue | null>(null);

export const CryptoStoreProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [screen, setScreen] = useState<ScreenId>('home');
  const [selectedSymbol, setSelectedSymbol] = useState<string>('BTCUSDT');
  const [selectedTimeframe, setSelectedTimeframe] = useState<Timeframe>('1h');
  const [selectedSignalId, setSelectedSignalId] = useState<string | null>(null);

  const [feedMode, setFeedMode] = useState<FeedSourceMode>('SIMULATED_LIVE');
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [tickers, setTickers] = useState<MarketTicker[]>(() => buildInitialTickers());
  const [scanTrigger, setScanTrigger] = useState(0);
  const candleCacheRef = useRef<Map<string, Candle[]>>(new Map());
  const scanThrottleRef = useRef<number>(0);
  const [, setCandleRevision] = useState(0);

  const [riskSettings, setRiskSettings] = useState<RiskSettings>(() =>
    loadSaved('crypto_ai_risk_v1', DEFAULT_RISK_SETTINGS)
  );
  const [governance, setGovernance] = useState<AdminGovernanceSettings>(() =>
    loadSaved('crypto_ai_gov_v1', DEFAULT_GOVERNANCE)
  );
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPrefs>(() =>
    loadSaved('crypto_ai_notif_prefs_v1', DEFAULT_NOTIF_PREFS)
  );

  const [paperBalance, setPaperBalance] = useState<number>(() =>
    loadSaved('crypto_ai_paper_bal_v1', 10000)
  );
  const [paperPositions, setPaperPositions] = useState<PaperPosition[]>(() =>
    loadSaved('crypto_ai_paper_pos_v1', SEED_PAPER_POSITIONS)
  );
  const [historicalSignals] = useState<TradingSignal[]>(() =>
    loadSaved('crypto_ai_hist_signals_v1', SEED_HISTORICAL_SIGNALS)
  );
  const [notifications, setNotifications] = useState<SmartNotification[]>(() =>
    loadSaved('crypto_ai_notifs_v1', SEED_NOTIFICATIONS)
  );
  const [strategies, setStrategies] = useState<StrategySource[]>(() =>
    loadSaved('crypto_ai_strategies_v1', INITIAL_STRATEGY_SOURCES)
  );
  const [auditLog, setAuditLog] = useState<AdminAuditEntry[]>(() =>
    loadSaved('crypto_ai_audit_v1', SEED_AUDIT_LOG)
  );
  const [user, setUser] = useState<UserProfile>(() =>
    loadSaved('crypto_ai_user_v1', DEFAULT_USER)
  );

  const [liveSignals, setLiveSignals] = useState<TradingSignal[]>(() =>
    loadSaved('crypto_ai_live_signals_v1', [])
  );
  const [isScanning, setIsScanning] = useState(false);
  const [lastScanTime, setLastScanTime] = useState(Date.now());
  const [lastDataUpdate, setLastDataUpdate] = useState<number>(Date.now());

  // Persist key user state
  useEffect(() => {
    safeSetItem('crypto_ai_risk_v1', JSON.stringify(riskSettings));
  }, [riskSettings]);
  useEffect(() => {
    safeSetItem('crypto_ai_gov_v1', JSON.stringify(governance));
  }, [governance]);
  useEffect(() => {
    safeSetItem('crypto_ai_notif_prefs_v1', JSON.stringify(notificationPrefs));
  }, [notificationPrefs]);
  useEffect(() => {
    safeSetItem('crypto_ai_paper_bal_v1', JSON.stringify(paperBalance));
  }, [paperBalance]);
  useEffect(() => {
    safeSetItem('crypto_ai_paper_pos_v1', JSON.stringify(paperPositions));
  }, [paperPositions]);
  useEffect(() => {
    safeSetItem('crypto_ai_hist_signals_v1', JSON.stringify(historicalSignals));
  }, [historicalSignals]);
  useEffect(() => {
    safeSetItem('crypto_ai_live_signals_v1', JSON.stringify(liveSignals));
  }, [liveSignals]);
  useEffect(() => {
    safeSetItem('crypto_ai_notifs_v1', JSON.stringify(notifications.slice(0, 80)));
  }, [notifications]);
  useEffect(() => {
    safeSetItem('crypto_ai_strategies_v1', JSON.stringify(strategies));
  }, [strategies]);
  useEffect(() => {
    safeSetItem('crypto_ai_audit_v1', JSON.stringify(auditLog.slice(0, 100)));
  }, [auditLog]);
  useEffect(() => {
    safeSetItem('crypto_ai_user_v1', JSON.stringify(user));
  }, [user]);

  // Expire signals automatically when expiresAt passes (fixes stale signal lifecycle)
  useEffect(() => {
    const now = Date.now();
    const changed = liveSignals.some((s) => s.status === 'ACTIVE' && now > s.expiresAt);
    if (changed) {
      setLiveSignals((prev) =>
        prev.map((s) =>
          s.status === 'ACTIVE' && now > s.expiresAt ? { ...s, status: 'EXPIRED' } : s
        )
      );
    }
  }, [liveSignals]);

  // Mark signals STALE when market price deviates beyond maxEntryDeviationPct from entry price
  useEffect(() => {
    const now = Date.now();
    const tickerMap = new Map(tickers.map((t) => [t.symbol, t.price]));
    const changed = liveSignals.some(
      (s) =>
        s.status === 'ACTIVE' &&
        isSignalEntryStale(s, tickerMap.get(s.symbol) ?? s.entryPrice, governance.maxEntryDeviationPct)
    );
    if (changed) {
      setLiveSignals((prev) =>
        prev.map((s) => {
          const price = tickerMap.get(s.symbol) ?? s.entryPrice;
          return s.status === 'ACTIVE' && isSignalEntryStale(s, price, governance.maxEntryDeviationPct)
            ? { ...s, status: 'STALE' as SignalStatus, updatedAt: now }
            : s;
        })
      );
    }
  }, [tickers, liveSignals, governance]);

  const addAuditEntry = useCallback(
    (entry: Omit<AdminAuditEntry, 'id' | 'timestamp'>) => {
      setAuditLog((prev) => [
        {
          ...entry,
          id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: Date.now(),
        },
        ...prev,
      ]);
    },
    []
  );

  const pushNotification = useCallback(
    (n: Omit<SmartNotification, 'id' | 'timestamp' | 'read'>) => {
      const prefMap: Record<NotificationType, keyof NotificationPrefs> = {
        NEW_SIGNAL: 'newSignal',
        ENTRY_REACHED: 'entryReached',
        TP_APPROACHING: 'tpApproaching',
        TARGET_ACHIEVED: 'targetAchieved',
        STOP_LOSS_TRIGGERED: 'stopLossTriggered',
        MARKET_REVERSAL: 'marketReversal',
        SIGNAL_INVALIDATED: 'signalInvalidated',
        HIGH_VOLATILITY: 'highVolatility',
      };
      if (!notificationPrefs[prefMap[n.type]]) return;

      const item: SmartNotification = {
        ...n,
        id: `N-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        read: false,
      };
      setNotifications((prev) => [item, ...prev].slice(0, 80));

      if (
        notificationPrefs.browserPushEnabled &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(item.title, { body: item.message });
        } catch {
          // Ignore browser notification errors
        }
      }
    },
    [notificationPrefs]
  );

  const getTicker = useCallback(
    (symbol: string) =>
      tickers.find((t) => t.symbol === symbol) ?? tickers[0],
    [tickers]
  );

  const tickersRef = useRef(tickers);
  useEffect(() => { tickersRef.current = tickers; }, [tickers]);

  const getCandles = useCallback(
    (symbol: string, timeframe: Timeframe): Candle[] => {
      const key = `${symbol}:${timeframe}`;
      const existing = candleCacheRef.current.get(key);
      const ticker = tickersRef.current.find((t) => t.symbol === symbol);

      if (existing && existing.length > 0) {
        if (ticker) {
          const last = existing[existing.length - 1];
          const updated: Candle = {
            ...last,
            close: ticker.price,
            high: Math.max(last.high, ticker.price),
            low: Math.min(last.low, ticker.price),
          };
          if (Math.abs(updated.close - last.close) > 0.0001) {
            const updatedCache = [...existing.slice(0, -1), updated];
            candleCacheRef.current.set(key, updatedCache);
            return updatedCache;
          }
        }
        return existing;
      }

      const generated = generateRealisticCandles(symbol, timeframe, 260, ticker?.price);
      candleCacheRef.current.set(key, generated);
      return generated;
    },
    []
  );

  const loadCandlesForPair = useCallback(
    async (symbol: string, timeframe: Timeframe): Promise<Candle[]> => {
      const live = await fetchBinanceKlines(symbol, timeframe, 250);
      if (live && live.length > 50) {
        candleCacheRef.current.set(`${symbol}:${timeframe}`, live);
        setCandleRevision((r) => r + 1);
        return live;
      }
      return getCandles(symbol, timeframe);
    },
    [getCandles]
  );

  // Initial Binance snapshot + WebSocket attempt, plus simulated live fallback ticker
  useEffect(() => {
    let mounted = true;
    // First discover all eligible pairs from Binance exchange info
    fetchBinanceExchangeInfo().then((pairs) => {
      if (!mounted || !pairs) return;
      updatePairMap(pairs);
      // Rebuild tickers with all discovered pairs
      const initialTickers = pairs.map((meta) => ({
        ...meta,
        price: meta.basePrice > 0 ? meta.basePrice : 0,
        change24h: 0,
        high24h: meta.basePrice > 0 ? meta.basePrice : 0,
        low24h: meta.basePrice > 0 ? meta.basePrice : 0,
        volume24h: meta.baselineVolumeM * 1_000_000,
        fundingRate: 0.0001,
        openInterest: meta.baselineOiM * 1_000_000,
        oiChange24h: 0,
        longLiquidation24h: 0,
        shortLiquidation24h: 0,
        atrPct: 1.0,
        regime: 'RANGING' as const,
        lastUpdated: Date.now(),
      }));
      setTickers(initialTickers);
      // Trigger full scan of all discovered pairs
      setScanTrigger((prev) => prev + 1);
    });

    fetchBinanceFuturesSnapshot().then((snapshot) => {
      if (!mounted || !snapshot) return;
      setFeedMode('BINANCE_LIVE');
      setTickers((prev) => {
        // Add new pairs from snapshot that aren't in prev
        const existingSymbols = new Set(prev.map((t) => t.symbol));
        const newTickers: MarketTicker[] = [];
        for (const [symbol, patch] of snapshot.entries()) {
          if (!existingSymbols.has(symbol)) {
            // Derive metadata from PAIR_MAP or create basic
            const meta = PAIR_MAP[symbol];
            if (meta) {
              newTickers.push({
                ...meta,
                price: patch.price ?? meta.basePrice,
                change24h: patch.change24h ?? 0,
                high24h: patch.high24h ?? meta.basePrice,
                low24h: patch.low24h ?? meta.basePrice,
                volume24h: patch.volume24h ?? meta.baselineVolumeM * 1_000_000,
                fundingRate: patch.fundingRate ?? 0.0001,
                openInterest: meta.baselineOiM * 1_000_000,
                oiChange24h: 0,
                longLiquidation24h: 0,
                shortLiquidation24h: 0,
                atrPct: 1.0,
                regime: 'RANGING' as const,
                lastUpdated: patch.lastUpdated ?? Date.now(),
              });
            }
          }
        }
        const merged = [...prev, ...newTickers];
        return merged.map((t) => {
          const patch = snapshot.get(t.symbol);
          return patch ? { ...t, ...patch } : t;
        });
      });
    });

    const unsubWs = subscribeBinanceMiniTickers(
      (updates) => {
        if (!mounted) return;
        setFeedMode('BINANCE_LIVE');
        setLastDataUpdate(Date.now());
        setTickers((prev) => {
          const map = new Map(updates.map((u) => [u.symbol, u]));
          return prev.map((t) => {
            const u = map.get(t.symbol);
            if (!u || !u.price) return t;
            return {
              ...t,
              price: u.price,
              high24h: Math.max(t.high24h, u.high || u.price),
              low24h: Math.min(t.low24h, u.low || u.price),
              volume24h: u.volume || t.volume24h,
              lastUpdated: Date.now(),
            };
          });
        });
      },
      (connected) => {
        if (mounted) setWsConnected(connected);
      }
    );

    return () => {
      mounted = false;
      unsubWs();
    };
  }, []);

  // Periodic realistic micro-tick updates when WebSocket is disconnected (or fallback mode)
  useEffect(() => {
    const interval = setInterval(() => {
      setTickers((prev) =>
        prev.map((t) => {
          // If Binance WS is live and updated < 3s ago, leave untouched
          if (wsConnected && Date.now() - t.lastUpdated < 3500) return t;
          const drift =
            t.regime === 'TRENDING_BULL'
              ? 0.00012
              : t.regime === 'TRENDING_BEAR'
              ? -0.00012
              : 0;
          const step = (Math.random() - 0.5) * 0.0022 + drift;
          const nextPrice = roundToTick(t.price * (1 + step), t.symbol);
          const changeDelta = step * 100;
          return {
            ...t,
            price: nextPrice,
            change24h: Number((t.change24h + changeDelta).toFixed(2)),
            high24h: Math.max(t.high24h, nextPrice),
            low24h: Math.min(t.low24h, nextPrice),
            lastUpdated: Date.now(),
          };
        })
      );
      setLastDataUpdate(Date.now());
    }, 1800);
    return () => clearInterval(interval);
  }, [wsConnected]);

  // Update the latest candle in cache when tickers move so live charts breathe in real time
  useEffect(() => {
    const key = `${selectedSymbol}:${selectedTimeframe}`;
    const cached = candleCacheRef.current.get(key);
    const ticker = tickers.find((t) => t.symbol === selectedSymbol);
    if (!cached || !ticker || cached.length === 0) return;

    const stepSec = TIMEFRAME_SECONDS[selectedTimeframe];
    const nowSec = Math.floor(Date.now() / 1000);
    const barTime = Math.floor(nowSec / stepSec) * stepSec;
    const last = cached[cached.length - 1];

    if (last.time === barTime) {
      const updated: Candle = {
        ...last,
        close: ticker.price,
        high: Math.max(last.high, ticker.price),
        low: Math.min(last.low, ticker.price),
      };
      candleCacheRef.current.set(key, [...cached.slice(0, -1), updated]);
    } else if (barTime > last.time) {
      const newBar: Candle = {
        time: barTime,
        open: last.close,
        high: Math.max(last.close, ticker.price),
        low: Math.min(last.close, ticker.price),
        close: ticker.price,
        volume: last.volume * 0.35,
      };
      candleCacheRef.current.set(key, [...cached.slice(-259), newBar]);
    }
  }, [tickers, selectedSymbol, selectedTimeframe]);

  // Live Paper Trading Execution Loop (checks Limit entries, TP1/TP2/TP3, Auto Break-Even, SL, Liquidation)
  useEffect(() => {
    const priceMap = new Map(tickers.map((t) => [t.symbol, t.price]));
    const eventsToNotify: Array<Omit<SmartNotification, 'id' | 'timestamp' | 'read'>> = [];
    let balanceDelta = 0;
    let changed = false;

    setPaperPositions((prev) =>
      prev.map((pos) => {
        if (pos.status === 'CLOSED') return pos;
        const livePrice = priceMap.get(pos.symbol);
        if (!livePrice) return pos;

        // Pending Limit Order check
        if (pos.status === 'PENDING') {
          const filled =
            (pos.direction === 'LONG' && livePrice <= pos.entryPrice) ||
            (pos.direction === 'SHORT' && livePrice >= pos.entryPrice);
          if (!filled) return { ...pos, currentPrice: livePrice };
          changed = true;
          eventsToNotify.push({
            type: 'ENTRY_REACHED',
            title: `Limit Entry Filled: ${pos.symbol} ${pos.direction}`,
            message: `Paper limit order filled at ${formatPrice(pos.entryPrice, pos.symbol)}.`,
            symbol: pos.symbol,
            severity: 'info',
          });
          return { ...pos, status: 'OPEN', currentPrice: livePrice };
        }

        // Open position evaluation
        let nextPos = { ...pos, currentPrice: livePrice };
        const isLong = pos.direction === 'LONG';

        // 1. Liquidation check
        const liquidated = isLong
          ? livePrice <= pos.liquidationPrice
          : livePrice >= pos.liquidationPrice;
        if (liquidated) {
          changed = true;
          const exitFee = pos.remainingQty * livePrice * (riskSettings.takerFeePct / 100);
          const remainingPnl = -pos.marginUsed * (pos.remainingQty / pos.quantity) - exitFee;
          eventsToNotify.push({
            type: 'STOP_LOSS_TRIGGERED',
            title: `Position Liquidated: ${pos.symbol} ${pos.direction}`,
            message: `Margin exhausted at ${formatPrice(livePrice, pos.symbol)}.`,
            symbol: pos.symbol,
            severity: 'danger',
          });
          return {
            ...nextPos,
            status: 'CLOSED',
            remainingQty: 0,
            exitFees: pos.exitFees + exitFee,
            realizedPnl: Number((pos.realizedPnl + remainingPnl).toFixed(2)),
            unrealizedPnl: 0,
            roiPct: -100,
            closedAt: Date.now(),
            closeReason: 'LIQUIDATED',
          };
        }

        // 2. Stop Loss / Break-Even Stop check
        const hitSl = isLong ? livePrice <= pos.stopLoss : livePrice >= pos.stopLoss;
        if (hitSl) {
          changed = true;
          const execPrice = isLong
            ? livePrice * (1 - riskSettings.slippagePct / 100)
            : livePrice * (1 + riskSettings.slippagePct / 100);
          const rawPnl = isLong
            ? (execPrice - pos.entryPrice) * pos.remainingQty
            : (pos.entryPrice - execPrice) * pos.remainingQty;
          const exitFee = pos.remainingQty * execPrice * (riskSettings.takerFeePct / 100);
          const netClosePnl = rawPnl - exitFee;
          const returnedMargin =
            pos.marginUsed * (pos.remainingQty / pos.quantity) + netClosePnl;
          balanceDelta += Math.max(0, returnedMargin);
          const totalRealized = Number((pos.realizedPnl + netClosePnl - pos.entryFee - pos.fundingAccrued).toFixed(2));
          const finalRoi = Number(((totalRealized / pos.marginUsed) * 100).toFixed(2));

          eventsToNotify.push({
            type: 'STOP_LOSS_TRIGGERED',
            title: `${pos.breakEvenActive ? 'Break-Even Stop' : 'Stop-Loss'} Executed: ${pos.symbol}`,
            message: `Closed ${pos.direction} at ${formatPrice(execPrice, pos.symbol)} (Net PnL: $${totalRealized}).`,
            symbol: pos.symbol,
            severity: pos.breakEvenActive ? 'info' : 'danger',
          });

          return {
            ...nextPos,
            status: 'CLOSED',
            remainingQty: 0,
            exitFees: Number((pos.exitFees + exitFee).toFixed(2)),
            realizedPnl: totalRealized,
            unrealizedPnl: 0,
            roiPct: finalRoi,
            closedAt: Date.now(),
            closeReason: pos.breakEvenActive ? 'BREAK_EVEN_STOP' : 'STOP_LOSS',
          };
        }

        // 3. Partial Take Profit Checks (TP1 -> TP2 -> TP3)
        if (!pos.tp1Hit && (isLong ? livePrice >= pos.tp1 : livePrice <= pos.tp1)) {
          changed = true;
          const closeFrac = riskSettings.partialBooking.tp1Pct / 100;
          const qtyToClose = pos.quantity * closeFrac;
          const rawPnl = isLong
            ? (pos.tp1 - pos.entryPrice) * qtyToClose
            : (pos.entryPrice - pos.tp1) * qtyToClose;
          const exitFee = qtyToClose * pos.tp1 * (riskSettings.makerFeePct / 100);
          const netPart = rawPnl - exitFee;
          balanceDelta += pos.marginUsed * closeFrac + netPart;

          const bePrice = roundToTick(
            isLong
              ? pos.entryPrice * (1 + (riskSettings.takerFeePct * 2.2) / 100)
              : pos.entryPrice * (1 - (riskSettings.takerFeePct * 2.2) / 100),
            pos.symbol
          );

          eventsToNotify.push({
            type: 'TARGET_ACHIEVED',
            title: `TP1 Booked (${riskSettings.partialBooking.tp1Pct}%): ${pos.symbol}`,
            message: `Booked +$${netPart.toFixed(2)} at TP1.${riskSettings.autoBreakEvenAfterTp1 ? ' Stop-loss moved to break-even.' : ''}`,
            symbol: pos.symbol,
            severity: 'success',
          });

          nextPos = {
            ...nextPos,
            tp1Hit: true,
            remainingQty: Math.max(0, nextPos.remainingQty - qtyToClose),
            exitFees: nextPos.exitFees + exitFee,
            realizedPnl: nextPos.realizedPnl + netPart,
            stopLoss: riskSettings.autoBreakEvenAfterTp1 ? bePrice : nextPos.stopLoss,
            breakEvenActive: riskSettings.autoBreakEvenAfterTp1 || nextPos.breakEvenActive,
            ...(nextPos.remainingQty === 0
              ? {
                  status: 'CLOSED',
                  closeReason: 'TP1_TARGET',
                  closedAt: Date.now(),
                  unrealizedPnl: 0,
                  roiPct: Number(
                    (((nextPos.realizedPnl - pos.entryFee - pos.fundingAccrued) /
                      pos.marginUsed) *
                      100).toFixed(2)
                  ),
                }
              : {}),
          };
        }

        if (
          nextPos.tp1Hit &&
          !nextPos.tp2Hit &&
          (isLong ? livePrice >= pos.tp2 : livePrice <= pos.tp2)
        ) {
          changed = true;
          const closeFrac = riskSettings.partialBooking.tp2Pct / 100;
          const qtyToClose = Math.min(nextPos.remainingQty, pos.quantity * closeFrac);
          const rawPnl = isLong
            ? (pos.tp2 - pos.entryPrice) * qtyToClose
            : (pos.entryPrice - pos.tp2) * qtyToClose;
          const exitFee = qtyToClose * pos.tp2 * (riskSettings.makerFeePct / 100);
          const netPart = rawPnl - exitFee;
          balanceDelta += pos.marginUsed * closeFrac + netPart;

          eventsToNotify.push({
            type: 'TARGET_ACHIEVED',
            title: `TP2 Achieved (${riskSettings.partialBooking.tp2Pct}%): ${pos.symbol}`,
            message: `Booked +$${netPart.toFixed(2)} at TP2. Trailing remaining runner to TP3.`,
            symbol: pos.symbol,
            severity: 'success',
          });

          nextPos = {
            ...nextPos,
            tp2Hit: true,
            remainingQty: Math.max(0, nextPos.remainingQty - qtyToClose),
            exitFees: nextPos.exitFees + exitFee,
            realizedPnl: nextPos.realizedPnl + netPart,
            ...(nextPos.remainingQty === 0
              ? {
                  status: 'CLOSED',
                  closeReason: 'TP2_TARGET',
                  closedAt: Date.now(),
                  unrealizedPnl: 0,
                  roiPct: Number(
                    (((nextPos.realizedPnl - pos.entryFee - pos.fundingAccrued) /
                      pos.marginUsed) *
                      100).toFixed(2)
                  ),
                }
              : {}),
          };
        }

        if (
          nextPos.tp2Hit &&
          !nextPos.tp3Hit &&
          (isLong ? livePrice >= pos.tp3 : livePrice <= pos.tp3)
        ) {
          changed = true;
          const qtyToClose = nextPos.remainingQty;
          const rawPnl = isLong
            ? (pos.tp3 - pos.entryPrice) * qtyToClose
            : (pos.entryPrice - pos.tp3) * qtyToClose;
          const exitFee = qtyToClose * pos.tp3 * (riskSettings.makerFeePct / 100);
          const netPart = rawPnl - exitFee;
          const remMargin = pos.marginUsed * (qtyToClose / pos.quantity);
          balanceDelta += remMargin + netPart;

          const totalRealized = Number(
            (nextPos.realizedPnl + netPart - pos.entryFee - pos.fundingAccrued).toFixed(2)
          );
          const finalRoi = Number(((totalRealized / pos.marginUsed) * 100).toFixed(2));

          eventsToNotify.push({
            type: 'TARGET_ACHIEVED',
            title: `Full TP3 Target Achieved: ${pos.symbol}`,
            message: `Closed remaining runner at TP3 for net PnL +$${totalRealized} (+${finalRoi}% ROI).`,
            symbol: pos.symbol,
            severity: 'success',
          });

          return {
            ...nextPos,
            tp3Hit: true,
            status: 'CLOSED',
            remainingQty: 0,
            exitFees: Number((nextPos.exitFees + exitFee).toFixed(2)),
            realizedPnl: totalRealized,
            unrealizedPnl: 0,
            roiPct: finalRoi,
            closedAt: Date.now(),
            closeReason: 'TP3_TARGET',
          };
        }

        // Update live unrealized PnL
        const unrealRaw = isLong
          ? (livePrice - pos.entryPrice) * nextPos.remainingQty
          : (pos.entryPrice - livePrice) * nextPos.remainingQty;
        const totalEstPnl = nextPos.realizedPnl + unrealRaw - pos.entryFee - pos.fundingAccrued;
        const roiPct = Number(((totalEstPnl / pos.marginUsed) * 100).toFixed(2));

        if (Math.abs(nextPos.unrealizedPnl - unrealRaw) > 0.02 || changed) {
          changed = true;
          return {
            ...nextPos,
            unrealizedPnl: Number(unrealRaw.toFixed(2)),
            roiPct,
          };
        }
        return nextPos;
      })
    );

    if (balanceDelta !== 0) {
      setPaperBalance((b) => Number((b + balanceDelta).toFixed(2)));
    }
    for (const ev of eventsToNotify) {
      pushNotification(ev);
    }
  }, [tickers, riskSettings, pushNotification]);

  const runFullScan = useCallback(
    (tfOverride?: Timeframe) => {
      const tf = tfOverride ?? selectedTimeframe;
      setIsScanning(true);
      const currentTickers = tickersRef.current;
      const scanned: TradingSignal[] = currentTickers.map((ticker) => {
        const candles = getCandles(ticker.symbol, tf);
        return evaluatePairSignal({
          ticker,
          candles,
          timeframe: tf,
          riskSettings,
          governance,
        });
      });
      scanned.sort((a, b) => {
        if (a.direction === 'NO_TRADE' && b.direction !== 'NO_TRADE') return 1;
        if (a.direction !== 'NO_TRADE' && b.direction === 'NO_TRADE') return -1;
        return b.score - a.score;
      });
      setLiveSignals(scanned);
      setLastScanTime(Date.now());
      setIsScanning(false);
    },
    [selectedTimeframe, getCandles, riskSettings, governance]
  );

  // Run initial scan & refresh when timeframe or governance changes
  useEffect(() => {
    runFullScan(selectedTimeframe);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTimeframe, governance]);

  // Throttled signal recalculation when fresh ticker/candle data arrives
  useEffect(() => {
    const now = Date.now();
    const SCAN_THROTTLE_MS = 5000;
    if (now - scanThrottleRef.current >= SCAN_THROTTLE_MS) {
      scanThrottleRef.current = now;
      runFullScan(selectedTimeframe);
      setLastScanTime(now);
    }
  }, [selectedTimeframe, runFullScan, scanTrigger]);

  // Also refresh selected symbol live candles on change
  useEffect(() => {
    loadCandlesForPair(selectedSymbol, selectedTimeframe);
  }, [selectedSymbol, selectedTimeframe, loadCandlesForPair]);

  const openSignalDetails = useCallback(
    (signalId: string) => {
      const found =
        liveSignals.find((s) => s.id === signalId) ??
        historicalSignals.find((s) => s.id === signalId);
      if (found) {
        setSelectedSymbol(found.symbol);
        setSelectedTimeframe(found.timeframe);
      }
      setSelectedSignalId(signalId);
      setScreen('signal-details');
    },
    [liveSignals, historicalSignals]
  );

  const openPaperOrder = useCallback(
    (input: OpenPaperOrderInput): { ok: boolean; error?: string } => {
      const openCount = paperPositions.filter((p) => p.status !== 'CLOSED').length;
      if (openCount >= riskSettings.maxConcurrentPositions) {
        return {
          ok: false,
          error: `Max concurrent position limit (${riskSettings.maxConcurrentPositions}) reached.`,
        };
      }
      if (input.marginUsd <= 0 || input.marginUsd > paperBalance) {
        return {
          ok: false,
          error: 'Insufficient paper USDT balance for requested margin.',
        };
      }
      if (input.signalId && paperPositions.some((p) => p.signalId === input.signalId && p.status !== 'CLOSED')) {
        return {
          ok: false,
          error: `An open position already exists for signal ${input.signalId}.`,
        };
      }

      const ticker = getTicker(input.symbol);
      const rawPrice =
        input.orderType === 'LIMIT' && input.entryPrice ? input.entryPrice : ticker.price;
      const slipMult =
        input.orderType === 'MARKET'
          ? input.direction === 'LONG'
            ? 1 + riskSettings.slippagePct / 100
            : 1 - riskSettings.slippagePct / 100
          : 1;
      const execEntry = roundToTick(rawPrice * slipMult, input.symbol);
      const notionalValue = input.marginUsd * input.leverage;
      const quantity = notionalValue / Math.max(1e-9, execEntry);
      const feePct =
        input.orderType === 'MARKET' ? riskSettings.takerFeePct : riskSettings.makerFeePct;
      const entryFee = Number((notionalValue * (feePct / 100)).toFixed(2));
      const slippageCost =
        input.orderType === 'MARKET'
          ? Number((notionalValue * (riskSettings.slippagePct / 100)).toFixed(2))
          : 0;

      const liqMoveFrac = Math.max(0.01, 1 / input.leverage - 0.005);
      const liquidationPrice = roundToTick(
        input.direction === 'LONG'
          ? execEntry * (1 - liqMoveFrac)
          : execEntry * (1 + liqMoveFrac),
        input.symbol
      );

      const newPos: PaperPosition = {
        id: `POS-${input.symbol}-${Date.now().toString().slice(-6)}`,
        symbol: input.symbol,
        direction: input.direction,
        orderType: input.orderType,
        status: input.orderType === 'LIMIT' ? 'PENDING' : 'OPEN',
        entryPrice: execEntry,
        currentPrice: ticker.price,
        quantity,
        remainingQty: quantity,
        marginUsed: input.marginUsd,
        leverage: input.leverage,
        notionalValue,
        tp1: input.tp1,
        tp2: input.tp2,
        tp3: input.tp3,
        stopLoss: input.stopLoss,
        initialStopLoss: input.stopLoss,
        tp1Hit: false,
        tp2Hit: false,
        tp3Hit: false,
        breakEvenActive: false,
        entryFee,
        exitFees: 0,
        fundingAccrued: 0,
        slippageCost,
        realizedPnl: 0,
        unrealizedPnl: -entryFee,
        roiPct: Number(((-entryFee / input.marginUsd) * 100).toFixed(2)),
        liquidationPrice,
        signalId: input.signalId,
        openedAt: Date.now(),
      };

      setPaperBalance((b) => Number((b - input.marginUsd).toFixed(2)));
      setPaperPositions((prev) => [newPos, ...prev]);
      pushNotification({
        type: input.orderType === 'MARKET' ? 'ENTRY_REACHED' : 'NEW_SIGNAL',
        title: `Paper ${input.direction} ${input.orderType === 'MARKET' ? 'Opened' : 'Limit Placed'}: ${input.symbol}`,
        message: `${input.leverage}x $${input.marginUsd.toFixed(0)} margin @ ${formatPrice(execEntry, input.symbol)} (Fee $${entryFee})`,
        symbol: input.symbol,
        severity: 'info',
      });

      return { ok: true };
    },
    [paperPositions, riskSettings, paperBalance, getTicker, pushNotification]
  );

  const closePaperPosition = useCallback(
    (posId: string) => {
      let returnedUsd = 0;
      let closedSummary: { symbol: string; netPnl: number } | null = null;

      setPaperPositions((prev) =>
        prev.map((pos) => {
          if (pos.id !== posId || pos.status === 'CLOSED') return pos;
          if (pos.status === 'PENDING') {
            returnedUsd = pos.marginUsed;
            return {
              ...pos,
              status: 'CLOSED',
              remainingQty: 0,
              unrealizedPnl: 0,
              closedAt: Date.now(),
              closeReason: 'MANUAL_CLOSE',
            };
          }

          const livePrice = getTicker(pos.symbol).price;
          const isLong = pos.direction === 'LONG';
          const execPrice = isLong
            ? livePrice * (1 - riskSettings.slippagePct / 100)
            : livePrice * (1 + riskSettings.slippagePct / 100);
          const rawPnl = isLong
            ? (execPrice - pos.entryPrice) * pos.remainingQty
            : (pos.entryPrice - execPrice) * pos.remainingQty;
          const exitFee = pos.remainingQty * execPrice * (riskSettings.takerFeePct / 100);
          const netRem = rawPnl - exitFee;
          const remMargin = pos.marginUsed * (pos.remainingQty / pos.quantity);
          returnedUsd = Math.max(0, remMargin + netRem);

          const totalRealized = Number(
            (pos.realizedPnl + netRem - pos.entryFee - pos.fundingAccrued).toFixed(2)
          );
          const roiPct = Number(((totalRealized / pos.marginUsed) * 100).toFixed(2));
          closedSummary = { symbol: pos.symbol, netPnl: totalRealized };

          return {
            ...pos,
            status: 'CLOSED',
            currentPrice: livePrice,
            remainingQty: 0,
            exitFees: Number((pos.exitFees + exitFee).toFixed(2)),
            realizedPnl: totalRealized,
            unrealizedPnl: 0,
            roiPct,
            closedAt: Date.now(),
            closeReason: 'MANUAL_CLOSE',
          };
        })
      );

      if (returnedUsd > 0) {
        setPaperBalance((b) => Number((b + returnedUsd).toFixed(2)));
      }
      if (closedSummary) {
        const cs = closedSummary as { symbol: string; netPnl: number };
        pushNotification({
          type: cs.netPnl >= 0 ? 'TARGET_ACHIEVED' : 'STOP_LOSS_TRIGGERED',
          title: `Paper Position Closed: ${cs.symbol}`,
          message: `Manual close executed. Net realized PnL: ${cs.netPnl >= 0 ? '+' : ''}$${cs.netPnl}.`,
          symbol: cs.symbol,
          severity: cs.netPnl >= 0 ? 'success' : 'warning',
        });
      }
    },
    [getTicker, riskSettings, pushNotification]
  );

  const movePositionToBreakEven = useCallback(
    (posId: string) => {
      setPaperPositions((prev) =>
        prev.map((pos) => {
          if (pos.id !== posId || pos.status !== 'OPEN') return pos;
          const isLong = pos.direction === 'LONG';
          const be = roundToTick(
            isLong
              ? pos.entryPrice * (1 + (riskSettings.takerFeePct * 2.2) / 100)
              : pos.entryPrice * (1 - (riskSettings.takerFeePct * 2.2) / 100),
            pos.symbol
          );
          return { ...pos, stopLoss: be, breakEvenActive: true };
        })
      );
    },
    [riskSettings.takerFeePct]
  );

  const resetPaperAccount = useCallback((newBalance = 10000) => {
    setPaperBalance(newBalance);
    setPaperPositions([]);
    setRiskSettings((r) => ({ ...r, accountBalance: newBalance }));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const toggleStrategyStatus = useCallback(
    (id: string, status: StrategySource['status'], reason?: string) => {
      setStrategies((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, status, suspendReason: reason ?? s.suspendReason } : s
        )
      );
      addAuditEntry({
        actor: user.name,
        action: `STRATEGY_SET_${status}`,
        target: id,
        details: reason ?? `Strategy status updated to ${status}`,
        severity: status === 'SUSPENDED' ? 'warning' : 'info',
      });
    },
    [addAuditEntry, user.name]
  );

  const updateUserProfile = useCallback((patch: Partial<UserProfile>) => {
    setUser((prev) => ({ ...prev, ...patch }));
  }, []);

  const switchUserRole = useCallback(
    (role: 'TRADER' | 'ADMIN') => {
      setUser((prev) => ({ ...prev, role }));
      addAuditEntry({
        actor: user.name,
        action: 'ROLE_SWITCHED',
        target: user.id,
        details: `Switched workspace role to ${role}`,
        severity: 'info',
      });
    },
    [addAuditEntry, user.id, user.name]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const paperCompleted = useMemo(
    () => paperPositions.filter((p) => p.status === 'CLOSED').length,
    [paperPositions]
  );
  const paperWins = useMemo(
    () => paperPositions.filter((p) => p.status === 'CLOSED' && (p.realizedPnl ?? 0) > 0).length,
    [paperPositions]
  );
  const paperLosses = useMemo(
    () => paperPositions.filter((p) => p.status === 'CLOSED' && (p.realizedPnl ?? 0) <= 0).length,
    [paperPositions]
  );
  const paperWinRate = useMemo(
    () => (paperCompleted === 0 ? '0.0' : ((paperWins / paperCompleted) * 100).toFixed(1)),
    [paperCompleted, paperWins]
  );

  const value: CryptoStoreValue = {
    screen,
    setScreen,
    selectedSymbol,
    setSelectedSymbol,
    selectedTimeframe,
    setSelectedTimeframe,
    selectedSignalId,
    openSignalDetails,
    feedMode,
    wsConnected,
    tickers,
    getTicker,
    getCandles,
    loadCandlesForPair,
    liveSignals,
    historicalSignals,
    runFullScan,
    isScanning,
    lastScanTime,
    lastDataUpdate,
    paperBalance,
    paperPositions,
    openPaperOrder,
    closePaperPosition,
    movePositionToBreakEven,
    resetPaperAccount,
    notifications,
    unreadCount,
    paperCompleted,
    paperWins,
    paperLosses,
    paperWinRate,
    markNotificationRead,
    markAllNotificationsRead,
    pushNotification,
    notificationPrefs,
    setNotificationPrefs,
    riskSettings,
    setRiskSettings,
    strategies,
    setStrategies,
    toggleStrategyStatus,
    governance,
    setGovernance,
    auditLog,
    addAuditEntry,
    user,
    updateUserProfile,
    switchUserRole,
  };

  return (
    <CryptoStoreContext.Provider value={value}>{children}</CryptoStoreContext.Provider>
  );
};

export function useCryptoStore(): CryptoStoreValue {
  const ctx = useContext(CryptoStoreContext);
  if (!ctx) throw new Error('useCryptoStore must be used inside CryptoStoreProvider');
  return ctx;
}
