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
 * @param deviation - The multiplier for the upper and lower bands (e.g., 1.5)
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

  // Calculate beta based on period
  // beta = (1 - cos(2*pi/period)) / (sqrt(2) * sin(2*pi/period)) is one way,
  // but the standard poles implementation uses:
  const beta = (1 - Math.cos((2 * Math.PI) / period)) / (Math.sqrt(2) * Math.sin((2 * Math.PI) / period));

  // Alpha for the 1-pole filter
  const alpha = (1 - beta) / 2;
  const twoAlpha = 2 * alpha;
  const oneMinusTwoAlpha = 1 - twoAlpha;

  // Buffer to hold the smoothed values for each pole
  let currentSmoothed = [...prices];

  // Apply the Gaussian filter 'poles' times
  for (let p = 0; p < poles; p++) {
    const nextSmoothed = new Array(prices.length).fill(0);

    // Initial value
    nextSmoothed[0] = currentSmoothed[0];

    for (let i = 1; i < currentSmoothed.length; i++) {
      const prevSmoothed = nextSmoothed[i - 1];
      const prevPrice = currentSmoothed[i - 1];
      const currentPrice = currentSmoothed[i];

      nextSmoothed[i] = alpha * currentPrice + oneMinusTwoAlpha * prevSmoothed + alpha * prevPrice;
    }
    currentSmoothed = nextSmoothed;
  }

  const center = currentSmoothed;

  // Calculate bands based on the standard deviation of the price relative to the center
  // In many implementations, the "channel" is just a set of shifted smoothed lines,
  // but a more common "channel" approach is to calculate the volatility.
  const upper: number[] = [];
  const lower: number[] = [];

  for (let i = 0; i < center.length; i++) {
    // Simplified volatility band: using a percentage of the price as deviation
    // A more advanced version would use a rolling standard deviation.
    const offset = center[i] * (deviation / 100);
    upper.push(center[i] + offset);
    lower.push(center[i] - offset);
  }

  return { center, upper, lower };
}
