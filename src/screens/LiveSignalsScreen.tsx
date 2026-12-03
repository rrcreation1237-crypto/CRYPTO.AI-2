import React, { useMemo, useState } from 'react';
import { Filter, RefreshCw, Search, ShieldAlert, Sparkles, Wallet } from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';
import { DirectionBadge, Panel, ScoreBadge } from '../components/Badges';
import { formatPrice } from '../data/topPairs';
import { SignalDirection, Timeframe } from '../types/trading';
import { calculateFuturesRiskPlan } from '../engine/riskEngine';

export const LiveSignalsScreen: React.FC = () => {
  const {
    liveSignals,
    selectedTimeframe,
    setSelectedTimeframe,
    runFullScan,
    isScanning,
    openSignalDetails,
    openPaperOrder,
    riskSettings,
    setScreen,
  } = useCryptoStore();

  const [directionFilter, setDirectionFilter] = useState<'ALL' | SignalDirection>('ALL');
  const [search, setSearch] = useState('');
  const [minScore, setMinScore] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return liveSignals.filter((sig) => {
      if (directionFilter !== 'ALL' && sig.direction !== directionFilter) return false;
      if (sig.score < minScore) return false;
      if (search && !sig.symbol.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [liveSignals, directionFilter, minScore, search]);

  const handlePaperTrade = (sig: (typeof liveSignals)[0]) => {
    if (sig.direction === 'NO_TRADE' || sig.status === 'STALE') return;
    const plan = calculateFuturesRiskPlan({
      symbol: sig.symbol,
      direction: sig.direction,
      entryPrice: sig.entryPrice,
      settings: riskSettings,
    });
    const res = openPaperOrder({
      symbol: sig.symbol,
      direction: sig.direction,
      orderType: 'MARKET',
      marginUsd: Number(plan.marginRequired.toFixed(2)),
      leverage: riskSettings.defaultLeverage,
      tp1: sig.tp1,
      tp2: sig.tp2,
      tp3: sig.tp3,
      stopLoss: sig.stopLoss,
      signalId: sig.id,
    });
    if (res.ok) {
      setFeedback(`Paper ${sig.direction} opened for ${sig.symbol} ($${plan.marginRequired.toFixed(0)} margin @ ${riskSettings.defaultLeverage}x).`);
    } else {
      setFeedback(res.error ?? 'Could not open paper position.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Live AI Trading Signals</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Strict confirmation gating across EMA 20/50/200, RSI, MACD, Bollinger, VWAP, OI, Funding & S/R.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5">
            {(['5m', '15m', '1h', '4h'] as Timeframe[]).map((tf) => (
              <button
                key={tf}
                onClick={() => setSelectedTimeframe(tf)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                  selectedTimeframe === tf
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <button
            onClick={() => runFullScan(selectedTimeframe)}
            disabled={isScanning}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            Rescan 20 Pairs
          </button>
        </div>
      </div>

      {feedback && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          <span>{feedback}</span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setScreen('paper-trading')}
              className="font-semibold underline"
            >
              Open Paper Terminal
            </button>
            <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-white">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <Panel className="p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            {(['ALL', 'LONG', 'SHORT', 'NO_TRADE'] as const).map((dir) => (
              <button
                key={dir}
                onClick={() => setDirectionFilter(dir)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
                  directionFilter === dir
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                {dir.replace('_', ' ')} (
                {dir === 'ALL'
                  ? liveSignals.length
                  : liveSignals.filter((s) => s.direction === dir).length}
                )
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pair (e.g. BTC)..."
                className="rounded-lg border border-slate-800 bg-[#0B0E14] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500/50 focus:outline-none"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-400">
              Min Score:
              <select
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
                className="rounded-lg border border-slate-800 bg-[#0B0E14] px-2 py-1.5 text-xs text-white"
              >
                <option value={0}>Any</option>
                <option value={65}>≥ 65</option>
                <option value={75}>≥ 75</option>
                <option value={82}>≥ 82</option>
              </select>
            </label>
          </div>
        </div>
      </Panel>

      {/* Signal Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((sig) => {
          const isNoTrade = sig.direction === 'NO_TRADE';
          const isStale = sig.status === 'STALE';
          return (
            <Panel
              key={sig.id}
              className={`p-4 flex flex-col justify-between transition-colors ${
                isStale
                  ? 'border-rose-500/30 bg-rose-500/5'
                  : isNoTrade
                  ? 'border-slate-800/70 opacity-90'
                  : sig.direction === 'LONG'
                  ? 'border-emerald-500/25 hover:border-emerald-500/50'
                  : 'border-rose-500/25 hover:border-rose-500/50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-white">{sig.symbol}</span>
                    {isStale && (
                      <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-400 border border-rose-500/30">
                        STALE
                      </span>
                    )}
                    <DirectionBadge direction={sig.direction} />
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                      {sig.timeframe}
                    </span>
                  </div>
                  <ScoreBadge score={sig.score} />
                </div>

                <div className="mt-1.5 text-[11px] text-slate-400 flex items-center justify-between">
                  <span>{sig.strategyTag}</span>
                  <span className="font-mono-num text-slate-300">{sig.leverage}x Lev</span>
                </div>

                {!isNoTrade ? (
                  <>
                    <div className="mt-3 rounded-lg bg-[#0B0E14] border border-slate-800/80 p-3 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Entry Zone</span>
                        <span className={`font-mono-num font-semibold ${isStale ? 'text-rose-400 line-through opacity-70' : 'text-sky-300'}`}>
                          {formatPrice(sig.entryZone[0], sig.symbol)} –{' '}
                          {formatPrice(sig.entryZone[1], sig.symbol)}
                          {isStale && <span className="text-[10px] text-rose-400 ml-1">STALE</span>}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-800/70">
                        <div>
                          <div className="text-[10px] text-slate-500">TP1</div>
                          <div className="font-mono-num text-emerald-300">
                            {formatPrice(sig.tp1, sig.symbol)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">TP2 (+{sig.roiTpPct}% ROI)</div>
                          <div className="font-mono-num font-semibold text-emerald-400">
                            {formatPrice(sig.tp2, sig.symbol)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">TP3</div>
                          <div className="font-mono-num text-emerald-500">
                            {formatPrice(sig.tp3, sig.symbol)}
                          </div>
                        </div>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-slate-800/70">
                        <span className="text-slate-400">
                          Stop Loss (-{sig.underlyingSlPct}% price / -{sig.roiSlPct}% ROI)
                        </span>
                        <span className="font-mono-num font-semibold text-rose-400">
                          {formatPrice(sig.stopLoss, sig.symbol)}
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400">Net Risk / Reward</span>
                        <span className="font-mono-num font-semibold text-cyan-300">
                          1 : {sig.riskRewardRatio}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1">
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-300">
                        <Sparkles className="h-3 w-3 text-emerald-400" />
                        AI Rationale
                      </div>
                      <p className="text-[11px] leading-relaxed text-slate-400 line-clamp-2">
                        {sig.explanation[0]} {sig.explanation[1]}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/8 p-3 text-xs space-y-1.5">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Signal Blocked (Capital Protection)
                    </div>
                    <ul className="list-disc pl-4 text-[11px] text-slate-300 space-y-0.5">
                      {sig.rejectionReasons.slice(0, 2).map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800/70 flex items-center gap-2">
                <button
                  onClick={() => openSignalDetails(sig.id)}
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-900 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  Signal Details
                </button>
                {!isNoTrade && (
                  <button
                    onClick={() => handlePaperTrade(sig)}
                    className={`inline-flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      sig.direction === 'LONG'
                        ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                        : 'bg-rose-500 text-white hover:bg-rose-400'
                    }`}
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    Paper Trade
                  </button>
                )}
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
};
