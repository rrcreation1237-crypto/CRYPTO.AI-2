import { useMemo } from 'react';
import { evaluatePairSignal } from '../engine/signalEngine';
import { useCryptoStore } from '../store/useCryptoStore';
import { Timeframe, TradingSignal } from '../types/trading';

/**
 * Shared signal scoring hook. Guarantees that any screen evaluating a
 * (symbol, timeframe) pair uses the exact same scoring function and the
 * exact same market data (ticker + candles) from the store.
 */
export function usePairSignal(symbol: string, timeframe: Timeframe): TradingSignal {
  const { getTicker, getCandles, riskSettings, governance } = useCryptoStore();

  return useMemo(() => {
    const ticker = getTicker(symbol);
    const candles = getCandles(symbol, timeframe);
    return evaluatePairSignal({ ticker, candles, timeframe, riskSettings, governance });
  }, [symbol, timeframe, getTicker, getCandles, riskSettings, governance]);
}

/**
 * Evaluate all timeframes for a single symbol using the shared scoring path.
 */
export function usePairSignalsAllTf(symbol: string): Array<{ tf: Timeframe; signal: TradingSignal }> {
  const { getTicker, getCandles, riskSettings, governance } = useCryptoStore();

  return useMemo(() => {
    const ticker = getTicker(symbol);
    return (['5m', '15m', '1h', '4h'] as Timeframe[]).map((tf) => ({
      tf,
      signal: evaluatePairSignal({
        ticker,
        candles: getCandles(symbol, tf),
        timeframe: tf,
        riskSettings,
        governance,
      }),
    }));
  }, [symbol, getTicker, getCandles, riskSettings, governance]);
}
