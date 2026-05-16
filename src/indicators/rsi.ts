import { RSI } from "technicalindicators"

export function calculateRSI(prices: number[]) {
  return RSI.calculate({
    values: prices,
    period: 14,
  })
}