import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Cpu,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';
import { DirectionBadge, Panel, ScoreBadge, StatusBadge } from '../components/Badges';
import { TradingChart } from '../components/TradingChart';
import { formatPrice } from '../data/topPairs';
import { calculateFuturesRiskPlan } from '../engine/riskEngine';

export const SignalDetailsScreen: React.FC = () => {
  const {
    liveSignals,
    historicalSignals,
    selectedSignalId,
    selectedSymbol,
    selectedTimeframe,
    getCandles,
    riskSettings,
    governance,
    openPaperOrder,
    setScreen,
  } = useCryptoStore();

  const signal = useMemo(() => {
    const all = [...liveSignals, ...historicalSignals];
    return (
      all.find((s) => s.id === selectedSignalId) ??
      liveSignals.find((s) => s.symbol === selectedSymbol) ??
      liveSignals[0]
    );
  }, [liveSignals, historicalSignals, selectedSignalId, selectedSymbol]);

  const [customLev, setCustomLev] = useState<number>(riskSettings.defaultLeverage);
  const [orderStatusMsg, setOrderStatusMsg] = useState<string | null>(null);

  if (!signal) {
    return (
      <Panel className="p-6 text-sm text-slate-400">
        No signal selected. Open Live Signals or AI Market Scanner to inspect a pair.
      </Panel>
    );
  }

  const candles = getCandles(signal.symbol, signal.timeframe ?? selectedTimeframe);
  const effectiveDirection = signal.direction === 'NO_TRADE' ? 'LONG' : signal.direction;
  const riskPlan = calculateFuturesRiskPlan({
    symbol: signal.symbol,
    direction: effectiveDirection,
    entryPrice: signal.entryPrice,
    settings: riskSettings,
    leverageOverride: customLev,
  });

  const handlePaperExecute = () => {
    if (signal.direction === 'NO_TRADE' || isStale) return;
    const res = openPaperOrder({
      symbol: signal.symbol,
      direction: signal.direction,
      orderType: 'MARKET',
      marginUsd: Number(riskPlan.marginRequired.toFixed(2)),
      leverage: customLev,
      tp1: riskPlan.tp1,
      tp2: riskPlan.tp2,
      tp3: riskPlan.tp3,
      stopLoss: riskPlan.stopLoss,
      signalId: signal.id,
    });
    setOrderStatusMsg(
      res.ok
        ? `Executed paper ${signal.direction} on ${signal.symbol} (${customLev}x leverage, $${riskPlan.marginRequired.toFixed(2)} margin).`
        : res.error ?? 'Order rejected'
    );
  };

  const expiresInMin = Math.max(0, Math.round((signal.expiresAt - Date.now()) / 60000));
  const isStale = signal.status === 'STALE';
  const generatedTime = new Date(signal.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const updatedTime = signal.updatedAt
    ? new Date(signal.updatedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : generatedTime;

  return (
    <div className="space-y-5 overflow-x-hidden">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setScreen('signals')}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Signals
          </button>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-white">{signal.symbol} Signal Analysis</h1>
            <DirectionBadge direction={signal.direction} size="md" />
            <StatusBadge status={signal.status} />
            <ScoreBadge score={signal.score} />
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Clock className="h-3.5 w-3.5" />
          <span>TF: {signal.timeframe}</span>
          <span>•</span>
          <span>Generated {generatedTime}</span>
          <span>• Updated {updatedTime}</span>
          <span>• Expires in ~{expiresInMin}m</span>
          {isStale && <span className="text-rose-400">STALE</span>}
        </div>
      </div>

      {orderStatusMsg && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          <span>{orderStatusMsg}</span>
          <button
            onClick={() => setScreen('paper-trading')}
            className="font-semibold underline"
          >
            View Paper Position →
          </button>
        </div>
      )}

      {isStale && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200 flex items-start gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            <strong>STALE SIGNAL:</strong> Market price has moved more than{' '}
            {governance.maxEntryDeviationPct}% from the entry zone. This signal is no longer a valid
            trade opportunity. Rescan for a fresh signal.
          </span>
        </div>
      )}

      {/* Chart + Risk Calculator */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-8 p-4 space-y-3">
          <TradingChart
            symbol={signal.symbol}
            candles={candles}
            height={420}
            overlays={{ ema20: true, ema50: true, ema200: true, vwap: true, bollinger: true }}
            signal={signal}
          />

          {/* Indicator Telemetry Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1">
            {[
              { label: 'RSI (14)', value: signal.indicatorsSnapshot.rsi14.toFixed(1) },
              {
                label: 'MACD Hist',
                value: signal.indicatorsSnapshot.macdHistogram.toFixed(3),
              },
              {
                label: 'Volume Ratio',
                value: `${signal.indicatorsSnapshot.volumeRatio.toFixed(2)}x`,
              },
              {
                label: 'ATR %',
                value: `${signal.indicatorsSnapshot.atrPct.toFixed(2)}%`,
              },
              {
                label: 'Funding Rate',
                value: `${(signal.fundingRateSnapshot * 100).toFixed(4)}%`,
              },
              {
                label: '24h OI Δ',
                value: `${signal.oiChangeSnapshot >= 0 ? '+' : ''}${signal.oiChangeSnapshot.toFixed(1)}%`,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-slate-800/80 bg-[#0B0E14] px-3 py-2"
              >
                <div className="text-[10px] text-slate-500">{item.label}</div>
                <div className="font-mono-num text-xs font-semibold text-white mt-0.5">
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </Panel>

        {/* Right Side: Futures Risk & Position Calculator */}
        <Panel className="xl:col-span-4 p-4 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">Futures Execution & Risk Plan</h2>
              <span className="text-[11px] text-cyan-300 font-mono-num">
                R:R {signal.riskRewardRatio}x
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>Leverage ({customLev}x)</span>
                <span className="text-amber-300">
                  Underlying ±{(riskSettings.defaultStopLossRoiPct / customLev).toFixed(2)}% = ±
                  {riskSettings.defaultStopLossRoiPct}% ROI
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={20}
                value={customLev}
                onChange={(e) => setCustomLev(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#0B0E14] p-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Entry Zone</span>
                <span className={`font-mono-num text-sky-300 ${isStale ? 'line-through opacity-60' : ''}`}>
                  {formatPrice(signal.entryZone[0], signal.symbol)} –{' '}
                  {formatPrice(signal.entryZone[1], signal.symbol)}
                  {isStale && <span className="text-xs text-rose-400 ml-1">STALE</span>}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">TP1 ({riskSettings.partialBooking.tp1Pct}% partial)</span>
                <span className="font-mono-num text-emerald-300">
                  {formatPrice(signal.tp1, signal.symbol)} (+{signal.underlyingTpPct}% / +
                  {signal.roiTpPct}% ROI)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">
                  TP2 ({riskSettings.partialBooking.tp2Pct}% partial)
                </span>
                <span className="font-mono-num font-semibold text-emerald-400">
                  {formatPrice(signal.tp2, signal.symbol)} (+{signal.underlyingTpPct}% / +
                  {signal.roiTpPct}% ROI)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">
                  TP3 ({riskSettings.partialBooking.tp3Pct}% runner)
                </span>
                <span className="font-mono-num text-emerald-500">
                  {formatPrice(signal.tp3, signal.symbol)} (+{signal.underlyingTpPct}% / +
                  {signal.roiTpPct}% ROI)
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-2">
                <span className="text-slate-400">Stop Loss</span>
                <span className="font-mono-num font-semibold text-rose-400">
                  {formatPrice(signal.stopLoss, signal.symbol)} (-{signal.underlyingSlPct}% / -
                  {signal.roiSlPct}% ROI)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Est. Liquidation</span>
                <span className="font-mono-num text-amber-300">
                  {formatPrice(riskPlan.liquidationPrice, signal.symbol)}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#0B0E14] p-3 space-y-1.5 text-[11px]">
              <div className="font-semibold text-slate-300 mb-1">
                Position Sizing ({riskSettings.riskPerTradePct}% of ${riskSettings.accountBalance})
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Margin Required</span>
                <span className="font-mono-num text-white">${riskPlan.marginRequired.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Position Notional</span>
                <span className="font-mono-num text-white">${riskPlan.positionNotional.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Est. Fees + Slippage + 8h Funding</span>
                <span className="font-mono-num text-amber-300">
                  -$
                  {(
                    riskPlan.estimatedEntryFee +
                    riskPlan.estimatedExitFee +
                    riskPlan.estimatedSlippageCost +
                    riskPlan.estimatedFunding8h
                  ).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {signal.direction !== 'NO_TRADE' && !isStale ? (
            <button
              onClick={handlePaperExecute}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold ${
                signal.direction === 'LONG'
                  ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                  : 'bg-rose-500 text-white hover:bg-rose-400'
              }`}
            >
              <Wallet className="h-4 w-4" />
              Open Paper {signal.direction} Position
            </button>
          ) : (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                {isStale
                  ? 'Execution locked: Signal is STALE — entry price has deviated beyond allowed threshold.'
                  : 'Execution locked: AI confirmation gate rated this setup NO TRADE.'}
              </span>
            </div>
          )}
        </Panel>
      </div>

      {/* Multi-Model Ensemble Votes + Conditions & Invalidation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Panel className="lg:col-span-7 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-white">
              Independent AI/ML Model Breakdown
            </h2>
          </div>

          <div className="space-y-2.5">
            {signal.modelVotes.map((m) => (
              <div
                key={m.modelName}
                className="rounded-lg border border-slate-800/80 bg-[#0B0E14] p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-white">{m.modelName}</div>
                    <div className="text-[10px] text-slate-500">
                      {m.category} • Weight {(m.weight * 100).toFixed(0)}%
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <DirectionBadge direction={m.vote} />
                    <span className="font-mono-num text-xs text-slate-300">
                      {m.confidence}% conf
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-400">{m.rationale}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="lg:col-span-5 p-4 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Entry Confirmation Conditions
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
              {signal.entryConditions.map((cond, idx) => (
                <li
                  key={idx}
                  className="rounded border border-slate-800/80 bg-[#0B0E14] px-3 py-2"
                >
                  {cond}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-rose-400" />
              Invalidation & Expiry Rules
            </h3>
            <div className="mt-2 rounded-lg border border-rose-500/25 bg-rose-500/8 p-3 text-xs text-rose-200 space-y-1">
              <div>
                <strong>Invalidation Price:</strong>{' '}
                <span className="font-mono-num">
                  {formatPrice(signal.invalidationPrice, signal.symbol)}
                </span>
              </div>
              <p className="text-[11px] text-rose-300/90">{signal.invalidationCondition}</p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Why This Decision Was Generated
            </h3>
            <ul className="mt-2 list-disc pl-4 space-y-1 text-xs text-slate-300">
              {signal.explanation.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        </Panel>
      </div>
    </div>
  );
};
