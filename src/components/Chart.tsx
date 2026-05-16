"use client";

import React, { useEffect, useRef } from "react";
import {
  createChart,
  IChartApi,
  ISeriesApi,
  ColorType,
  LineData,
  CandlestickData,
  AreaData,
  ChartOptions,
} from "lightweight-charts";

type ChartData = LineData | CandlestickData | AreaData;

interface ChartProps {
  data: ChartData[];
  type: "line" | "area" | "candle";
  colors?: {
    backgroundColor?: string;
    lineColor?: string;
    textColor?: string;
  };
  options?: Partial<ChartOptions>;
}

export function Chart({
  data,
  type,
  colors = {
    backgroundColor: "#ffffff",
    lineColor: "#2962FF",
    textColor: "#333333",
  },
  options = {},
}: ChartProps): React.JSX.Element {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<any> | null>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { color: colors.backgroundColor },
        textColor: colors.textColor,
      },
      width: chartContainerRef.current.clientWidth,
      height: 400,
      ...options,
    });

    chartRef.current = chart;

    let series: ISeriesApi<any>;
    if (type === "line") {
      series = (chart as any).addLineSeries({ color: colors.lineColor });
    } else if (type === "area") {
      series = (chart as any).addAreaSeries({
        lineColor: colors.lineColor,
        topColor: `${colors.lineColor}80`,
        bottomColor: `${colors.lineColor}20`,
      });
    } else if (type === "candle") {
      series = (chart as any).addCandlestickSeries();
    } else {
      throw new Error("Unsupported chart type");
    }

    seriesRef.current = series;
    series.setData(data);

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.resize(chartContainerRef.current.clientWidth, 400);
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, [type, colors, options]);

  useEffect(() => {
    if (seriesRef.current && data) {
      seriesRef.current.setData(data);
    }
  }, [data]);

  return (
    <div
      ref={chartContainerRef}
      className="w-full h-[400px] rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800"
    />
  );
}
