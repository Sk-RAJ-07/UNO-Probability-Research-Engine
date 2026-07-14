/**
 * Rule Evaluator - Evaluates conditions against a dealt game state
 */

import type { UnoCard, Condition, CardColor, CardType } from '@/types';

export interface GameState {
  hands: UnoCard[][]; // hands[playerIndex] = array of cards
  drawPile: UnoCard[];
  discardPile: UnoCard[];
}

/** Count cards matching filters in a set */
function countMatching(
  cards: UnoCard[],
  filterColor?: CardColor | 'any',
  filterType?: CardType | 'any',
  filterValue?: number | null
): number {
  return cards.filter(c => {
    if (filterColor && filterColor !== 'any' && c.color !== filterColor) return false;
    if (filterType && filterType !== 'any' && c.type !== filterType) return false;
    if (filterValue !== undefined && filterValue !== null && c.value !== filterValue) return false;
    return true;
  }).length;
}

/** Check if a card matches filters */
function cardMatches(
  card: UnoCard | undefined,
  filterColor?: CardColor | 'any',
  filterType?: CardType | 'any',
  filterValue?: number | null
): boolean {
  if (!card) return false;
  if (filterColor && filterColor !== 'any' && card.color !== filterColor) return false;
  if (filterType && filterType !== 'any' && card.type !== filterType) return false;
  if (filterValue !== undefined && filterValue !== null && card.value !== filterValue) return false;
  return true;
}

/** Compare two values with operator */
function compare(a: number, op: string, b: number): boolean {
  switch (op) {
    case '==': return a === b;
    case '!=': return a !== b;
    case '>': return a > b;
    case '<': return a < b;
    case '>=': return a >= b;
    case '<=': return a <= b;
    default: return false;
  }
}

/** Get unique card signature for hand comparison */
function handSignature(cards: UnoCard[]): string {
  return cards.map(c => `${c.color}:${c.type}:${c.value}`).sort().join('|');
}

/** Evaluate a single simple condition */
function evaluateSimple(condition: Condition, state: GameState): boolean {
  const { target, playerIndex, property, filterColor, filterType, filterValue, comparison, comparisonValue } = condition;

  // Determine the set of cards to evaluate
  let cardSets: UnoCard[][] = [];

  switch (target) {
    case 'player':
      if (playerIndex !== undefined && playerIndex >= 0 && playerIndex < state.hands.length) {
        cardSets = [state.hands[playerIndex]];
      }
      break;
    case 'anyPlayer':
      cardSets = state.hands;
      break;
    case 'everyPlayer':
      cardSets = state.hands;
      break;
    case 'drawPile':
      cardSets = [state.drawPile];
      break;
    case 'discardPile':
      cardSets = [state.discardPile];
      break;
    case 'topCard': {
      // Top card of discard pile or first card in draw pile
      const topCard = state.discardPile.length > 0 ? state.discardPile[state.discardPile.length - 1] : undefined;
      if (property === 'hasCard' || property === 'specificCard') {
        return cardMatches(topCard, filterColor, filterType, filterValue);
      }
      return false;
    }
    case 'bottomCard': {
      const bottomCard = state.drawPile.length > 0 ? state.drawPile[state.drawPile.length - 1] : undefined;
      if (property === 'hasCard' || property === 'specificCard') {
        return cardMatches(bottomCard, filterColor, filterType, filterValue);
      }
      return false;
    }
    default:
      return false;
  }

  if (cardSets.length === 0) return false;

  // Handle identicalHands special case
  if (property === 'identicalHands') {
    const sigs = state.hands.map(h => handSignature(h));
    const uniqueSigs = new Set(sigs);
    const duplicatePairs = sigs.length - uniqueSigs.size;
    return compare(duplicatePairs, comparison || '==', comparisonValue ?? 0);
  }

  // Evaluate for each card set
  const results = cardSets.map(cards => {
    switch (property) {
      case 'cardCount':
        return compare(cards.length, comparison || '==', comparisonValue ?? 0);
      case 'colorCount':
        return compare(countMatching(cards, filterColor, 'any'), comparison || '==', comparisonValue ?? 0);
      case 'typeCount':
        return compare(countMatching(cards, 'any', filterType), comparison || '==', comparisonValue ?? 0);
      case 'valueCount':
        return compare(countMatching(cards, 'any', 'any', filterValue), comparison || '==', comparisonValue ?? 0);
      case 'specificCard':
        return compare(countMatching(cards, filterColor, filterType, filterValue), comparison || '==', comparisonValue ?? 0);
      case 'hasCard':
        return countMatching(cards, filterColor, filterType, filterValue) > 0;
      case 'uniqueCount': {
        const sigs = new Set(cards.map(c => `${c.color}:${c.type}:${c.value}`));
        return compare(sigs.size, comparison || '==', comparisonValue ?? 0);
      }
      case 'cardAtPosition': {
        const pos = comparisonValue ?? 0;
        if (pos < 0 || pos >= cards.length) return false;
        return cardMatches(cards[pos], filterColor, filterType, filterValue);
      }
      default:
        return false;
    }
  });

  // For 'anyPlayer', any must match; for 'everyPlayer', all must match
  if (target === 'anyPlayer') return results.some(r => r);
  if (target === 'everyPlayer') return results.every(r => r);
  return results[0] ?? false;
}

/** Recursively evaluate a condition tree */
export function evaluateCondition(condition: Condition, state: GameState): boolean {
  if (condition.type === 'simple') {
    return evaluateSimple(condition, state);
  }

  // Group condition
  const children = condition.children || [];
  if (children.length === 0) return true;

  switch (condition.operator) {
    case 'AND':
      return children.every(child => evaluateCondition(child, state));
    case 'OR':
      return children.some(child => evaluateCondition(child, state));
    case 'NOT':
      return children.length > 0 ? !evaluateCondition(children[0], state) : true;
    default:
      return true;
  }
}
