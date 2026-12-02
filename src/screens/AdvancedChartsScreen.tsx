import React, { useMemo, useState } from 'react';
import { Layers, TrendingDown, TrendingUp } from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';
import { ChartOverlays, TradingChart } from '../components/TradingChart';
import { DirectionBadge, Panel, ScoreBadge } from '../components/Badges';
import { formatCompactUsd, formatPrice } from '../data/topPairs';
import { computeAllIndicators, computeIndicatorSeries } from '../engine/indicators';
import { Timeframe } from '../types/trading';

export const AdvancedChartsScreen: React.FC = () => {
  const {
    tickers,
    selectedSymbol,
    setSelectedSymbol,
    selectedTimeframe,
    setSelectedTimeframe,
    getCandles,
    getTicker,
    liveSignals,
    openSignalDetails,
  } = useCryptoStore();

  const [overlays, setOverlays] = useState<ChartOverlays>({
    ema20: true,
    ema50: true,
    ema200: true,
    bollinger: true,
    vwap: true,
    volume: true,
    signalLevels: true,
  });

  const ticker = getTicker(selectedSymbol);
  const candles = getCandles(selectedSymbol, selectedTimeframe);
  const ind = useMemo(() => computeAllIndicators(candles), [candles]);
  const series = useMemo(() => computeIndicatorSeries(candles), [candles]);
  const signal = liveSignals.find((s) => s.symbol === selectedSymbol) ?? null;

  const toggleOverlay = (key: keyof ChartOverlays) => {
    setOverlays((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const recentRsi = series.rsi14.slice(-24);
  const recentMacd = series.macd.slice(-24);

  return (
    <div className="space-y-4">
      {/* Terminal Top Bar */}
      <Panel className="p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedSymbol}
              onChange={(e) => setSelectedSymbol(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#0B0E14] px-3 py-1.5 text-sm font-bold text-white focus:outline-none focus:border-emerald-500"
            >
              {tickers.map((t) => (
                <option key={t.symbol} value={t.symbol}>
                  {t.symbol} ({t.name})
                </option>
              ))}
            </select>

            <div>
              <div className="font-mono-num text-lg font-bold text-white">
                ${formatPrice(ticker.price, ticker.symbol)}
              </div>
              <div
                className={`font-mono-num text-xs font-semibold flex items-center gap-1 ${
                  ticker.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {ticker.change24h >= 0 ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {ticker.change24h >= 0 ? '+' : ''}
                {ticker.change24h.toFixed(2)}% (24h)
              </div>
            </div>

            <div className="hidden md:flex items-center gap-4 pl-3 border-l border-slate-800 text-xs">
              <div>
                <div className="text-[10px] text-slate-500">24h Volume</div>
                <div className="font-mono-num text-slate-200">
                  {formatCompactUsd(ticker.volume24h)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Open Interest</div>
                <div className="font-mono-num text-slate-200">
                  {formatCompactUsd(ticker.openInterest)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Funding (8h)</div>
                <div className="font-mono-num text-amber-300">
                  {(ticker.fundingRate * 100).toFixed(4)}%
                </div>
              </div>
            </div>
          </div>

          {/* Timeframes */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-800 bg-[#0B0E14] p-0.5">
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
            {signal && (
              <button
                onClick={() => openSignalDetails(signal.id)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs hover:bg-slate-800"
              >
                <DirectionBadge direction={signal.direction} />
                <ScoreBadge score={signal.score} />
              </button>
            )}
          </div>
        </div>

        {/* Overlay Toggles */}
        <div className="mt-3 pt-3 border-t border-slate-800/70 flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-[11px] text-slate-400 mr-1">
            <Layers className="h-3.5 w-3.5" /> Overlays:
          </span>
          {(
            [
              ['ema20', 'EMA 20'],
              ['ema50', 'EMA 50'],
              ['ema200', 'EMA 200'],
              ['vwap', 'VWAP'],
              ['bollinger', 'Bollinger (20,2)'],
              ['volume', 'Volume'],
              ['signalLevels', 'AI TP/SL Lines'],
            ] as Array<[keyof ChartOverlays, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => toggleOverlay(key)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                overlays[key]
                  ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-800 bg-[#0B0E14] text-slate-500 hover:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </Panel>

      {/* Main Chart */}
      <Panel className="p-3">
        <TradingChart
          symbol={selectedSymbol}
          candles={candles}
          height={480}
          overlays={overlays}
          signal={signal}
        />
      </Panel>

      {/* Oscillator Sub-Telemetry: RSI + MACD + Key S/R Levels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Panel className="p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white">RSI (14) Momentum</span>
            <span
              className={`font-mono-num font-bold ${
                ind.rsi14 > 70
                  ? 'text-rose-400'
                  : ind.rsi14 < 30
                  ? 'text-emerald-400'
                  : 'text-cyan-300'
              }`}
            >
              {ind.rsi14.toFixed(2)}
            </span>
          </div>
          <div className="flex items-end gap-1 h-16 pt-2">
            {recentRsi.map((pt, i) => (
              <div
                key={i}
                className="flex-1 rounded-t bg-cyan-500/60"
                style={{ height: `${Math.max(8, Math.min(100, pt.value))}%` }}
                title={`RSI: ${pt.value.toFixed(1)}`}
              />
            ))}
          </div>
          <div className="flex justify-between text-[10px] text-slate-500">
            <span>Oversold &lt; 30</span>
            <span>Neutral 50</span>
            <span>Overbought &gt; 70</span>
          </div>
        </Panel>

        <Panel className="p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white">MACD (12, 26, 9) Histogram</span>
            <span
              className={`font-mono-num font-bold ${
                ind.macdHistogram >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {ind.macdHistogram.toFixed(3)}
            </span>
          </div>
          <div className="flex items-center gap-1 h-16">
            {recentMacd.map((pt, i) => {
              const maxAbs = Math.max(
                1e-6,
                ...recentMacd.map((m) => Math.abs(m.histogram))
              );
              const pct = Math.min(100, (Math.abs(pt.histogram) / maxAbs) * 90);
              return (
                <div key={i} className="flex-1 flex flex-col justify-center h-full">
                  <div
                    className={`w-full rounded-sm ${
                      pt.histogram >= 0 ? 'bg-emerald-500/80' : 'bg-rose-500/80'
                    }`}
                    style={{ height: `${Math.max(8, pct)}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[10px] text-slate-500 font-mono-num">
            <span>Line: {ind.macdLine.toFixed(3)}</span>
            <span>Signal: {ind.macdSignal.toFixed(3)}</span>
          </div>
        </Panel>

        <Panel className="p-4 space-y-2 text-xs">
          <div className="font-semibold text-white">Key Technical Levels</div>
          <div className="space-y-1.5 font-mono-num">
            <div className="flex justify-between">
              <span className="text-slate-400">Nearest Resistance</span>
              <span className="text-rose-400">
                ${formatPrice(ind.sr.nearestResistance, selectedSymbol)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Anchored VWAP</span>
              <span className="text-pink-400">${formatPrice(ind.vwap, selectedSymbol)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">EMA 20 / EMA 50</span>
              <span className="text-sky-300">
                ${formatPrice(ind.ema20, selectedSymbol)} / $
                {formatPrice(ind.ema50, selectedSymbol)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Nearest Support</span>
              <span className="text-emerald-400">
                ${formatPrice(ind.sr.nearestSupport, selectedSymbol)}
              </span>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
};
