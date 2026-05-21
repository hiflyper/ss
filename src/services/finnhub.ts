const API_KEY = process.env.NEXT_PUBLIC_FINNHUB_API_KEY || "";
const WS_URL = `wss://ws.finnhub.io?token=${API_KEY}`;
const API_URL = "https://finnhub.io/api/v1";

export interface FinnhubTrade {
  p: number; // price
  s: string; // symbol
  t: number; // timestamp
  v: number; // volume
}

export interface FinnhubWSMessage {
  type: "trade";
  data: FinnhubTrade[];
}

export interface FinnhubQuote {
  c: number;  // Current price
  d: number;  // Change
  dp: number; // Percent change
  h: number;  // High of the day
  l: number;  // Low of the day
  o: number;  // Open price
  pc: number; // Previous close
}

export interface FinnhubCandle {
  c: number[]; // Close prices
  h: number[]; // High prices
  l: number[]; // Low prices
  o: number[]; // Open prices
  t: number[]; // Timestamps
  v: number[]; // Volume
  s: string;   // Status
}

class FinnhubWebSocket {
  private socket: WebSocket | null = null;
  private listeners: Set<(data: FinnhubTrade[]) => void> = new Set();

  get isConnected(): boolean {
    return this.socket !== null && this.socket.readyState === WebSocket.OPEN;
  }

  connect() {
    if (this.socket) return;

    this.socket = new WebSocket(WS_URL);

    this.socket.onmessage = (event) => {
      const response = JSON.parse(event.data);
      if (response.type === "trade") {
        this.listeners.forEach((listener) => listener(response.data));
      }
    };

    this.socket.onerror = (error) => {
      console.error("Finnhub WS Error:", error);
    };

    this.socket.onclose = () => {
      console.log("Finnhub WS Closed");
      this.socket = null;
    };
  }

  subscribe(symbols: string[]) {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      return;
    }

    symbols.forEach((symbol) => {
      this.socket?.send(JSON.stringify({ type: "subscribe", symbol }));
    });
  }

  unsubscribe(symbols: string[]) {
    if (!this.socket) return;
    symbols.forEach((symbol) => {
      this.socket?.send(JSON.stringify({ type: "unsubscribe", symbol }));
    });
  }

  onTrade(callback: (data: FinnhubTrade[]) => void) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  disconnect() {
    this.socket?.close();
    this.socket = null;
  }
}

export const finnhubWS = new FinnhubWebSocket();

/**
 * REST API implementation for Finnhub
 */
export const finnhubAPI = {
  async getQuote(symbol: string): Promise<FinnhubQuote> {
    const response = await fetch(`${API_URL}/quote?symbol=${symbol}&token=${API_KEY}`);
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`Finnhub API error: ${response.status} ${response.statusText} ${JSON.stringify(errorData)}`);
    }
    return response.json();
  },

  async getCandles(symbol: string, resolution: string = "D", from: number, to: number): Promise<FinnhubCandle> {
    const response = await fetch(
      `${API_URL}/stock/candle?symbol=${symbol}&resolution=${resolution}&from=${from}&to=${to}&token=${API_KEY}`
    );
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`Finnhub API error: ${response.status} ${response.statusText} ${JSON.stringify(errorData)}`);
    }
    return response.json();
  },

  async getQuotes(symbols: string[]) {
    // Finnhub quote endpoint only takes one symbol per request
    const results = await Promise.all(
      symbols.map(async (symbol) => {
        try {
          const quote = await this.getQuote(symbol);
          return { symbol, quote };
        } catch (e) {
          console.error(`Failed to fetch quote for ${symbol}`, e);
          return { symbol, quote: null };
        }
      })
    );
    return results;
  }
};
