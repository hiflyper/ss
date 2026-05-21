"use client";

import { StockTable } from "@/components/ui/StockTable";
import { StockDetail } from "@/components/StockDetail";
import { LayoutGrid, Activity, Globe } from "lucide-react";
import { useState, useEffect } from "react";
import { LiveStock } from "@/types/stock";
import { finnhubAPI } from "@/services/finnhub";
import { calculateBulkIndicators } from "@/lib/indicators";

export default function Home() {
  const [stocks, setStocks] = useState<LiveStock[]>([]);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);

  useEffect(() => {
    const initStocks = async () => {
      const symbols = ["AAPL", "MSFT", "GOOGL", "AMZN", "TSLA", "NVDA", "META", "BRK.B", "V", "JNJ"];
      try {
        const quotes = await finnhubAPI.getQuotes(symbols);
        const indicators = await calculateBulkIndicators(symbols);

        const indicatorMap = new Map(indicators.map(i => [i.symbol, i]));

        const initialStocks: LiveStock[] = quotes
          .filter(item => item.quote !== null)
          .map(({ symbol, quote }) => {
            const indicator = indicatorMap.get(symbol);
            return {
              symbol,
              price: quote!.c,
              changePercent: quote!.dp,
              volume: indicator?.volume ?? 0,
              rsi: indicator?.rsi ?? 50,
              sma20: indicator?.sma20 ?? quote!.c,
              lastUpdate: Date.now(),
            };
          });
        setStocks(initialStocks);
      } catch (error) {
        console.error("Failed to initialize stocks:", error);
      }
    };

    initStocks();
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-blue-500/30">
      {/* Top Navigation Bar */}
      <nav className="h-14 border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md flex items-center justify-between px-4 sticky top-0 z-50">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2 group cursor-pointer">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center group-hover:bg-blue-500 transition-colors">
              <Activity className="text-white w-5 h-5" />
            </div >
            <span className="font-bold tracking-tight text-lg">
              Quant<span className="text-blue-500">Screener</span >
            </span>
          </div >

          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400">
            <a href="#" className="text-zinc-100 hover:text-white transition-colors">Screener</a >
            <a href="#" className="hover:text-white transition-colors">Markets</a >
            <a href="#" className="hover:text-white transition-colors">Indicators</a >
            <a href="#" className="hover:text-white transition-colors">Community</a >
          </div >
        </div >

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-800 border border-zinc-700 text-xs text-zinc-400">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            Finnhub Live
          </div >
          <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center overflow-hidden cursor-pointer hover:border-zinc-500 transition-colors">
            <Globe className="w-4 h-4 text-zinc-400" />
          </div >
        </div >
      </nav >

      {/* Main Dashboard Content */}
      <main className="p-4 md:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
              Stock Screener
            </h1>
            <p className="text-zinc-500 text-sm">
              Real-time technical analysis and filtering of global equities.
            </p>
          </div >

          <div className="flex items-center gap-2">
            <button className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-zinc-900 border border-zinc-800 text-xs font-medium hover:bg-zinc-800 transition-colors text-zinc-300">
              <LayoutGrid className="w-3.5 h-3.5" />
              Grid View
            </button>
          </div >
        </header >

        <div className="bg-zinc-900/40 rounded-xl border border-zinc-800 shadow-2xl backdrop-blur-sm overflow-hidden">
          <StockTable stocks={stocks} setStocks={setStocks} onSymbolClick={(symbol) => setSelectedSymbol(symbol)} />
        </div >
      </main >
      {selectedSymbol && (
        <StockDetail symbol={selectedSymbol} onClose={() => setSelectedSymbol(null)} />
      )}
    </div >
  );
}
