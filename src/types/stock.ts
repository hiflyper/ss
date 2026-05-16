export interface Stock {
  symbol: string;
  price: number;
  changePercent: number;
  volume: number;
  rsi: number;
  sma20: number;
}

export interface LiveStock extends Stock {
  lastUpdate?: number;
}
