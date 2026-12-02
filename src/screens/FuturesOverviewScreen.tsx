import React from 'react';
import { Flame, TrendingDown, TrendingUp } from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';
import { Panel } from '../components/Badges';
import { formatCompactUsd, formatPrice } from '../data/topPairs';

export const FuturesOverviewScreen: React.FC = () => {
  const { tickers, setSelectedSymbol, setScreen } = useCryptoStore();

  const totalOi = tickers.reduce((s, t) => s + t.openInterest, 0);
  const totalVol = tickers.reduce((s, t) => s + t.volume24h, 0);
  const totalLongLiq = tickers.reduce((s, t) => s + t.longLiquidation24h, 0);
  const totalShortLiq = tickers.reduce((s, t) => s + t.shortLiquidation24h, 0);
  const avgFunding =
    tickers.reduce((s, t) => s + t.fundingRate, 0) / Math.max(1, tickers.length);

  const bullCount = tickers.filter((t) => t.change24h > 0).length;
  const bearCount = tickers.length - bullCount;

  const sortedByFunding = [...tickers].sort(
    (a, b) => Math.abs(b.fundingRate) - Math.abs(a.fundingRate)
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white">Futures Market Overview</h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Aggregate perpetual Open Interest, Funding Rate extremes, 24h Liquidations & Market Breadth across Top 20 pairs.
        </p>
      </div>

      {/* Macro Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Panel className="p-4">
          <div className="text-xs text-slate-400">24h Futures Volume (Top 20)</div>
          <div className="mt-1.5 font-mono-num text-2xl font-bold text-white">
            {formatCompactUsd(totalVol)}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            Breadth: <span className="text-emerald-400">{bullCount} Green</span> /{' '}
            <span className="text-rose-400">{bearCount} Red</span>
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-slate-400">Total Open Interest</div>
          <div className="mt-1.5 font-mono-num text-2xl font-bold text-white">
            {formatCompactUsd(totalOi)}
          </div>
          <div className="mt-1 text-[11px] text-cyan-300">
            Avg 8h Funding: {(avgFunding * 100).toFixed(4)}%
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>24h Liquidations (Long vs Short)</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-1.5 font-mono-num text-xl font-bold text-white">
            {formatCompactUsd(totalLongLiq + totalShortLiq)}
          </div>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-800 overflow-hidden flex">
            <div
              className="bg-rose-500 h-full"
              style={{
                width: `${(totalLongLiq / Math.max(1, totalLongLiq + totalShortLiq)) * 100}%`,
              }}
            />
            <div className="bg-emerald-500 h-full flex-1" />
          </div>
          <div className="mt-1 flex justify-between text-[10px] font-mono-num">
            <span className="text-rose-400">Long Liq: {formatCompactUsd(totalLongLiq)}</span>
            <span className="text-emerald-400">Short Liq: {formatCompactUsd(totalShortLiq)}</span>
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-slate-400">Top Funding Extremes</div>
          <div className="mt-2 space-y-1.5 text-xs">
            {sortedByFunding.slice(0, 3).map((t) => (
              <div key={t.symbol} className="flex justify-between font-mono-num">
                <span className="font-semibold text-white">{t.symbol}</span>
                <span className={t.fundingRate >= 0 ? 'text-emerald-400' : 'text-amber-300'}>
                  {(t.fundingRate * 100).toFixed(4)}%
                </span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* Full Top 20 Derivatives Table */}
      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0B0E14] text-[11px] text-slate-400">
                <th className="px-4 py-3 font-medium">Contract</th>
                <th className="px-3 py-3 font-medium">Mark Price</th>
                <th className="px-3 py-3 font-medium">24h Change</th>
                <th className="px-3 py-3 font-medium">Open Interest</th>
                <th className="px-3 py-3 font-medium">OI 24h Δ</th>
                <th className="px-3 py-3 font-medium">Funding (8h)</th>
                <th className="px-3 py-3 font-medium">Long / Short Liq</th>
                <th className="px-4 py-3 font-medium">Volatility Regime</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {tickers.map((t) => (
                <tr
                  key={t.symbol}
                  onClick={() => {
                    setSelectedSymbol(t.symbol);
                    setScreen('charts');
                  }}
                  className="hover:bg-slate-800/30 cursor-pointer"
                >
                  <td className="px-4 py-3">
                    <div className="font-bold text-white">{t.symbol}</div>
                    <div className="text-[10px] text-slate-500">{t.name}</div>
                  </td>
                  <td className="px-3 py-3 font-mono-num text-white">
                    ${formatPrice(t.price, t.symbol)}
                  </td>
                  <td
                    className={`px-3 py-3 font-mono-num font-semibold ${
                      t.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {t.change24h >= 0 ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      {t.change24h >= 0 ? '+' : ''}
                      {t.change24h.toFixed(2)}%
                    </span>
                  </td>
                  <td className="px-3 py-3 font-mono-num text-slate-200">
                    {formatCompactUsd(t.openInterest)}
                  </td>
                  <td
                    className={`px-3 py-3 font-mono-num ${
                      t.oiChange24h >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {t.oiChange24h >= 0 ? '+' : ''}
                    {t.oiChange24h.toFixed(2)}%
                  </td>
                  <td
                    className={`px-3 py-3 font-mono-num ${
                      t.fundingRate > 0.00035
                        ? 'text-rose-300'
                        : t.fundingRate < 0
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    {(t.fundingRate * 100).toFixed(4)}%
                  </td>
                  <td className="px-3 py-3 font-mono-num text-[11px]">
                    <span className="text-rose-400">{formatCompactUsd(t.longLiquidation24h)}</span>
                    {' / '}
                    <span className="text-emerald-400">
                      {formatCompactUsd(t.shortLiquidation24h)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                      {t.regime.replace(/_/g, ' ')}
                    </span>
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
