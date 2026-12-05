import React from 'react';
import {
  Activity,
  ArrowUpRight,
  Bell,
  BookOpen,
  Radar,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';
import { DirectionBadge, Panel, ScoreBadge } from '../components/Badges';
import { formatCompactUsd, formatPrice } from '../data/topPairs';
import { TradingChart } from '../components/TradingChart';

export const HomeDashboard: React.FC = () => {
  const {
    tickers,
    liveSignals,
    historicalSignals,
    paperBalance,
    paperPositions,
    paperCompleted,
    paperWins,
    paperLosses,
    paperWinRate,
    selectedSymbol,
    selectedTimeframe,
    getCandles,
    setScreen,
    openSignalDetails,
    notifications,
    riskSettings,
    strategies,
  } = useCryptoStore();

  const confirmedSignals = liveSignals.filter((s) => s.direction !== 'NO_TRADE');
  const noTradeCount = liveSignals.filter((s) => s.direction === 'NO_TRADE').length;

  const openPositions = paperPositions.filter((p) => p.status !== 'CLOSED');
  const unrealizedTotal = openPositions.reduce((s, p) => s + p.unrealizedPnl, 0);
  const usedMargin = openPositions.reduce((s, p) => s + p.marginUsed, 0);
  const totalEquity = paperBalance + usedMargin + unrealizedTotal;

  const closedSignals = historicalSignals.filter(
    (s) => s.status !== 'ACTIVE' && s.status !== 'NO_TRADE'
  );
  const winningSignals = closedSignals.filter((s) => (s.realizedPnlPct ?? 0) > 0);
  const demoWinRate =
    closedSignals.length > 0
      ? ((winningSignals.length / closedSignals.length) * 100).toFixed(1)
      : '0.0';

  const topChartSignal =
    confirmedSignals.find((s) => s.symbol === selectedSymbol) ?? confirmedSignals[0] ?? null;
  const chartSymbol = topChartSignal?.symbol ?? selectedSymbol;
  const chartCandles = getCandles(chartSymbol, selectedTimeframe);
  const activeStrategies = strategies.filter((s) => s.status === 'ACTIVE').length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            CRYPTO AI Command Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Multi-model perpetual futures intelligence across Top 20 pairs • Capital protection & verified paper-trading MVP
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setScreen('scanner')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <Radar className="h-3.5 w-3.5 text-cyan-400" />
            AI Scanner ({tickers.length} Pairs)
          </button>
          <button
            onClick={() => setScreen('paper-trading')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Wallet className="h-3.5 w-3.5" />
            Paper Terminal
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Panel className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Paper Account Equity</span>
            <Wallet className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-white">
            ${totalEquity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Free: ${paperBalance.toFixed(0)}</span>
            <span
              className={`font-mono-num font-semibold ${
                unrealizedTotal >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              uPnL: {unrealizedTotal >= 0 ? '+' : ''}${unrealizedTotal.toFixed(2)}
            </span>
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Confirmed Signals ({selectedTimeframe})</span>
            <Activity className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-bold text-white">
              {confirmedSignals.length}
            </span>
            <span className="text-xs text-slate-400">/ {liveSignals.length} scanned</span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px]">
            <span className="text-emerald-400">
              {confirmedSignals.filter((s) => s.direction === 'LONG').length} LONG /{' '}
              <span className="text-rose-400">
                {confirmedSignals.filter((s) => s.direction === 'SHORT').length} SHORT
              </span>
            </span>
            <span className="text-amber-300">{noTradeCount} NO TRADE</span>
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Paper Trading Win Rate</span>
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-white">
            {paperWinRate}%
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
            <span>
              {paperCompleted} completed trades ({paperWins}W / {paperLosses}L)
            </span>
            <button
              onClick={() => setScreen('performance')}
              className="text-cyan-400 hover:underline"
            >
              Ledger →
            </button>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
            <span className="flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 opacity-50" />
              Demo signal win rate (seed data): {demoWinRate}%
            </span>
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Risk Guard & Research</span>
            <BookOpen className="h-4 w-4 text-purple-400" />
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-white">
            +{riskSettings.defaultTakeProfitRoiPct}% / -{riskSettings.defaultStopLossRoiPct}%
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
            <span>ROI Target ({riskSettings.defaultLeverage}x lev)</span>
            <span className="text-emerald-400">{activeStrategies} Active Models</span>
          </div>
        </Panel>
      </div>

      {/* Main Grid: Live Chart + Top Signals */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-7 p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-white">
                  {chartSymbol} • {selectedTimeframe} Perpetual Chart
                </h2>
                {topChartSignal && <DirectionBadge direction={topChartSignal.direction} />}
              </div>
              <p className="text-[11px] text-slate-400">
                Real-time candlesticks with EMA20/50, VWAP & AI Signal levels
              </p>
            </div>
            <button
              onClick={() => setScreen('charts')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
            >
              Full Terminal <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <TradingChart
            symbol={chartSymbol}
            candles={chartCandles}
            height={360}
            signal={topChartSignal}
          />
        </Panel>

        <Panel className="xl:col-span-5 p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Top High-Confluence Signals</h2>
              <p className="text-[11px] text-slate-400">
                Weak & conflicting setups automatically filtered to NO TRADE
              </p>
            </div>
            <button
              onClick={() => setScreen('signals')}
              className="text-xs font-medium text-emerald-400 hover:underline"
            >
              View All →
            </button>
          </div>

          <div className="space-y-2.5 flex-1">
            {confirmedSignals.slice(0, 4).map((sig) => (
              <div
                key={sig.id}
                onClick={() => openSignalDetails(sig.id)}
                className="cursor-pointer rounded-lg border border-slate-800 bg-[#0B0E14] p-3 hover:border-slate-600 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-white">{sig.symbol}</span>
                    <DirectionBadge direction={sig.direction} />
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                      {sig.timeframe}
                    </span>
                  </div>
                  <ScoreBadge score={sig.score} />
                </div>

                <div className="mt-2 grid grid-cols-4 gap-2 text-[11px]">
                  <div>
                    <div className="text-slate-500">Entry</div>
                    <div className="font-mono-num text-slate-200">
                      {formatPrice(sig.entryPrice, sig.symbol)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">TP2 (+{sig.roiTpPct}%)</div>
                    <div className="font-mono-num text-emerald-400">
                      {formatPrice(sig.tp2, sig.symbol)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">SL (-{sig.roiSlPct}%)</div>
                    <div className="font-mono-num text-rose-400">
                      {formatPrice(sig.stopLoss, sig.symbol)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Net R:R</div>
                    <div className="font-mono-num text-cyan-300">{sig.riskRewardRatio}x</div>
                  </div>
                </div>
              </div>
            ))}

            {confirmedSignals.length === 0 && (
              <div className="rounded-lg border border-amber-500/25 bg-amber-500/8 p-4 text-xs text-amber-200">
                All 20 scanned pairs currently sit in NO TRADE due to model conflict or low volume confirmation. Switch timeframes or check Scanner diagnostics.
              </div>
            )}
          </div>
        </Panel>
      </div>

      {/* Bottom Row: Market Pulse + Smart Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Panel className="lg:col-span-7 p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-white">Top Futures Market Pulse</h2>
            <button
              onClick={() => setScreen('futures-overview')}
              className="text-xs text-cyan-400 hover:underline"
            >
              Futures Overview →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                  <th className="pb-2 font-medium">Pair</th>
                  <th className="pb-2 font-medium">Price</th>
                  <th className="pb-2 font-medium">24h %</th>
                  <th className="pb-2 font-medium">Funding</th>
                  <th className="pb-2 font-medium">Open Interest</th>
                  <th className="pb-2 font-medium">Regime</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {tickers.slice(0, 6).map((t) => (
                  <tr
                    key={t.symbol}
                    onClick={() => {
                      setScreen('charts');
                    }}
                    className="hover:bg-slate-800/30 cursor-pointer"
                  >
                    <td className="py-2.5 font-semibold text-white">{t.symbol}</td>
                    <td className="py-2.5 font-mono-num text-slate-200">
                      ${formatPrice(t.price, t.symbol)}
                    </td>
                    <td
                      className={`py-2.5 font-mono-num font-semibold ${
                        t.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      <span className="inline-flex items-center gap-0.5">
                        {t.change24h >= 0 ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : (
                          <TrendingDown className="h-3 w-3" />
                        )}
                        {t.change24h >= 0 ? '+' : ''}
                        {t.change24h.toFixed(2)}%
                      </span>
                    </td>
                    <td
                      className={`py-2.5 font-mono-num ${
                        t.fundingRate >= 0 ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {(t.fundingRate * 100).toFixed(4)}%
                    </td>
                    <td className="py-2.5 font-mono-num text-slate-300">
                      {formatCompactUsd(t.openInterest)}
                    </td>
                    <td className="py-2.5">
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                        {t.regime.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel className="lg:col-span-5 p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-semibold text-white">Recent Smart Alerts</h2>
            </div>
            <button
              onClick={() => setScreen('notifications')}
              className="text-xs text-cyan-400 hover:underline"
            >
              All Alerts →
            </button>
          </div>
          <div className="space-y-2">
            {notifications.slice(0, 4).map((n) => (
              <div
                key={n.id}
                className="rounded-lg border border-slate-800/80 bg-[#0B0E14] p-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-100">{n.title}</span>
                  <span className="text-[10px] text-slate-500">
                    {new Date(n.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400 line-clamp-2">{n.message}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
};
