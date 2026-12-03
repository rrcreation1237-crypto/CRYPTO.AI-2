import React from 'react';
import { Cpu, GitBranch, Layers, ShieldCheck } from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';
import { DirectionBadge, Panel, ScoreBadge } from '../components/Badges';
import { usePairSignalsAllTf } from '../hooks/usePairSignal';
import { formatCompactUsd, formatPrice } from '../data/topPairs';
import { Timeframe } from '../types/trading';

export const AiAnalysisCentreScreen: React.FC = () => {
  const {
    tickers,
    selectedSymbol,
    setSelectedSymbol,
    selectedTimeframe,
    setSelectedTimeframe,
    getTicker,
    governance,
    openSignalDetails,
  } = useCryptoStore();

  const allTfSignals = usePairSignalsAllTf(selectedSymbol);
  const activeEntry = allTfSignals.find((x) => x.tf === selectedTimeframe);
  const active = activeEntry?.signal ?? allTfSignals[2]?.signal;
  const ind = active.indicatorsSnapshot;
  const ticker = getTicker(selectedSymbol);

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">AI Analysis Centre</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Deep multi-model consensus, indicator telemetry, derivatives orderflow & confirmation gates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedSymbol}
            onChange={(e) => setSelectedSymbol(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
          >
            {tickers.map((t) => (
              <option key={t.symbol} value={t.symbol}>
                {t.symbol} — ${formatPrice(t.price, t.symbol)}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5">
            {(['5m', '15m', '1h', '4h'] as Timeframe[]).map((tf) => (
              <button
                key={tf}
                onClick={() => setSelectedTimeframe(tf)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md ${
                  selectedTimeframe === tf
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Multi-timeframe alignment cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {allTfSignals.map(({ tf, signal }) => (
          <Panel
            key={tf}
            className={`p-3.5 cursor-pointer transition-colors ${
              tf === selectedTimeframe ? 'border-cyan-500/50' : 'hover:border-slate-700'
            }`}
          >
            <div
              onClick={() => setSelectedTimeframe(tf)}
              className="flex items-center justify-between"
            >
              <span className="text-xs font-bold text-white">{tf} Horizon</span>
              <DirectionBadge direction={signal.direction} />
              {signal.status === 'STALE' && (
                <span className="rounded bg-rose-500/15 px-1 py-0 text-[9px] font-semibold text-rose-400 border border-rose-500/30">
                  STALE
                </span>
              )}
            </div>
            <div
              onClick={() => setSelectedTimeframe(tf)}
              className="mt-2 flex items-center justify-between text-xs"
            >
              <span className="text-slate-400">
                {signal.indicatorsSnapshot.structure.replace(/_/g, ' ')}
              </span>
              <ScoreBadge score={signal.score} />
            </div>
          </Panel>
        ))}
      </div>

      {/* Main Model & Technical Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-7 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-white">
                4-Model Ensemble Scoring ({selectedSymbol} • {selectedTimeframe})
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <DirectionBadge direction={active.direction} size="md" />
              <ScoreBadge score={active.score} />
              {active.status === 'STALE' && (
                <span className="inline-flex items-center gap-1 rounded bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-400 border border-rose-500/30">
                  STALE
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {active.modelVotes.map((m) => (
              <div
                key={m.modelName}
                className="rounded-lg border border-slate-800 bg-[#0B0E14] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">{m.modelName}</div>
                    <div className="text-[11px] text-slate-500">
                      {m.category} • Ensemble Weight {(m.weight * 100).toFixed(0)}%
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <DirectionBadge direction={m.vote} />
                    <span className="font-mono-num text-xs text-slate-200">
                      {m.confidence}%
                    </span>
                  </div>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      m.vote === 'LONG'
                        ? 'bg-emerald-500'
                        : m.vote === 'SHORT'
                        ? 'bg-rose-500'
                        : 'bg-amber-400'
                    }`}
                    style={{ width: `${m.confidence}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-400">{m.rationale}</p>
              </div>
            ))}
          </div>

          {active.direction === 'NO_TRADE' && active.rejectionReasons.length > 0 && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 space-y-2">
              <div className="flex items-start gap-2 text-xs text-rose-300">
                <ShieldCheck className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                <div>
                  <div className="font-semibold text-rose-300">Reasons for NO TRADE:</div>
                  <ul className="list-disc pl-3 text-[11px] text-rose-300/90 space-y-0.5 mt-1">
                    {active.rejectionReasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {active.status === 'STALE' && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 space-y-2">
              <div className="flex items-start gap-2 text-xs text-rose-300">
                <ShieldCheck className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                <div>
                  <div className="font-semibold text-rose-300">Signal is STALE:</div>
                  <ul className="list-disc pl-3 text-[11px] text-rose-300/90 space-y-0.5 mt-1">
                    <li>
                      Market price has moved more than{' '}
                      {governance.maxEntryDeviationPct}% from the entry zone. Entry zone is no longer
                      valid.
                    </li>
                    <li>Rescan for a fresh signal before considering entry.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              onClick={() => openSignalDetails(active.id)}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
            >
              Open Full Signal Execution Plan →
            </button>
          </div>
        </Panel>

        <Panel className="xl:col-span-5 p-4 space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-white">
              Technical & Derivatives Feature Matrix
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            {[
              ['EMA 20', `$${formatPrice(ind.ema20, selectedSymbol)}`],
              ['EMA 50', `$${formatPrice(ind.ema50, selectedSymbol)}`],
              ['EMA 200', `$${formatPrice(ind.ema200, selectedSymbol)}`],
              ['Anchored VWAP', `$${formatPrice(ind.vwap, selectedSymbol)}`],
              ['RSI (14)', ind.rsi14.toFixed(2)],
              ['MACD Hist', ind.macdHistogram.toFixed(4)],
              ['Bollinger Width', `${ind.bbWidthPct.toFixed(2)}%`],
              ['BB %B Position', `${(ind.bbPercentB * 100).toFixed(1)}%`],
              ['ATR (14) %', `${ind.atrPct.toFixed(2)}%`],
              ['Volume Spike', `${ind.volumeRatio.toFixed(2)}x avg`],
              ['Funding Rate (8h)', `${(ticker.fundingRate * 100).toFixed(4)}%`],
              ['Open Interest', formatCompactUsd(ticker.openInterest)],
            ].map(([label, val]) => (
              <div
                key={label}
                className="rounded-lg border border-slate-800/80 bg-[#0B0E14] px-3 py-2"
              >
                <div className="text-[10px] text-slate-500">{label}</div>
                <div className="font-mono-num font-semibold text-slate-100 mt-0.5">{val}</div>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#0B0E14] p-3 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-white">
              <GitBranch className="h-3.5 w-3.5 text-purple-400" />
              Confirmation Gate Audit
            </div>
            {active.rejectionReasons.length === 0 ? (
              <div className="flex items-start gap-2 text-emerald-300 text-[11px]">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  All confirmation gates passed (Score {active.score} ≥ {governance.minSignalScore}, Net R:R {active.riskRewardRatio} ≥ {governance.minRiskReward}).
                </span>
              </div>
            ) : (
              <ul className="list-disc pl-4 text-[11px] text-amber-300 space-y-1">
                {active.rejectionReasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
};
