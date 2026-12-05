import React, { useEffect, useMemo, useRef } from 'react';
import {
  ColorType,
  CrosshairMode,
  IChartApi,
  ISeriesApi,
  LineStyle,
  Time,
  createChart,
} from 'lightweight-charts';
import { Candle, TradingSignal } from '../types/trading';
import { computeIndicatorSeries } from '../engine/indicators';
import { PAIR_MAP } from '../data/topPairs';

export interface ChartOverlays {
  ema20: boolean;
  ema50: boolean;
  ema200: boolean;
  bollinger: boolean;
  vwap: boolean;
  volume: boolean;
  signalLevels: boolean;
}

interface TradingChartProps {
  symbol: string;
  candles: Candle[];
  height?: number;
  overlays?: Partial<ChartOverlays>;
  signal?: TradingSignal | null;
}

export const TradingChart: React.FC<TradingChartProps> = ({
  symbol,
  candles,
  height = 420,
  overlays = {},
  signal = null,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const livePriceLineRef = useRef<ISeriesApi<'Line'> | null>(null);
  const overlaySeriesRefs = useRef<Map<string, ISeriesApi<'Line'>>>(new Map());

  const opts: ChartOverlays = {
    ema20: overlays.ema20 ?? true,
    ema50: overlays.ema50 ?? true,
    ema200: overlays.ema200 ?? false,
    bollinger: overlays.bollinger ?? false,
    vwap: overlays.vwap ?? true,
    volume: overlays.volume ?? true,
    signalLevels: overlays.signalLevels ?? true,
  };

  const seriesData = useMemo(() => computeIndicatorSeries(candles), [candles]);
  const decimals = PAIR_MAP[symbol]?.decimals ?? 2;

  // Chart initialization — runs once on mount. Creates the chart and all series.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = createChart(el, {
      width: el.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: '#0B0E14' },
        textColor: '#94A3B8',
        fontFamily: 'JetBrains Mono, Inter, sans-serif',
      },
      grid: {
        vertLines: { color: '#161C27' },
        horzLines: { color: '#161C27' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#475569', width: 1, style: LineStyle.Dashed },
        horzLine: { color: '#475569', width: 1, style: LineStyle.Dashed },
      },
      rightPriceScale: {
        borderColor: '#1E293B',
        scaleMargins: { top: 0.08, bottom: opts.volume ? 0.22 : 0.08 },
      },
      timeScale: {
        borderColor: '#1E293B',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 24,
      },
    });
    chartRef.current = chart;

    const candleSeries = chart.addCandlestickSeries({
      upColor: '#10B981',
      downColor: '#EF4444',
      borderVisible: false,
      wickUpColor: '#10B981',
      wickDownColor: '#EF4444',
      priceFormat: {
        type: 'price',
        precision: decimals,
        minMove: Math.pow(10, -decimals),
      },
    });
    candleSeriesRef.current = candleSeries;

    candleSeries.setData(
      candles.map((c) => ({
        time: c.time as Time,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }))
    );

    if (opts.volume) {
      const volSeries = chart.addHistogramSeries({
        priceFormat: { type: 'volume' },
        priceScaleId: '',
      });
      volSeries.priceScale().applyOptions({
        scaleMargins: { top: 0.82, bottom: 0 },
      });
      volumeSeriesRef.current = volSeries;

      volSeries.setData(
        candles.map((c) => ({
          time: c.time as Time,
          value: c.volume,
          color: c.close >= c.open ? 'rgba(16, 185, 129, 0.28)' : 'rgba(239, 68, 68, 0.28)',
        }))
      );
    }

    // Live price line — horizontal line with right-axis price label
    const livePriceLine = chart.addLineSeries({
      color: '#22D3EE',
      lineWidth: 2,
      lineStyle: LineStyle.Dashed,
      priceLineVisible: true,
      lastValueVisible: true,
      priceFormat: {
        type: 'price',
        precision: decimals,
        minMove: Math.pow(10, -decimals),
      },
    });
    livePriceLineRef.current = livePriceLine;

    const lastCandle = candles[candles.length - 1];
    if (lastCandle) {
      livePriceLine.update({ time: lastCandle.time as Time, value: lastCandle.close });
    }

    const addOverlayLine = (
      id: string,
      data: { time: number; value: number }[],
      color: string,
      lineWidth: 1 | 2 = 1,
      style = LineStyle.Solid
    ) => {
      if (overlaySeriesRefs.current.has(id)) {
        overlaySeriesRefs.current.get(id)!.setData(
          data.map((d) => ({ time: d.time as Time, value: d.value }))
        );
        return;
      }
      const s = chart.addLineSeries({
        color,
        lineWidth,
        lineStyle: style,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      s.setData(data.map((d) => ({ time: d.time as Time, value: d.value })));
      overlaySeriesRefs.current.set(id, s);
    };

    if (opts.ema20) addOverlayLine('ema20', seriesData.ema20, '#38BDF8', 2);
    if (opts.ema50) addOverlayLine('ema50', seriesData.ema50, '#F59E0B', 2);
    if (opts.ema200) addOverlayLine('ema200', seriesData.ema200, '#A855F7', 2);
    if (opts.vwap) addOverlayLine('vwap', seriesData.vwap, '#EC4899', 1, LineStyle.Dotted);
    if (opts.bollinger) {
      addOverlayLine(
        'bbUpper',
        seriesData.bbUpper,
        'rgba(148,163,184,0.55)',
        1,
        LineStyle.Dashed
      );
      addOverlayLine(
        'bbLower',
        seriesData.bbLower,
        'rgba(148,163,184,0.55)',
        1,
        LineStyle.Dashed
      );
    }

    // Signal price lines are handled reactively in the data-update effect below

    chart.applyOptions({ timeScale: { rightOffset: 24 } });

    const ro = new ResizeObserver((entries) => {
      if (entries[0] && chartRef.current) {
        chartRef.current.applyOptions({ width: entries[0].contentRect.width });
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      overlaySeriesRefs.current.clear();
      candleSeriesRef.current = null;
      volumeSeriesRef.current = null;
      livePriceLineRef.current = null;
      chart.remove();
      chartRef.current = null;
    };
  }, [height]);

  // Data updates — runs when candles/signal change. Updates series imperatively
  // without destroying the chart (prevents flickering).
  useEffect(() => {
    const chart = chartRef.current;
    const candleSeries = candleSeriesRef.current;
    if (!chart || !candleSeries) return;

    candleSeries.setData(
      candles.map((c) => ({
        time: c.time as Time,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }))
    );

    const livePriceLine = livePriceLineRef.current;
    if (livePriceLine && candles.length > 0) {
      const lastCandle = candles[candles.length - 1];
      livePriceLine.update({ time: lastCandle.time as Time, value: lastCandle.close });
    }

    if (opts.volume) {
      const volSeries = volumeSeriesRef.current;
      if (volSeries) {
        volSeries.setData(
          candles.map((c) => ({
            time: c.time as Time,
            value: c.volume,
            color: c.close >= c.open ? 'rgba(16, 185, 129, 0.28)' : 'rgba(239, 68, 68, 0.28)',
          }))
        );
      }
    }

    overlaySeriesRefs.current.forEach((series, id) => {
      const data = (seriesData as unknown as Record<string, { time: number; value: number }[]>)[
        id
      ];
      if (data) {
        series.setData(data.map((d) => ({ time: d.time as Time, value: d.value })));
      }
    });

    // Signal level price lines — recreated on signal change
    if (opts.signalLevels && signal && signal.direction !== 'NO_TRADE') {
      // Remove existing signal price lines
      if ((candleSeries as any)._signalPriceLines) {
        (candleSeries as any)._signalPriceLines.forEach((pl: any) => {
          try { candleSeries.removePriceLine(pl); } catch {}
        });
      }
      const lines = [
        { price: signal.entryPrice, color: '#38BDF8', title: 'ENTRY', lineWidth: 1, lineStyle: LineStyle.Dashed },
        { price: signal.tp1, color: '#34D399', title: 'TP1', lineWidth: 1, lineStyle: LineStyle.Dotted },
        { price: signal.tp2, color: '#10B981', title: 'TP2', lineWidth: 2, lineStyle: LineStyle.Solid },
        { price: signal.tp3, color: '#059669', title: 'TP3', lineWidth: 1, lineStyle: LineStyle.Dotted },
        { price: signal.stopLoss, color: '#EF4444', title: 'SL', lineWidth: 2, lineStyle: LineStyle.Solid },
      ];
      const created: any[] = [];
      lines.forEach((l) => {
        const pl = candleSeries.createPriceLine({
          price: l.price,
          color: l.color,
          lineWidth: l.lineWidth as any,
          lineStyle: l.lineStyle,
          axisLabelVisible: true,
          title: l.title,
        });
        created.push(pl);
      });
      (candleSeries as any)._signalPriceLines = created;
    } else {
      // Remove signal price lines when no signal
      if ((candleSeries as any)._signalPriceLines) {
        (candleSeries as any)._signalPriceLines.forEach((pl: any) => {
          try { candleSeries.removePriceLine(pl); } catch {}
        });
        (candleSeries as any)._signalPriceLines = [];
      }
    }
  }, [candles, seriesData, decimals, opts.ema20, opts.ema50, opts.ema200, opts.vwap, opts.bollinger, opts.volume, signal]);

  return (
    <div className="relative w-full overflow-hidden rounded-lg border border-slate-800/70 bg-[#0B0E14]">
      <div ref={containerRef} style={{ height }} className="w-full" />
      <div className="pointer-events-none absolute left-3 top-2.5 flex flex-wrap gap-3 text-[10px] font-medium">
        {opts.ema20 && <span className="text-sky-400">● EMA20</span>}
        {opts.ema50 && <span className="text-amber-400">● EMA50</span>}
        {opts.ema200 && <span className="text-purple-400">● EMA200</span>}
        {opts.vwap && <span className="text-pink-400">● VWAP</span>}
        {opts.bollinger && <span className="text-slate-400">● BB(20,2)</span>}
      </div>
    </div>
  );
};
