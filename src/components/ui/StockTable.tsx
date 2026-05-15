"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  SortingState,
  ColumnDef,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";
import { Input } from "./input";
import { Stock } from "@/types/stock";
import { ArrowUpDown, Search, XCircle, Filter } from "lucide-react";
import { cn } from "@/lib/utils";
import { finnhubWS } from "@/services/finnhub";

const columnHelper = createColumnHelper<Stock & { lastUpdate?: number }>();

const INITIAL_MOCK_DATA: Stock[] = [
  { symbol: "AAPL", price: 185.92, changePercent: 1.2, volume: 52000000, rsi: 62.5, sma20: 182.10 },
  { symbol: "MSFT", price: 415.10, changePercent: -0.4, volume: 21000000, rsi: 48.2, sma20: 418.50 },
  { symbol: "GOOGL", price: 154.20, changePercent: 0.8, volume: 18000000, rsi: 55.1, sma20: 152.30 },
  { symbol: "AMZN", price: 175.40, changePercent: 2.1, volume: 31000000, rsi: 68.4, sma20: 170.15 },
  { symbol: "META", price: 485.12, changePercent: -1.1, volume: 15000000, rsi: 42.3, sma20: 492.00 },
  { symbol: "TSLA", price: 178.20, changePercent: 3.5, volume: 85000000, rsi: 59.8, sma20: 172.40 },
  { symbol: "NVDA", price: 890.45, changePercent: 4.2, volume: 42000000, rsi: 74.1, sma20: 850.20 },
  { symbol: "AMD", price: 162.10, changePercent: -0.8, volume: 45000000, rsi: 45.6, sma20: 165.00 },
  { symbol: "NFLX", price: 620.30, changePercent: 0.5, volume: 8000000, rsi: 51.2, sma20: 615.00 },
  { symbol: "PYPL", price: 64.20, changePercent: -2.3, volume: 12000000, rsi: 38.4, sma20: 66.10 },
  { symbol: "INTC", price: 43.15, changePercent: 1.1, volume: 35000000, rsi: 52.8, sma20: 41.50 },
  { symbol: "BABA", price: 75.40, changePercent: -0.5, volume: 22000000, rsi: 47.1, sma20: 77.20 },
  { symbol: "V", price: 278.10, changePercent: 0.3, volume: 6000000, rsi: 54.2, sma20: 275.40 },
  { symbol: "MA", price: 475.20, changePercent: -0.2, volume: 5000000, rsi: 50.1, sma20: 478.00 },
  { symbol: "DIS", price: 112.40, changePercent: 1.8, volume: 11000000, rsi: 61.3, sma20: 109.50 },
  { symbol: "SBUX", price: 92.10, changePercent: -1.4, volume: 9000000, rsi: 41.7, sma20: 95.00 },
  { symbol: "ADBE", price: 540.15, changePercent: 0.9, volume: 4000000, rsi: 57.4, sma20: 535.00 },
  { symbol: "CRM", price: 225.40, changePercent: 0.6, volume: 7000000, rsi: 53.1, sma20: 220.10 },
  { symbol: "SNDX", price: 45.20, changePercent: 2.5, volume: 2000000, rsi: 65.2, sma20: 43.00 },
  { symbol: "PLTR", price: 24.15, changePercent: -3.1, volume: 48000000, rsi: 35.7, sma20: 25.20 },
];

type SMATrend = 'any' | 'bullish' | 'bearish';

