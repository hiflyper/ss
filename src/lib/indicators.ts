import { RSI, SMA } from "technicalindicators";
import { finnhubAPI, FinnhubCandle } from "@/services/finnhub";

export interface StockIndicators {
  symbol: string;
  rsi: number;
  sma20: number;
  volume: number;
  currentPrice: number;
}

/**
 * Fetches candle data and calculates key technical indicators.
 */
export async function calculateIndicators(symbol: string): Promise<StockIndicators> {
  const to = Math.floor(Date.now() / 1000);
  const from = to - (60 * 60 * 24 * 100); // Last 100 days

  const candles: FinnhubCandle = await finnhubAPI.getCandles(symbol, "D", from, to);

  if (!candles.s || candles.c.length === 0) {
    throw new Error(`No candle data available for ${symbol}`);
  }

  const closes = candles.c;

  // Calculate RSI (14 periods)
  const rsiValues = RSI.calculate({
    values: closes,
    period: 14,
  });
  const currentRsi = rsiValues.length > 0 ? rsiValues[rsiValues.length - 1] : 0;

  // Calculate SMA (20 periods)
  const smaValues = SMA.calculate({
    values: closes,
    period: 20,
  });
  const currentSma20 = smaValues.length > 0 ? smaValues[smaValues.length - 1] : 0;

  // Get current price and volume from the last candle
  const currentPrice = closes[closes.length - 1];
  const currentVolume = candles.v[candles.v.length - 1];

  return {
    symbol,
    rsi: currentRsi,
    sma20: currentSma20,
    volume: currentVolume,
    currentPrice,
  };
}

/**
 * Fetches indicators for multiple symbols in parallel.
 */
export async function calculateBulkIndicators(symbols: string[]): Promise<StockIndicators[]> {
  const promises = symbols.map(symbol =>
    calculateIndicators(symbol).catch(err => {
      console.error(`Error calculating indicators for ${symbol}:`, err);
      return null;
    })
  );

  const results = await Promise.all(promises);
  return results.filter((r): r is StockIndicators => r !== null);
}
