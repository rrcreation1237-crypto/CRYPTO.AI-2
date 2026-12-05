import React, { useMemo, useState } from 'react';
import { BarChart3, ShieldCheck } from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';
import { DirectionBadge, Panel, ScoreBadge, StatusBadge } from '../components/Badges';
import { formatPrice } from '../data/topPairs';

export const PerformanceScreen: React.FC = () => {
  const {
    historicalSignals,
    openSignalDetails,
    paperPositions,
  } = useCryptoStore();
  const [outcomeFilter, setOutcomeFilter] = useState<'ALL' | 'WIN' | 'LOSS'>('ALL');

  const paperStats = useMemo(() => {
    const closed = paperPositions.filter((p) => p.status === 'CLOSED');
    const wins = closed.filter((p) => (p.realizedPnl ?? 0) > 0);
    const losses = closed.filter((p) => (p.realizedPnl ?? 0) < 0);
    const breakeven = closed.filter((p) => (p.realizedPnl ?? 0) === 0);

    const grossWin = wins.reduce((s, p) => s + Math.max(0, p.realizedPnl ?? 0), 0);
    const grossLoss = Math.abs(losses.reduce((s, p) => s + Math.min(0, p.realizedPnl ?? 0), 0));
    const profitFactor =
      grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? 0 : 0;

    const avgRoi =
      closed.length > 0
        ? closed.reduce((s, p) => s + p.roiPct, 0) / closed.length
        : 0;

    // Calculate win/loss streaks from closed trades ordered by exit time
    const chrono = [...closed].sort(
      (a, b) => (a.closedAt ?? 0) - (b.closedAt ?? 0)
    );
    let currentStreak = 0;
    let longestWinStreak = 0;
    let longestLossStreak = 0;
    let tempWin = 0;
    let tempLoss = 0;
    for (const p of chrono) {
      const pnl = p.realizedPnl ?? 0;
      if (pnl > 0) {
        tempWin++;
        tempLoss = 0;
        longestWinStreak = Math.max(longestWinStreak, tempWin);
      } else if (pnl < 0) {
        tempLoss++;
        tempWin = 0;
        longestLossStreak = Math.max(longestLossStreak, tempLoss);
      } else {
        // breakeven resets streaks
        tempWin = 0;
        tempLoss = 0;
      }
    }
    // current streak = last non-breakeven run
    for (let i = chrono.length - 1; i >= 0; i--) {
      const pnl = chrono[i].realizedPnl ?? 0;
      if (pnl === 0) break;
      if (currentStreak === 0) {
        currentStreak = pnl > 0 ? 1 : -1;
      } else if ((currentStreak > 0 && pnl > 0) || (currentStreak < 0 && pnl < 0)) {
        currentStreak += pnl > 0 ? 1 : -1;
      } else {
        break;
      }
    }
    let eq = 10000;
    let peak = eq;
    let maxDd = 0;
    const curve = [{ label: 'Start', eq }];

    for (const p of chrono) {
      eq = eq + (p.realizedPnl ?? 0);
      peak = Math.max(peak, eq);
      const dd = ((peak - eq) / peak) * 100;
      maxDd = Math.max(maxDd, dd);
      curve.push({ label: p.symbol.replace('USDT', ''), eq: Number(eq.toFixed(2)) });
    }

    return {
      total: closed.length,
      wins: wins.length,
      losses: losses.length,
      breakeven: breakeven.length,
      currentStreak,
      longestWinStreak,
      longestLossStreak,
      winRate: closed.length > 0 ? ((wins.length / closed.length) * 100) : 0,
      profitFactor: Number(profitFactor.toFixed(2)),
      avgRoi: Number(avgRoi.toFixed(2)),
      maxDd: Number(maxDd.toFixed(2)),
      curve,
      insufficient: closed.length < 30,
    };
  }, [paperPositions]);

  const demoStats = useMemo(() => {
    const closed = historicalSignals.filter(
      (s) => s.status !== 'ACTIVE' && s.status !== 'NO_TRADE' && (s.realizedPnlPct ?? 0) !== 0
    );
    const wins = closed.filter((s) => (s.realizedPnlPct ?? 0) > 0);
    const losses = closed.filter((s) => (s.realizedPnlPct ?? 0) < 0);

    return {
      total: closed.length,
      wins: wins.length,
      losses: losses.length,
      winRate: closed.length > 0 ? ((wins.length / closed.length) * 100) : 0,
      isSeed: true,
      insufficient: closed.length < 30,
    };
  }, [historicalSignals]);

  const filteredSignals = useMemo(() => {
    return historicalSignals.filter((s) => {
      if (outcomeFilter === 'WIN') return (s.realizedPnlPct ?? 0) > 0;
      if (outcomeFilter === 'LOSS') return (s.realizedPnlPct ?? 0) <= 0;
      return true;
    });
  }, [historicalSignals, outcomeFilter]);

  const periodBreakdown = useMemo(() => {
    if (paperStats.total === 0) return [];

    return [
      {
        label: 'All Time',
        trades: paperStats.total,
        winRate: `${paperStats.winRate.toFixed(1)}%`,
        roi: `${paperStats.avgRoi >= 0 ? '+' : ''}${paperStats.avgRoi.toFixed(2)}%`,
        pnl: '',
      },
    ];
  }, [paperStats]);

  // SVG Equity Curve geometry
  const minEq = Math.min(...paperStats.curve.map((c) => c.eq));
  const maxEq = Math.max(...paperStats.curve.map((c) => c.eq));
  const span = Math.max(10, maxEq - minEq);
  const svgPoints = paperStats.curve
    .map((pt, i) => {
      const x = (i / Math.max(1, paperStats.curve.length - 1)) * 560;
      const y = 130 - ((pt.eq - minEq) / span) * 110;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Paper Trading Performance</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Actual closed paper trades — win rate, profit factor, ROI, and drawdown computed from real paper positions.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300">
          <ShieldCheck className="h-4 w-4" />
          Paper Trading MVP
        </div>
      </div>

      {/* Key Performance Metrics — Paper Trading (Real) */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {[
          {
            label: 'Completed Trades',
            value: `${paperStats.total}`,
            sub: `${paperStats.wins}W / ${paperStats.losses}L`,
          },
          {
            label: 'Paper Win Rate',
            value: paperStats.insufficient
              ? 'Insufficient Data'
              : `${paperStats.winRate.toFixed(1)}%`,
            sub: paperStats.insufficient
              ? `${paperStats.total}/30 verified trades`
              : 'Actual closed paper trades',
          },
          {
            label: 'Profit Factor',
            value: `${paperStats.profitFactor}`,
            sub: 'Net after fees/slip',
          },
          {
            label: 'Avg ROI / Trade',
            value: `${paperStats.avgRoi >= 0 ? '+' : ''}${paperStats.avgRoi.toFixed(2)}%`,
            sub: 'On leveraged margin',
          },
          {
            label: 'Max Drawdown',
            value: `${paperStats.maxDd}%`,
            sub: 'Account peak-to-trough',
          },
          {
            label: 'Paper Equity',
            value: `$${paperStats.curve[paperStats.curve.length - 1]?.eq.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
            sub: 'Simulated $10,000 base',
          },
        ].map((m) => (
          <Panel key={m.label} className="p-3.5">
            <div className="text-[11px] text-slate-400">{m.label}</div>
            <div className="mt-1 font-mono-num text-xl font-bold text-white">
              {m.value}
            </div>
            <div className="mt-0.5 text-[10px] text-slate-500">{m.sub}</div>
          </Panel>
        ))}
      </div>

      {paperStats.total === 0 && (
        <div className="rounded-lg border border-dashed border-slate-800 bg-slate-900/30 p-8 text-center">
          <div className="text-xs text-slate-500 mb-2">No completed paper trades yet</div>
          <div className="text-[11px] text-slate-400">
            Open and close paper positions in the Paper Trading terminal to populate performance metrics.
          </div>
        </div>
      )}

      {/* Equity Curve + Daily/Weekly/Monthly Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Panel className="lg:col-span-7 p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-white">Simulated Equity Curve ($10,000 Base)</h2>
            </div>
            <span className="font-mono-num text-xs font-semibold text-emerald-400">
              Latest: ${paperStats.curve[paperStats.curve.length - 1]?.eq.toLocaleString()}
            </span>
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0B0E14] p-3">
            <svg viewBox="0 0 560 150" className="w-full h-40 overflow-visible">
              <polyline
                fill="none"
                stroke="#10B981"
                strokeWidth="2.5"
                points={svgPoints}
              />
              {paperStats.curve.map((pt, i) => {
                const x = (i / Math.max(1, paperStats.curve.length - 1)) * 560;
                const y = 130 - ((pt.eq - minEq) / span) * 110;
                return (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r="3.5"
                    fill="#34D399"
                    className="hover:r-5"
                  />
                );
              })}
            </svg>
          </div>
        </Panel>

        <Panel className="lg:col-span-5 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Period Breakdown</h2>
          </div>

          <div className="space-y-2">
            {periodBreakdown.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-800 bg-slate-900/30 p-4 text-center">
                <div className="text-xs text-slate-500">No completed paper trades yet</div>
              </div>
            ) : (
              periodBreakdown.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#0B0E14] px-3 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">{row.label}</div>
                    <div className="text-[11px] text-slate-400">
                      {row.trades} trades • Win Rate {row.winRate}
                    </div>
                  </div>
                  <div className="text-right font-mono-num">
                    <div className="font-semibold text-emerald-400">
                      {row.roi}
                    </div>
                    <div className="text-[11px] text-slate-300">{row.pnl}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Panel>
      </div>

      {/* Demo Signal History — Seed Data (Not Real Trading Performance) */}
      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-amber-500/30">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Demo Signal History (Seed Data)
            </h2>
            <p className="text-[11px] text-amber-400">
              Demo signal records ({demoStats.total} trades, {demoStats.winRate.toFixed(1)}% win rate) — not real trading performance. Paper trading stats above reflect actual closed paper trades.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[10px] text-amber-300">
            <span>DEMO DATA</span>
          </div>
          <div className="flex gap-1.5">
            {(['ALL', 'WIN', 'LOSS'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setOutcomeFilter(f)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold border ${
                  outcomeFilter === f
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-800 bg-[#0B0E14] text-slate-400'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0B0E14] text-[11px] text-slate-400">
                <th className="px-4 py-3 font-medium">Pair & TF</th>
                <th className="px-3 py-3 font-medium">Direction</th>
                <th className="px-3 py-3 font-medium">Entry</th>
                <th className="px-3 py-3 font-medium">TP2 / SL</th>
                <th className="px-3 py-3 font-medium">Score</th>
                <th className="px-3 py-3 font-medium">Outcome</th>
                <th className="px-3 py-3 font-medium">Price Move %</th>
                <th className="px-3 py-3 font-medium">ROI % (5x)</th>
                <th className="px-4 py-3 font-medium text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredSignals.map((s) => {
                const pnl = s.realizedPnlPct ?? 0;
                const roi = s.realizedRoiPct ?? 0;
                return (
                  <tr key={s.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3">
                      <div className="font-bold text-white">{s.symbol}</div>
                      <div className="text-[10px] text-slate-500">
                        {s.timeframe} • {new Date(s.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <DirectionBadge direction={s.direction} />
                    </td>
                    <td className="px-3 py-3 font-mono-num text-slate-200">
                      ${formatPrice(s.entryPrice, s.symbol)}
                    </td>
                    <td className="px-3 py-3 font-mono-num text-[11px]">
                      <span className="text-emerald-400">{formatPrice(s.tp2, s.symbol)}</span>
                      {' / '}
                      <span className="text-rose-400">{formatPrice(s.stopLoss, s.symbol)}</span>
                    </td>
                    <td className="px-3 py-3">
                      <ScoreBadge score={s.score} />
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={s.status} />
                    </td>
                    <td
                      className={`px-3 py-3 font-mono-num font-semibold ${
                        pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {pnl >= 0 ? '+' : ''}
                      {pnl.toFixed(2)}%
                    </td>
                    <td
                      className={`px-3 py-3 font-mono-num font-semibold ${
                        roi >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {roi >= 0 ? '+' : ''}
                      {roi.toFixed(2)}%
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => openSignalDetails(s.id)}
                        className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                      >
                        Audit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
};
