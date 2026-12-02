import React, { useMemo, useState } from 'react';
import { CandlestickChart, RefreshCw, Search } from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';
import { DirectionBadge, Panel, ScoreBadge } from '../components/Badges';
import { formatCompactUsd, formatPrice } from '../data/topPairs';
import { evaluatePairSignal } from '../engine/signalEngine';
import { Timeframe } from '../types/trading';

export const MarketScannerScreen: React.FC = () => {
  const {
    tickers,
    selectedTimeframe,
    setSelectedTimeframe,
    getCandles,
    riskSettings,
    governance,
    runFullScan,
    isScanning,
    lastScanTime,
    openSignalDetails,
    setSelectedSymbol,
    setScreen,
  } = useCryptoStore();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('ALL');

  const matrix = useMemo(() => {
    return tickers
      .filter((t) => {
        if (category !== 'ALL' && t.category !== category) return false;
        if (query && !t.symbol.toLowerCase().includes(query.toLowerCase()) && !t.name.toLowerCase().includes(query.toLowerCase())) {
          return false;
        }
        return true;
      })
      .map((ticker) => {
        const tfMap = (['5m', '15m', '1h', '4h'] as Timeframe[]).reduce((acc, tf) => {
          acc[tf] = evaluatePairSignal({
            ticker,
            candles: getCandles(ticker.symbol, tf),
            timeframe: tf,
            riskSettings,
            governance,
          });
          return acc;
        }, {} as Record<Timeframe, ReturnType<typeof evaluatePairSignal>>);

        return {
          ticker,
          activeSignal: tfMap[selectedTimeframe],
          tfMap,
        };
      });
  }, [tickers, category, query, getCandles, riskSettings, governance, selectedTimeframe]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">AI Multi-Timeframe Market Scanner</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Scanning Top 20 USDT Perpetual Futures across 5m, 15m, 1h & 4h • Last scan:{' '}
            {new Date(lastScanTime).toLocaleTimeString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

          <button
            onClick={() => runFullScan(selectedTimeframe)}
            disabled={isScanning}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            Scan Now
          </button>
        </div>
      </div>

      {/* Filters */}
      <Panel className="p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'Layer 1', 'Layer 2', 'DeFi', 'Payments', 'Meme', 'Infra'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium border ${
                  category === cat
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-800 bg-[#0B0E14] text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter symbol..."
              className="rounded-lg border border-slate-800 bg-[#0B0E14] pl-8 pr-3 py-1.5 text-xs text-white focus:border-emerald-500/50 focus:outline-none"
            />
          </div>
        </div>
      </Panel>

      {/* Scanner Table */}
      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0B0E14] text-[11px] text-slate-400">
                <th className="px-4 py-3 font-medium">Pair</th>
                <th className="px-3 py-3 font-medium">Live Price</th>
                <th className="px-3 py-3 font-medium">24h %</th>
                <th className="px-3 py-3 font-medium">24h Vol</th>
                <th className="px-3 py-3 font-medium">ATR %</th>
                <th className="px-3 py-3 font-medium">Funding</th>
                <th className="px-3 py-3 font-medium">5m / 15m / 1h / 4h</th>
                <th className="px-3 py-3 font-medium">Score ({selectedTimeframe})</th>
                <th className="px-3 py-3 font-medium">Decision</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {matrix.map(({ ticker, activeSignal, tfMap }) => (
                <tr key={ticker.symbol} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3">
                    <div className="font-bold text-white">{ticker.symbol}</div>
                    <div className="text-[10px] text-slate-500">{ticker.category}</div>
                  </td>
                  <td className="px-3 py-3 font-mono-num text-white font-semibold">
                    ${formatPrice(ticker.price, ticker.symbol)}
                  </td>
                  <td
                    className={`px-3 py-3 font-mono-num font-semibold ${
                      ticker.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {ticker.change24h >= 0 ? '+' : ''}
                    {ticker.change24h.toFixed(2)}%
                  </td>
                  <td className="px-3 py-3 font-mono-num text-slate-300">
                    {formatCompactUsd(ticker.volume24h)}
                  </td>
                  <td className="px-3 py-3 font-mono-num text-slate-300">
                    {activeSignal.indicatorsSnapshot.atrPct.toFixed(2)}%
                  </td>
                  <td
                    className={`px-3 py-3 font-mono-num ${
                      ticker.fundingRate >= 0 ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {(ticker.fundingRate * 100).toFixed(4)}%
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1">
                      {(['5m', '15m', '1h', '4h'] as Timeframe[]).map((tf) => {
                        const dir = tfMap[tf].direction;
                        const dot =
                          dir === 'LONG'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : dir === 'SHORT'
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                            : 'bg-slate-800 text-slate-500 border-slate-700';
                        return (
                          <span
                            key={tf}
                            title={`${tf}: ${dir} (${tfMap[tf].score}/100)`}
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${dot}`}
                          >
                            {tf}
                          </span>
                        );
                      })}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <ScoreBadge score={activeSignal.score} />
                  </td>
                  <td className="px-3 py-3">
                    <DirectionBadge direction={activeSignal.direction} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => openSignalDetails(activeSignal.id)}
                        className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                      >
                        Inspect
                      </button>
                      <button
                        onClick={() => {
                          setSelectedSymbol(ticker.symbol);
                          setScreen('charts');
                        }}
                        className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:bg-slate-800"
                        title="Open Chart"
                      >
                        <CandlestickChart className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
};
