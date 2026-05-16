export interface GaussianChannelResult {
  center: number[];
  upper: number[];
  lower: number[];
}

/**
 * Calculates the Gaussian Channel indicator.
 *
 * The Gaussian Channel is a smoothed moving average that uses a Gaussian filter
 * to reduce noise and lag. It is often implemented as a multi-pole filter.
 *
 * @param prices - Array of stock prices
 * @param period - The smoothing period (e.g., 20)
 * @param poles - Number of poles (usually 2-4). More poles increase smoothing.
 * @param deviation - The multiplier for the standard deviation (e.g., 1.5)
 * @returns An object containing the center line and the upper/lower bands.
 */
export function calculateGaussianChannel(
  prices: number[],
  period: number = 20,
  poles: number = 4,
  deviation: number = 1.5
): GaussianChannelResult {
  if (prices.length === 0) {
    return { center: [], upper: [], lower: [] };
  }

  const beta = (1 - Math.cos((2 * Math.PI) / period)) / (Math.sqrt(2) * Math.sin((2 * Math.PI) / period));
  const alpha = (1 - beta) / 2;
  const oneMinusTwoAlpha = 1 - 2 * alpha;

  let currentSmoothed = [...prices];

  for (let p = 0; p < poles; p++) {
    const nextSmoothed = new Array(prices.length).fill(0);
    nextSmoothed[0] = currentSmoothed[0];

    for (let i = 1; i < currentSmoothed.length; i++) {
      nextSmoothed[i] = alpha * currentSmoothed[i] + oneMinusTwoAlpha * nextSmoothed[i - 1] + alpha * currentSmoothed[i - 1];
    }
    currentSmoothed = nextSmoothed;
  }

  const center = currentSmoothed;
  const upper: number[] = [];
  const lower: number[] = [];

  // Rolling Standard Deviation for the channel bands
  for (let i = 0; i < center.length; i++) {
    const windowStart = Math.max(0, i - Math.floor(period / 2));
    const windowEnd = Math.min(prices.length, i + Math.floor(period / 2) + 1);
    const window = prices.slice(windowStart, windowEnd);

    const mean = window.reduce((a, b) => a + b, 0) / window.length;
    const variance = window.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / window.length;
    const stdDev = Math.sqrt(variance);

    upper.push(center[i] + stdDev * deviation);
    lower.push(center[i] - stdDev * deviation);
  }

  return { center, upper, lower };
}
