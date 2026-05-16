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
import { Stock, LiveStock } from "@/types/stock";
import { ArrowUpDown, Search, XCircle, Filter } from "lucide-react";
import { cn } from "@/lib/utils";
import { finnhubWS } from "@/services/finnhub";

const columnHelper = createColumnHelper<LiveStock>();

type SMATrend = 'any' | 'bullish' | 'bearish';

interface StockTableProps {
  stocks: LiveStock[];
  setStocks: React.Dispatch<React.SetStateAction<LiveStock[]>>;
  onSymbolClick: (symbol: string) => void;
}

export function StockTable({ stocks, setStocks, onSymbolClick }: StockTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);

  const [symbolFilter, setSymbolFilter] = useState("");
  const [minPrice, setMinPrice] = useState<string>("");
  const [minVolume, setMinVolume] = useState<string>("");
  const [minRsi, setMinRsi] = useState<string>("");
  const [smaTrend, setSmaTrend] = useState<SMATrend>('any');

  useEffect(() => {
    finnhubWS.connect();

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
              lastUpdate: Date.now(),
            };
          }
        });
        return nextStocks;
      });
    });

    return () => {
      unsubscribe();
    };
  }, [setStocks]);

  useEffect(() => {
    if (!stocks || stocks.length === 0) return;

    const symbols = stocks.map(s => s.symbol);
    const interval = setInterval(() => {
      if (finnhubWS.isConnected) {
        finnhubWS.subscribe(symbols);
        clearInterval(interval);
      }
    }, 500);

    return () => clearInterval(interval);
  }, [stocks]);

  const filteredStocks = useMemo(() => {
    if (!stocks) return [];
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

  const columns = useMemo(() => [
    columnHelper.accessor("symbol", {
      header: () => <div className="flex items-center gap-1 cursor-pointer hover:text-white transition-colors">Symbol <ArrowUpDown className="w-3 h-3" /></div>,
      cell: info => (
        <button
          onClick={() => onSymbolClick(info.getValue())}
          className="font-bold text-blue-400 hover:text-blue-300 transition-colors underline underline-offset-4 decoration-blue-500/30"
        >
          {info.getValue()}
        </button>
      ),
    }),
    columnHelper.accessor("price", {
      header: () => <div className="flex items-center gap-1 cursor-pointer hover:text-white transition-colors">Price <ArrowUpDown className="w-3 h-3" /></div>,
      cell: info => {
        const row = info.row.original;
        const isUpdating = Date.now() - (row.lastUpdate || 0) < 1000;
        return (
          <span className={cn(
            "transition-all duration-500 font-mono",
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
            "font-medium font-mono",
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
  ], [onSymbolClick]);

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

  const hasFilters = symbolFilter || minPrice || minVolume || minRsi || smaTrend !== 'any';

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-zinc-800 bg-zinc-900/20 flex flex-col gap-4">
        <div className="flex items-center justify-between text-zinc-400 text-xs font-medium uppercase tracking-widest px-1">
          <div className="flex items-center gap-2">
            <Filter className="w-3 h-3" />
            Screening Filters
          </div>
          {hasFilters && (
            <span className="text-blue-400 flex items-center gap-1">
              Active Filters <XCircle className="w-3 h-3 cursor-pointer hover:text-white" onClick={clearFilters} />
            </span>
          )}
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
                className={cn(
                  "pl-8 h-8 text-xs bg-zinc-950 border-zinc-800 focus:border-blue-500 transition-colors",
                  symbolFilter && "border-blue-500/50 ring-1 ring-blue-500/20"
                )}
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
              className={cn(
                "h-8 text-xs bg-zinc-950 border-zinc-800 focus:border-blue-500 transition-colors",
                minPrice && "border-blue-500/50 ring-1 ring-blue-500/20"
              )}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-500 uppercase pl-1">Min RSI</label>
            <Input
              type="number"
              placeholder="0"
              value={minRsi}
              onChange={e => setMinRsi(e.target.value)}
              className={cn(
                "h-8 text-xs bg-zinc-950 border-zinc-800 focus:border-blue-500 transition-colors",
                minRsi && "border-blue-500/50 ring-1 ring-blue-500/20"
              )}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-500 uppercase pl-1">Min Vol (M)</label>
            <Input
              type="number"
              placeholder="0"
              value={minVolume}
              onChange={e => setMinVolume(e.target.value)}
              className={cn(
                "h-8 text-xs bg-zinc-950 border-zinc-800 focus:border-blue-500 transition-colors",
                minVolume && "border-blue-500/50 ring-1 ring-blue-500/20"
              )}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-500 uppercase pl-1">SMA Trend</label>
            <select
              value={smaTrend}
              onChange={e => setSmaTrend(e.target.value as SMATrend)}
              className={cn(
                "flex h-8 w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-300 outline-none focus:border-blue-500 transition-colors cursor-pointer",
                smaTrend !== 'any' && "border-blue-500/50 ring-1 ring-blue-500/20"
              )}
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
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map(row => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map(cell => (
                    <TableCell key={cell.id} className="min-w-fit">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-zinc-500 font-medium">
                  No stocks match the selected filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
