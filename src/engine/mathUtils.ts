/**
 * Mathematical Utilities for Probability Computations
 * Supports exact combinatorial calculations
 */

/** Factorial with memoization (BigInt for precision) */
const factCache: Map<number, bigint> = new Map();

export function factorial(n: number): bigint {
  if (n < 0) throw new Error('Factorial undefined for negative numbers');
  if (n <= 1) return 1n;
  if (factCache.has(n)) return factCache.get(n)!;
  const result = BigInt(n) * factorial(n - 1);
  factCache.set(n, result);
  return result;
}

/** Binomial coefficient C(n, k) using BigInt */
export function binomial(n: number, k: number): bigint {
  if (k < 0 || k > n) return 0n;
  if (k === 0 || k === n) return 1n;
  // Optimize: C(n,k) = C(n, n-k)
  if (k > n - k) k = n - k;
  let result = 1n;
  for (let i = 0; i < k; i++) {
    result = (result * BigInt(n - i)) / BigInt(i + 1);
  }
  return result;
}

/** Permutation P(n, k) */
export function permutation(n: number, k: number): bigint {
  if (k < 0 || k > n) return 0n;
  let result = 1n;
  for (let i = 0; i < k; i++) {
    result *= BigInt(n - i);
  }
  return result;
}

/**
 * Hypergeometric probability
 * P(X = k) = C(K, k) * C(N-K, n-k) / C(N, n)
 * N = population size
 * K = success states in population
 * n = number of draws
 * k = observed successes
 */
export function hypergeometric(N: number, K: number, n: number, k: number): number {
  if (k < Math.max(0, n + K - N) || k > Math.min(K, n)) return 0;
  const num = binomial(K, k) * binomial(N - K, n - k);
  const den = binomial(N, n);
  if (den === 0n) return 0;
  // Convert to number for probability
  return Number((num * 10000000000000000n) / den) / 10000000000000000;
}

/**
 * Cumulative hypergeometric P(X >= k) or P(X <= k)
 */
export function hypergeometricCumulative(
  N: number, K: number, n: number, k: number,
  direction: 'leq' | 'geq'
): number {
  let sum = 0;
  if (direction === 'leq') {
    for (let i = Math.max(0, n + K - N); i <= k; i++) {
      sum += hypergeometric(N, K, n, i);
    }
  } else {
    for (let i = k; i <= Math.min(K, n); i++) {
      sum += hypergeometric(N, K, n, i);
    }
  }
  return sum;
}

/** Multivariate hypergeometric probability (for multiple categories) */
export function multivariateHypergeometric(
  categories: { total: number; drawn: number }[],
  totalPopulation: number,
  totalDrawn: number
): number {
  let num = 1n;
  for (const cat of categories) {
    num *= binomial(cat.total, cat.drawn);
  }
  const den = binomial(totalPopulation, totalDrawn);
  if (den === 0n) return 0;
  return Number((num * 10000000000000000n) / den) / 10000000000000000;
}

/** Format probability as odds string "1 in X" */
export function formatOdds(p: number): string {
  if (p <= 0) return 'Impossible';
  if (p >= 1) return '1 in 1 (Certain)';
  const ratio = 1 / p;
  if (ratio >= 1e18) {
    return `1 in ${(ratio / 1e18).toFixed(1)} quintillion`;
  }
  if (ratio >= 1e15) {
    return `1 in ${(ratio / 1e15).toFixed(1)} quadrillion`;
  }
  if (ratio >= 1e12) {
    return `1 in ${(ratio / 1e12).toFixed(1)} trillion`;
  }
  if (ratio >= 1e9) {
    return `1 in ${(ratio / 1e9).toFixed(1)} billion`;
  }
  if (ratio >= 1e6) {
    return `1 in ${(ratio / 1e6).toFixed(1)} million`;
  }
  if (ratio >= 1000) {
    return `1 in ${Math.round(ratio).toLocaleString()}`;
  }
  return `1 in ${ratio.toFixed(1)}`;
}

/** Format probability in scientific notation */
export function formatScientific(p: number): string {
  if (p === 0) return '0';
  if (p === 1) return '1';
  return p.toExponential(4);
}

/** Wilson score confidence interval for proportions */
export function wilsonConfidenceInterval(
  successes: number,
  trials: number,
  z: number = 1.96 // 95% CI
): [number, number] {
  if (trials === 0) return [0, 1];
  const p = successes / trials;
  const n = trials;
  const denominator = 1 + z * z / n;
  const center = p + z * z / (2 * n);
  const spread = z * Math.sqrt((p * (1 - p) + z * z / (4 * n)) / n);
  return [
    Math.max(0, (center - spread) / denominator),
    Math.min(1, (center + spread) / denominator),
  ];
}
