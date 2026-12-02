import React, { useMemo, useState } from 'react';
import { RotateCcw, ShieldCheck, TrendingDown, TrendingUp, Wallet, XCircle } from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';
import { Panel } from '../components/Badges';
import { formatPrice, roundToTick } from '../data/topPairs';
import { calculateFuturesRiskPlan } from '../engine/riskEngine';

export const PaperTradingScreen: React.FC = () => {
  const {
    tickers,
    getTicker,
    selectedSymbol,
    setSelectedSymbol,
    paperBalance,
    paperPositions,
    openPaperOrder,
    closePaperPosition,
    movePositionToBreakEven,
    resetPaperAccount,
    riskSettings,
  } = useCryptoStore();

  const [direction, setDirection] = useState<'LONG' | 'SHORT'>('LONG');
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT'>('MARKET');
  const [limitPrice, setLimitPrice] = useState<string>('');
  const [marginUsd, setMarginUsd] = useState<number>(500);
  const [leverage, setLeverage] = useState<number>(riskSettings.defaultLeverage);
  const [tpRoiPct, setTpRoiPct] = useState<number>(riskSettings.defaultTakeProfitRoiPct);
  const [slRoiPct, setSlRoiPct] = useState<number>(riskSettings.defaultStopLossRoiPct);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [tab, setTab] = useState<'OPEN' | 'HISTORY'>('OPEN');

  const ticker = getTicker(selectedSymbol);
  const refEntry =
    orderType === 'LIMIT' && Number(limitPrice) > 0 ? Number(limitPrice) : ticker.price;

  const previewPlan = useMemo(() => {
    const customSettings = {
      ...riskSettings,
      defaultTakeProfitRoiPct: tpRoiPct,
      defaultStopLossRoiPct: slRoiPct,
    };
    return calculateFuturesRiskPlan({
      symbol: selectedSymbol,
      direction,
      entryPrice: refEntry,
      settings: customSettings,
      leverageOverride: leverage,
    });
  }, [selectedSymbol, direction, refEntry, riskSettings, tpRoiPct, slRoiPct, leverage]);

  const openPositions = paperPositions.filter((p) => p.status !== 'CLOSED');
  const closedPositions = paperPositions.filter((p) => p.status === 'CLOSED');
  const totalUnrealized = openPositions.reduce((s, p) => s + p.unrealizedPnl, 0);
  const totalRealized = closedPositions.reduce((s, p) => s + p.realizedPnl, 0);
  const usedMargin = openPositions.reduce((s, p) => s + p.marginUsed, 0);
  const equity = paperBalance + usedMargin + totalUnrealized;

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setOrderError(null);
    const res = openPaperOrder({
      symbol: selectedSymbol,
      direction,
      orderType,
      entryPrice: orderType === 'LIMIT' ? roundToTick(refEntry, selectedSymbol) : undefined,
      marginUsd,
      leverage,
      tp1: previewPlan.tp1,
      tp2: previewPlan.tp2,
      tp3: previewPlan.tp3,
      stopLoss: previewPlan.stopLoss,
    });
    if (!res.ok) setOrderError(res.error ?? 'Failed to open paper order');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Paper Trading Simulator</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Live mark-price monitoring with partial TP1/TP2/TP3, auto break-even SL, realistic taker fees & slippage.
          </p>
        </div>

        <button
          onClick={() => resetPaperAccount(10000)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 self-start"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Virtual $10,000
        </button>
      </div>

      {/* Account Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Panel className="p-4">
          <div className="text-xs text-slate-400">Total Paper Equity</div>
          <div className="mt-1 font-mono-num text-xl font-bold text-white">
            ${equity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Free: ${paperBalance.toFixed(2)} • Margin: ${usedMargin.toFixed(2)}
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-slate-400">Unrealized PnL</div>
          <div
            className={`mt-1 font-mono-num text-xl font-bold ${
              totalUnrealized >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {totalUnrealized >= 0 ? '+' : ''}${totalUnrealized.toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {openPositions.length} active position(s)
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-slate-400">Realized Net PnL</div>
          <div
            className={`mt-1 font-mono-num text-xl font-bold ${
              totalRealized >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {totalRealized >= 0 ? '+' : ''}${totalRealized.toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {closedPositions.length} completed trades
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-slate-400">Safety & Cost Model</div>
          <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            Paper Only MVP
          </div>
          <div className="text-[11px] text-slate-500 mt-1 font-mono-num">
            Fee {riskSettings.takerFeePct}% • Slip {riskSettings.slippagePct}%
          </div>
        </Panel>
      </div>

      {/* Order Form + Positions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-4 p-4">
          <form onSubmit={handlePlaceOrder} className="space-y-3.5 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Wallet className="h-4 w-4 text-emerald-400" />
                Open Virtual Futures Position
              </h2>
              <span className="font-mono-num text-slate-300">
                ${formatPrice(ticker.price, selectedSymbol)}
              </span>
            </div>

            {/* Direction Toggle */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDirection('LONG')}
                className={`py-2 rounded-lg font-bold border flex items-center justify-center gap-1 ${
                  direction === 'LONG'
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                    : 'bg-[#0B0E14] border-slate-800 text-slate-400'
                }`}
              >
                <TrendingUp className="h-3.5 w-3.5" />
                LONG (CALL)
              </button>
              <button
                type="button"
                onClick={() => setDirection('SHORT')}
                className={`py-2 rounded-lg font-bold border flex items-center justify-center gap-1 ${
                  direction === 'SHORT'
                    ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                    : 'bg-[#0B0E14] border-slate-800 text-slate-400'
                }`}
              >
                <TrendingDown className="h-3.5 w-3.5" />
                SHORT (PUT)
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Pair</span>
                <select
                  value={selectedSymbol}
                  onChange={(e) => {
                    setSelectedSymbol(e.target.value);
                    setLimitPrice('');
                  }}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-2.5 py-2 text-white"
                >
                  {tickers.map((t) => (
                    <option key={t.symbol} value={t.symbol}>
                      {t.symbol}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Order Type</span>
                <select
                  value={orderType}
                  onChange={(e) => setOrderType(e.target.value as 'MARKET' | 'LIMIT')}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-2.5 py-2 text-white"
                >
                  <option value="MARKET">Market (Taker)</option>
                  <option value="LIMIT">Limit (Maker)</option>
                </select>
              </label>
            </div>

            {orderType === 'LIMIT' && (
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Limit Entry Price</span>
                <input
                  type="number"
                  step="any"
                  value={limitPrice}
                  onChange={(e) => setLimitPrice(e.target.value)}
                  placeholder={String(ticker.price)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-2.5 py-2 font-mono-num text-white"
                />
              </label>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Margin (USDT)</span>
                <input
                  type="number"
                  min={10}
                  max={Math.max(10, paperBalance)}
                  step={50}
                  value={marginUsd}
                  onChange={(e) => setMarginUsd(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-2.5 py-2 font-mono-num text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Leverage ({leverage}x)</span>
                <input
                  type="range"
                  min={1}
                  max={20}
                  value={leverage}
                  onChange={(e) => setLeverage(Number(e.target.value))}
                  className="w-full mt-2 accent-emerald-500"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">TP2 ROI Target (+%)</span>
                <input
                  type="number"
                  min={4}
                  max={200}
                  value={tpRoiPct}
                  onChange={(e) => setTpRoiPct(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-2.5 py-2 font-mono-num text-emerald-300"
                />
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-slate-400">Stop Loss ROI (-%)</span>
                <input
                  type="number"
                  min={2}
                  max={80}
                  value={slRoiPct}
                  onChange={(e) => setSlRoiPct(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-2.5 py-2 font-mono-num text-rose-300"
                />
              </label>
            </div>

            {/* Underlying vs Margin ROI Clarification */}
            <div className="rounded-lg border border-slate-800 bg-[#0B0E14] p-3 space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Position Notional</span>
                <span className="font-mono-num text-white">
                  ${(marginUsd * leverage).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">
                  TP2 ({previewPlan.underlyingTp2Pct}% price = +{tpRoiPct}% ROI)
                </span>
                <span className="font-mono-num text-emerald-400">
                  ${formatPrice(previewPlan.tp2, selectedSymbol)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">
                  SL ({previewPlan.underlyingSlPct}% price = -{slRoiPct}% ROI)
                </span>
                <span className="font-mono-num text-rose-400">
                  ${formatPrice(previewPlan.stopLoss, selectedSymbol)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Est. Liquidation</span>
                <span className="font-mono-num text-amber-300">
                  ${formatPrice(previewPlan.liquidationPrice, selectedSymbol)}
                </span>
              </div>
            </div>

            {orderError && (
              <div className="rounded border border-rose-500/30 bg-rose-500/10 p-2 text-rose-300">
                {orderError}
              </div>
            )}

            <button
              type="submit"
              className={`w-full py-2.5 rounded-lg font-bold ${
                direction === 'LONG'
                  ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                  : 'bg-rose-500 text-white hover:bg-rose-400'
              }`}
            >
              Place Paper {direction} Order
            </button>
          </form>
        </Panel>

        {/* Positions & History */}
        <Panel className="xl:col-span-8 p-4 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
            <div className="flex gap-2">
              <button
                onClick={() => setTab('OPEN')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  tab === 'OPEN'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Active Positions ({openPositions.length})
              </button>
              <button
                onClick={() => setTab('HISTORY')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  tab === 'HISTORY'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Trade History ({closedPositions.length})
              </button>
            </div>
          </div>

          {tab === 'OPEN' ? (
            <div className="space-y-3">
              {openPositions.length === 0 && (
                <div className="rounded-lg border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
                  No open paper positions. Place a simulated futures order on the left or 1-click from Live Signals.
                </div>
              )}

              {openPositions.map((pos) => (
                <div
                  key={pos.id}
                  className="rounded-lg border border-slate-800 bg-[#0B0E14] p-3.5 space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-white">{pos.symbol}</span>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          pos.direction === 'LONG'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {pos.direction} {pos.leverage}x
                      </span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                        {pos.status}
                      </span>
                      {pos.breakEvenActive && (
                        <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] text-cyan-300">
                          BE STOP ACTIVE
                        </span>
                      )}
                    </div>

                    <div className="font-mono-num text-right">
                      <span
                        className={`font-bold text-sm ${
                          pos.unrealizedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {pos.unrealizedPnl >= 0 ? '+' : ''}${pos.unrealizedPnl.toFixed(2)} (
                        {pos.roiPct >= 0 ? '+' : ''}
                        {pos.roiPct}%)
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono-num text-[11px]">
                    <div>
                      <div className="text-slate-500">Entry</div>
                      <div className="text-slate-200">${formatPrice(pos.entryPrice, pos.symbol)}</div>
                    </div>
                    <div>
                      <div className="text-slate-500">Mark Price</div>
                      <div className="text-white">${formatPrice(pos.currentPrice, pos.symbol)}</div>
                    </div>
                    <div>
                      <div className="text-slate-500">TP1 / TP2 / TP3</div>
                      <div className="text-emerald-400">
                        {formatPrice(pos.tp1, pos.symbol)} / {formatPrice(pos.tp2, pos.symbol)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Stop Loss</div>
                      <div className="text-rose-400">${formatPrice(pos.stopLoss, pos.symbol)}</div>
                    </div>
                    <div>
                      <div className="text-slate-500">Margin / Liq</div>
                      <div className="text-amber-300">
                        ${pos.marginUsed.toFixed(0)} / {formatPrice(pos.liquidationPrice, pos.symbol)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/70">
                    <span className="text-[10px] text-slate-500 font-mono-num">
                      Entry Fee: ${pos.entryFee} • Slippage: ${pos.slippageCost} • Realized Partial: +$
                      {pos.realizedPnl.toFixed(2)}
                    </span>
                    <div className="flex gap-2">
                      {!pos.breakEvenActive && pos.status === 'OPEN' && (
                        <button
                          onClick={() => movePositionToBreakEven(pos.id)}
                          className="rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-[11px] text-cyan-300 hover:bg-cyan-500/20"
                        >
                          Move SL to Break-Even
                        </button>
                      )}
                      <button
                        onClick={() => closePaperPosition(pos.id)}
                        className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] text-rose-300 hover:bg-rose-500/20"
                      >
                        <XCircle className="h-3 w-3" />
                        Close Now
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                    <th className="pb-2">Pair</th>
                    <th className="pb-2">Side</th>
                    <th className="pb-2">Entry</th>
                    <th className="pb-2">Margin</th>
                    <th className="pb-2">Fees + Slip</th>
                    <th className="pb-2">Reason</th>
                    <th className="pb-2 text-right">Net PnL / ROI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {closedPositions.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 font-bold text-white">{p.symbol}</td>
                      <td className="py-2.5">
                        <span
                          className={
                            p.direction === 'LONG' ? 'text-emerald-400' : 'text-rose-400'
                          }
                        >
                          {p.direction} {p.leverage}x
                        </span>
                      </td>
                      <td className="py-2.5 font-mono-num text-slate-300">
                        ${formatPrice(p.entryPrice, p.symbol)}
                      </td>
                      <td className="py-2.5 font-mono-num text-slate-300">
                        ${p.marginUsed.toFixed(0)}
                      </td>
                      <td className="py-2.5 font-mono-num text-amber-300">
                        -${(p.entryFee + p.exitFees + p.slippageCost).toFixed(2)}
                      </td>
                      <td className="py-2.5 text-[11px] text-slate-400">{p.closeReason}</td>
                      <td
                        className={`py-2.5 text-right font-mono-num font-bold ${
                          p.realizedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {p.realizedPnl >= 0 ? '+' : ''}${p.realizedPnl.toFixed(2)} ({p.roiPct}%)
                      </td>
                    </tr>
                  ))}
                  {closedPositions.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-slate-500">
                        No closed paper trades yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
};
