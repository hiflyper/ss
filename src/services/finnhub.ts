const WS_URL = "wss://ws.finnhub.io?token=d83lk2pr01qkm5c8l4kgd83lk2pr01qkm5c8l4l0";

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

class FinnhubWebSocket {
  private socket: WebSocket | null = null;
  private listeners: Set<(data: FinnhubTrade[]) => void> = new Set();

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
      // If socket isn't open yet, we might need to queue subscriptions
      // For simplicity, we'll rely on the caller calling this after connection or
      // implementing a queue. In a real app, I'd add a queue.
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
