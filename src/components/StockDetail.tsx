"use client";

import React, { useState, useEffect } from "react";
import { Chart } from "./Chart";
import { finnhubAPI, FinnhubCandle } from "@/services/finnhub";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface StockDetailProps {
  symbol: string;
  onClose: () => void;
}

export function StockDetail({ symbol, onClose }: StockDetailProps) {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchChartData = async () => {
      setLoading(true);
      setError(null);
      try {
        const to = Math.floor(Date.now() / 1000);
        const from = to - (60 * 60 * 24 * 365); // 1 year of data
        const candles: FinnhubCandle = await finnhubAPI.getCandles(symbol, "D", from, to);

        if (candles.s !== "ok") {
          throw new Error(`Failed to fetch candles for ${symbol}: ${candles.s}`);
        }

        const formattedData = candles.t.map((t, i) => ({
          time: t,
          open: candles.o[i],
          high: candles.h[i],
          low: candles.l[i],
          close: candles.c[i],
        }));

        setData(formattedData);
      } catch (err: any) {
        setError(err.message || "An unexpected error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchChartData();
  }, [symbol]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-5xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-zinc-100">{symbol} <span className="text-zinc-500 text-sm font-normal ml-2">Historical Analysis</span></h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {loading ? (
            <div className="h-[400px] flex items-center justify-center text-zinc-500 animate-pulse">
              Loading market data...
            </div>
          ) : error ? (
            <div className="h-[400px] flex items-center justify-center text-rose-400 text-center p-4">
              <div className="space-y-2">
                <p className="font-bold">Error loading chart</p>
                <p className="text-sm opacity-80">{error}</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-zinc-950 rounded-xl border border-zinc-800 p-1">
                <Chart
                  type="candle"
                  data={data}
                  colors={{
                    backgroundColor: "#09090b",
                    textColor: "#a1a1aa",
                    lineColor: "#3b82f6"
                  }}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-zinc-800/40 border border-zinc-800">
                  <p className="text-xs font-bold text-zinc-500 uppercase mb-1">Timeframe</p>
                  <p className="text-sm text-zinc-300">Daily (1 Year)</p>
                </div>
                <div className="p-4 rounded-xl bg-zinc-800/40 border border-zinc-800">
                  <p className="text-xs font-bold text-zinc-500 uppercase mb-1">Data Source</p>
                  <p className="text-sm text-zinc-300">Finnhub Real-time API</p>
                </div>
                <div className="p-4 rounded-xl bg-zinc-800/40 border border-zinc-800">
                  <p className="text-xs font-bold text-zinc-500 uppercase mb-1">Analysis</p>
                  <p className="text-sm text-zinc-300">Technical Candlestick View</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
