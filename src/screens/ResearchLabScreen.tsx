import React, { useMemo, useState } from 'react';
import { AlertOctagon, BookOpen, CheckCircle2, Play, Youtube } from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';
import { Panel } from '../components/Badges';
import { runWalkForwardBacktest } from '../engine/backtestEngine';
import { BacktestResult, Timeframe } from '../types/trading';

export const ResearchLabScreen: React.FC = () => {
  const {
    strategies,
    tickers,
    getCandles,
    riskSettings,
    toggleStrategyStatus,
    governance,
  } = useCryptoStore();

  const [selectedStratId, setSelectedStratId] = useState(strategies[0].id);
  const [btSymbol, setBtSymbol] = useState('BTCUSDT');
  const [btTf, setBtTf] = useState<Timeframe>('1h');
  const [btLeverage, setBtLeverage] = useState(riskSettings.defaultLeverage);
  const [btCapital, setBtCapital] = useState(10000);
  const [lastResult, setLastResult] = useState<BacktestResult | null>(null);

  const selectedStrategy =
    strategies.find((s) => s.id === selectedStratId) ?? strategies[0];

  const handleRunBacktest = () => {
    const candles = getCandles(btSymbol, btTf);
    const result = runWalkForwardBacktest({
      strategy: selectedStrategy,
      symbol: btSymbol,
      timeframe: btTf,
      candles,
      initialCapital: btCapital,
      leverage: btLeverage,
      riskSettings,
      inSampleRatio: 0.65,
    });
    setLastResult(result);

    if (
      !result.passedValidation &&
      result.outOfSampleProfitFactor < governance.autoSuspendProfitFactorBelow &&
      selectedStrategy.status === 'ACTIVE'
    ) {
      toggleStrategyStatus(
        selectedStrategy.id,
        'SUSPENDED',
        `Auto-suspended by Research Lab: OOS Profit Factor ${result.outOfSampleProfitFactor} < ${governance.autoSuspendProfitFactorBelow} on ${btSymbol} ${btTf}`
      );
    }
  };

  const equitySvg = useMemo(() => {
    if (!lastResult || lastResult.equityCurve.length < 2) return '';
    const eqs = lastResult.equityCurve.map((p) => p.equity);
    const min = Math.min(...eqs);
    const max = Math.max(...eqs);
    const span = Math.max(10, max - min);
    return lastResult.equityCurve
      .map((pt, i) => {
        const x = (i / Math.max(1, lastResult.equityCurve.length - 1)) * 560;
        const y = 120 - ((pt.equity - min) / span) * 100;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [lastResult]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white">AI Strategy Research Lab & Backtester</h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Walk-forward out-of-sample auditing of trading books, YouTube tutorials, Telegram feeds & internal ML bots.
        </p>
      </div>

      {/* Source Accuracy Leaderboard */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {strategies.map((s) => (
          <Panel
            key={s.id}
            className={`p-4 flex flex-col justify-between ${
              s.status === 'SUSPENDED'
                ? 'border-rose-500/30 bg-[#120F14]'
                : s.id === selectedStratId
                ? 'border-cyan-500/40'
                : ''
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                  {s.category === 'YOUTUBE' ? (
                    <Youtube className="h-3 w-3 text-rose-400" />
                  ) : (
                    <BookOpen className="h-3 w-3 text-cyan-400" />
                  )}
                  {s.category}
                </span>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                    s.status === 'ACTIVE'
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : s.status === 'SUSPENDED'
                      ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                      : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {s.status}
                </span>
              </div>

              <h3 className="mt-2 text-sm font-bold text-white">{s.name}</h3>
              <div className="text-[11px] text-slate-400 mt-0.5">{s.authorOrChannel}</div>
              <p className="mt-2 text-xs text-slate-300 leading-relaxed">{s.description}</p>

              {s.suspendReason && (
                <div className="mt-2 rounded border border-rose-500/30 bg-rose-500/10 p-2 text-[11px] text-rose-300">
                  {s.suspendReason}
                </div>
              )}
            </div>

            <div className="mt-3 pt-3 border-t border-slate-800 space-y-2">
              <div className="grid grid-cols-3 gap-2 text-xs font-mono-num">
                <div>
                  <div className="text-[10px] text-slate-500">OOS Win%</div>
                  <div className="text-white font-semibold">{s.outOfSampleWinRate}%</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Profit Factor</div>
                  <div
                    className={`font-semibold ${
                      s.profitFactor >= 1.2 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {s.profitFactor}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Max DD</div>
                  <div className="text-amber-300 font-semibold">{s.maxDrawdownPct}%</div>
                </div>
              </div>

              <button
                onClick={() => setSelectedStratId(s.id)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                Load into Walk-Forward Backtester
              </button>
            </div>
          </Panel>
        ))}
      </div>

      {/* Interactive Walk-Forward Backtester */}
      <Panel className="p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-base font-bold text-white">
              Walk-Forward Historical Backtester (Zero Look-Ahead Bias)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Evaluates 65% In-Sample / 35% Out-of-Sample split with conservative SL-first candle fill, taker fees & slippage.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="block text-[10px] text-slate-400">Strategy</span>
              <select
                value={selectedStratId}
                onChange={(e) => setSelectedStratId(e.target.value)}
                className="rounded-lg border border-slate-700 bg-[#0B0E14] px-2.5 py-1.5 text-white"
              >
                {strategies.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[10px] text-slate-400">Pair</span>
              <select
                value={btSymbol}
                onChange={(e) => setBtSymbol(e.target.value)}
                className="rounded-lg border border-slate-700 bg-[#0B0E14] px-2.5 py-1.5 text-white"
              >
                {tickers.map((t) => (
                  <option key={t.symbol} value={t.symbol}>
                    {t.symbol}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[10px] text-slate-400">Timeframe</span>
              <select
                value={btTf}
                onChange={(e) => setBtTf(e.target.value as Timeframe)}
                className="rounded-lg border border-slate-700 bg-[#0B0E14] px-2.5 py-1.5 text-white"
              >
                {(['5m', '15m', '1h', '4h'] as Timeframe[]).map((tf) => (
                  <option key={tf} value={tf}>
                    {tf}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="block text-[10px] text-slate-400">Leverage</span>
              <input
                type="number"
                min={1}
                max={20}
                value={btLeverage}
                onChange={(e) => setBtLeverage(Number(e.target.value))}
                className="w-16 rounded-lg border border-slate-700 bg-[#0B0E14] px-2.5 py-1.5 font-mono-num text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="block text-[10px] text-slate-400">Capital ($)</span>
              <input
                type="number"
                min={500}
                step={500}
                value={btCapital}
                onChange={(e) => setBtCapital(Number(e.target.value))}
                className="w-24 rounded-lg border border-slate-700 bg-[#0B0E14] px-2.5 py-1.5 font-mono-num text-white"
              />
            </label>

            <button
              onClick={handleRunBacktest}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <Play className="h-3.5 w-3.5" />
              Run Backtest
            </button>
          </div>
        </div>

        {lastResult ? (
          <div className="space-y-4">
            <div
              className={`rounded-lg border p-3 flex items-center gap-2 text-xs ${
                lastResult.passedValidation
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
              }`}
            >
              {lastResult.passedValidation ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertOctagon className="h-4 w-4 text-rose-400 shrink-0" />
              )}
              <span>{lastResult.validationNotes[lastResult.validationNotes.length - 1]}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                ['OOS Trades', `${lastResult.outOfSampleTrades}`],
                ['OOS Win Rate', `${lastResult.outOfSampleWinRate}%`],
                ['OOS Profit Factor', `${lastResult.outOfSampleProfitFactor}`],
                ['Net Return', `${lastResult.netReturnPct >= 0 ? '+' : ''}${lastResult.netReturnPct}%`],
                ['Max Drawdown', `${lastResult.maxDrawdownPct}%`],
                ['Fees & Slippage', `$${lastResult.totalFeesAndSlippageUsd}`],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg border border-slate-800 bg-[#0B0E14] p-3">
                  <div className="text-[10px] text-slate-400">{k}</div>
                  <div className="font-mono-num text-base font-bold text-white mt-0.5">{v}</div>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#0B0E14] p-3">
              <div className="text-xs font-semibold text-slate-300 mb-2">
                Backtest Equity Curve ({lastResult.totalCandles} candles analyzed)
              </div>
              <svg viewBox="0 0 560 135" className="w-full h-36">
                <polyline
                  fill="none"
                  stroke={lastResult.netReturnPct >= 0 ? '#10B981' : '#EF4444'}
                  strokeWidth="2.5"
                  points={equitySvg}
                />
              </svg>
            </div>

            <ul className="list-disc pl-5 text-xs text-slate-400 space-y-1">
              {lastResult.validationNotes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
            Select a strategy, pair, and timeframe above, then click <strong>Run Backtest</strong> to compute real out-of-sample walk-forward metrics.
          </div>
        )}
      </Panel>
    </div>
  );
};