export function StockTable() {
  const [stocks, setStocks] = useState<Stock[]>(INITIAL_MOCK_DATA);
  const [sorting, setSorting] = useState<SortingState>([]);

  const [symbolFilter, setSymbolFilter] = useState("");
  const [minPrice, setMinPrice] = useState<string>("");
  const [minVolume, setMinVolume] = useState<string>("");
  const [minRsi, setMinRsi] = useState<string>("");
  const [smaTrend, setSmaTrend] = useState<SMATrend>('any');

  useEffect(() => {
    finnhubWS.connect();
    const symbols = INITIAL_MOCK_DATA.map(s => s.symbol);
    const interval = setInterval(() => {
      // @ts-ignore
      if (finnhubWS.socket && finnhubWS.socket.readyState === WebSocket.OPEN) {
        finnhubWS.subscribe(symbols);
        clearInterval(interval);
      }
    }, 500);

    const unsubscribe = finnhubWS.onTrade((trades) => {
      setStocks(prevStocks => {
        const nextStocks = [...prevStocks];
        trades.forEach(trade => {
          const index = nextStocks.findIndex(s => s.symbol === trade.s);
          if (index !== -1) {
            const oldPrice = nextStocks[index].price;
            const newPrice = trade.p;
            const change = ((newPrice - oldPrice) / oldPrice) * 100;
            nextStocks[index] = {
              ...nextStocks[index],
              price: newPrice,
              changePercent: nextStocks[index].changePercent + change,
              // @ts-ignore
              lastUpdate: Date.now(),
            };
          }
        });
        return nextStocks;
      });
    });

    return () => {
      clearInterval(interval);
      unsubscribe();
      finnhubWS.disconnect();
    };
  }, []);

  const filteredStocks = useMemo(() => {
    return stocks.filter(stock => {
      const matchesSymbol = stock.symbol.toLowerCase().includes(symbolFilter.toLowerCase());
      const matchesPrice = minPrice === "" || stock.price >= parseFloat(minPrice);
      const matchesVolume = minVolume === "" || stock.volume >= parseFloat(minVolume);
      const matchesRsi = minRsi === "" || stock.rsi >= parseFloat(minRsi);

      let matchesSma = true;
      if (smaTrend === 'bullish') matchesSma = stock.price > stock.sma20;
      else if (smaTrend === 'bearish') matchesSma = stock.price < stock.sma20;

      return matchesSymbol && matchesPrice && matchesVolume && matchesRsi && matchesSma;
    });
  }, [stocks, symbolFilter, minPrice, minVolume, minRsi, smaTrend]);

  const columns = useMemo<ColumnDef<Stock & { lastUpdate?: number }>[], []>(() => [
    columnHelper.accessor("symbol", {
      header: () => <div className="flex items-center gap-1 cursor-pointer hover:text-white transition-colors">Symbol <ArrowUpDown className="w-3 h-3" /></div>,
      cell: info => <span className="font-bold text-zinc-100">{info.getValue()}</span>,
    }),
    columnHelper.accessor("price", {
      header: () => <div className="flex items-center gap-1 cursor-pointer hover:text-white transition-colors">Price <ArrowUpDown className="w-3 h-3" /></div>,
      cell: info => {
        const row = info.row.original;
        const isUpdating = Date.now() - (row.lastUpdate || 0) < 1000;
        return (
          <span className={cn(
            "transition-all duration-500",
            isUpdating ? "text-blue-400 bg-blue-500/10 rounded-sm px-1" : "text-zinc-100"
          )}>
            ${info.getValue().toFixed(2)}
          </span>
        );
      },
    }),
    columnHelper.accessor("changePercent", {
      header: () => <div className="flex items-center gap-1 cursor-pointer hover:text-white transition-colors">Change % <ArrowUpDown className="w-3 h-3" /></div>,
      cell: info => {
        const val = info.getValue();
        return (
          <span className={cn(
            "font-medium",
            val >= 0 ? "text-emerald-400" : "text-rose-400"
          )}>
            {val >= 0 ? "+" : ""}{val.toFixed(2)}%
          </span>
        );
      },
    }),
    columnHelper.accessor("volume", {
      header: () => <div className="flex items-center gap-1 cursor-pointer hover:text-white transition-colors">Volume <ArrowUpDown className="w-3 h-3" /></div>,
      cell: info => {
        const val = info.getValue();
        if (val >= 10000000) return `${(val / 10000000).toFixed(1)}M`;
        if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
        return val.toLocaleString();
      },
    }),
    columnHelper.accessor("rsi", {
      header: () => <div className="flex items-center gap-1 cursor-pointer hover:text-white transition-colors">RSI <ArrowUpDown className="w-3 h-3" /></div>,
      cell: info => info.getValue().toFixed(1),
    }),
    columnHelper.accessor("sma20", {
      header: () => <div className="flex items-center gap-1 cursor-pointer hover:text-white transition-colors">SMA20 <ArrowUpDown className="w-3 h-3" /></div>,
      cell: info => `$${info.getValue().toFixed(2)}`,
    }),
  ], []);

  const table = useReactTable({
    data: filteredStocks,
    columns: columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const clearFilters = () => {
    setSymbolFilter("");
    setMinPrice("");
    setMinVolume("");
    setMinRsi("");
    setSmaTrend('any');
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-zinc-800 bg-zinc-900/20 flex flex-col gap-4">
        <div className="flex items-center gap-2 text-zinc-400 text-xs font-medium uppercase tracking-widest px-1">
          <Filter className="w-3 h-3" />
          Screening Filters
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-500 uppercase pl-1">Symbol</label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
              <Input
                placeholder="Search..."
                value={symbolFilter}
                onChange={e => setSymbolFilter(e.target.value)}
                className="pl-8 h-8 text-xs bg-zinc-950 border-zinc-800 focus:border-blue-500"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-500 uppercase pl-1">Min Price</label>
            <Input
              type="number"
              placeholder="0.00"
              value={minPrice}
              onChange={e => setMinPrice(e.target.value)}
              className="h-8 text-xs bg-zinc-950 border-zinc-800 focus:border-blue-500"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-500 uppercase pl-1">Min RSI</label>
            <Input
              type="number"
              placeholder="0"
              value={minRsi}
              onChange={e => setMinRsi(e.target.value)}
              className="h-8 text-xs bg-zinc-950 border-zinc-800 focus:border-blue-500"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-500 uppercase pl-1">Min Vol (M)</label>
            <Input
              type="number"
              placeholder="0"
              value={minVolume}
              onChange={e => setMinVolume(e.target.value)}
              className="h-8 text-xs bg-zinc-950 border-zinc-800 focus:border-blue-500"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-500 uppercase pl-1">SMA Trend</label>
            <select
              value={smaTrend}
              onChange={e => setSmaTrend(e.target.value as SMATrend)}
              className="flex h-8 w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-300 outline-none focus:border-blue-500 transition-colors cursor-pointer"
            >
              <option value="any">Any</option>
              <option value="bullish">Bullish (P &gt; SMA)</option>
              <option value="bearish">Bearish (P &lt; SMA)</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={clearFilters}
              className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-zinc-800 text-zinc-400 px-3 text-xs font-medium transition-all hover:bg-zinc-700 hover:text-zinc-100 active:scale-95"
            >
              <XCircle className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        </div>
      </div>

      <div className="relative overflow-x-auto">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map(headerGroup => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <TableHead key={header.id} className="min-w-fit">
                    <div
                      className="cursor-pointer select-none flex items-center gap-2"
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {{
                        asc: " 🔼",
                        desc: " 🔽",
                      }[header.column.getIsSorted() as string] ?? null}
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map(row => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map(cell => (
                  <TableCell key={cell.id} className="min-w-fit">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
