/**
 * Probability Engine - Determines exact vs Monte Carlo computation
 * Handles simple cases with exact combinatorics
 */

import type { Condition, GameConfig, UnoCard, CardColor, CardType } from '@/types';
import { hypergeometric, hypergeometricCumulative, binomial } from './mathUtils';

export interface ExactResult {
  feasible: boolean;
  probability?: number;
  explanation: string;
}

/**
 * Attempt exact computation for simple single-condition scenarios.
 * Returns feasible=true with probability if we can compute it exactly.
 */
export function tryExactComputation(
  condition: Condition,
  gameConfig: GameConfig
): ExactResult {
  // We only attempt exact for simple conditions on a single player's hand
  // drawn from a full deck (no assigned cards scenario for simplicity)
  if (condition.type !== 'simple') {
    return { feasible: false, explanation: 'Compound conditions require Monte Carlo simulation.' };
  }

  const { target, property, filterColor, filterType, filterValue, comparison, comparisonValue } = condition;

  if (target !== 'player') {
    return { feasible: false, explanation: 'Exact computation only supported for single-player hand queries currently.' };
  }

  // Check if deck has any manually assigned cards
  const hasAssignedCards = gameConfig.players.some(p => p.assignedCards.length > 0);
  if (hasAssignedCards || gameConfig.drawPileCards.length > 0 || gameConfig.discardPileCards.length > 0) {
    return { feasible: false, explanation: 'Manually assigned cards detected. Using Monte Carlo simulation for accurate results.' };
  }

  const deckCards = gameConfig.deckConfig.cards;
  const N = deckCards.length; // total cards
  const n = gameConfig.cardsPerPlayer; // cards dealt to this player

  if (n > N) {
    return { feasible: false, explanation: 'Hand size exceeds deck size.' };
  }

  // Count matching cards in deck
  let K = 0; // success cards in deck
  if (property === 'colorCount' || property === 'specificCard' || property === 'typeCount' || property === 'hasCard') {
    K = deckCards.filter(c => {
      if (filterColor && filterColor !== 'any' && c.color !== filterColor) return false;
      if (filterType && filterType !== 'any' && c.type !== filterType) return false;
      if (filterValue !== undefined && filterValue !== null && c.value !== filterValue) return false;
      return true;
    }).length;
  } else {
    return { feasible: false, explanation: `Property "${property}" requires simulation.` };
  }

  if (K === 0) {
    if (comparison === '==' && comparisonValue === 0) {
      return { feasible: true, probability: 1, explanation: 'No matching cards exist in the deck. Having 0 is certain.' };
    }
    return { feasible: true, probability: 0, explanation: 'No matching cards exist in the deck.' };
  }

  const k = comparisonValue ?? 0;

  let prob: number;
  let explanation: string;

  switch (comparison) {
    case '==':
      prob = hypergeometric(N, K, n, k);
      explanation = `Exact probability computed using hypergeometric distribution: P(X=${k}) where N=${N}, K=${K}, n=${n}. Formula: C(${K},${k})×C(${N - K},${n - k})/C(${N},${n})`;
      break;
    case '>=':
      prob = hypergeometricCumulative(N, K, n, k, 'geq');
      explanation = `Exact cumulative hypergeometric: P(X≥${k}) where N=${N}, K=${K}, n=${n}.`;
      break;
    case '<=':
      prob = hypergeometricCumulative(N, K, n, k, 'leq');
      explanation = `Exact cumulative hypergeometric: P(X≤${k}) where N=${N}, K=${K}, n=${n}.`;
      break;
    case '>':
      prob = hypergeometricCumulative(N, K, n, k + 1, 'geq');
      explanation = `Exact cumulative hypergeometric: P(X>${k}) = P(X≥${k + 1}) where N=${N}, K=${K}, n=${n}.`;
      break;
    case '<':
      prob = k > 0 ? hypergeometricCumulative(N, K, n, k - 1, 'leq') : 0;
      explanation = `Exact cumulative hypergeometric: P(X<${k}) = P(X≤${k - 1}) where N=${N}, K=${K}, n=${n}.`;
      break;
    case '!=':
      prob = 1 - hypergeometric(N, K, n, k);
      explanation = `Exact: P(X≠${k}) = 1 - P(X=${k}) using hypergeometric where N=${N}, K=${K}, n=${n}.`;
      break;
    default:
      return { feasible: false, explanation: 'Unsupported comparison operator for exact computation.' };
  }

  return { feasible: true, probability: prob, explanation };
}

/**
 * Compute exact probability that top card of draw pile matches a filter.
 * Simply K/N since any card is equally likely to be on top.
 */
export function exactTopCard(
  deckCards: UnoCard[],
  filterColor?: CardColor | 'any',
  filterType?: CardType | 'any',
  _filterValue?: number | null
): ExactResult {
  const N = deckCards.length;
  const K = deckCards.filter(c => {
    if (filterColor && filterColor !== 'any' && c.color !== filterColor) return false;
    if (filterType && filterType !== 'any' && c.type !== filterType) return false;
    return true;
  }).length;

  return {
    feasible: true,
    probability: K / N,
    explanation: `Exact: ${K} matching cards out of ${N} total. P = ${K}/${N}.`,
  };
}

/** Check if exact computation is feasible for the overall scenario */
export function isExactFeasible(conditions: Condition[], gameConfig: GameConfig): boolean {
  // Simple heuristic: exact only for single simple conditions
  if (conditions.length !== 1) return false;
  const cond = conditions[0];
  if (cond.type === 'group' && (cond.children?.length ?? 0) > 1) return false;
  const singleCond = cond.type === 'group' ? cond.children?.[0] : cond;
  if (!singleCond || singleCond.type !== 'simple') return false;
  const result = tryExactComputation(singleCond, gameConfig);
  return result.feasible;
}

/** Helper for formatting the total ways */
export function totalWays(n: number, k: number): string {
  const val = binomial(n, k);
  return val.toString();
}
