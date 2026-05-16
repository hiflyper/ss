import { SMA } from "technicalindicators"

export function calculateSMA(prices: number[]) {
  return SMA.calculate({
    values: prices,
    period: 20,
  })
}