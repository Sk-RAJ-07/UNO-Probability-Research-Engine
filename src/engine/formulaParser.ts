/**
 * Formula Parser - Parses and evaluates custom probability expressions
 * 
 * Supported syntax:
 *   count(Player1.Red) >= 4
 *   Player2.Wild == 2
 *   TopCard == "Draw Two"
 *   AnyPlayer.Contains("Wild")
 *   count(Player1.Skip) + count(Player1.Reverse) > 3
 *   DrawPile.count > 10
 */

import type { GameState } from './ruleEvaluator';
import type { CardColor, CardType } from '@/types';

interface ParsedExpression {
  evaluate: (state: GameState) => boolean;
}

const COLOR_MAP: Record<string, CardColor> = {
  'red': 'Red', 'blue': 'Blue', 'green': 'Green', 'yellow': 'Yellow', 'wild': 'Wild',
};

const TYPE_MAP: Record<string, CardType> = {
  'number': 'Number', 'skip': 'Skip', 'reverse': 'Reverse',
  'drawtwo': 'DrawTwo', 'draw two': 'DrawTwo', 'draw_two': 'DrawTwo',
  'wild': 'Wild', 'wilddrawfour': 'WildDrawFour',
  'wild draw four': 'WildDrawFour', 'wild_draw_four': 'WildDrawFour',
  'drawfour': 'WildDrawFour', 'draw four': 'WildDrawFour',
};

function resolvePlayerIndex(token: string): number | null {
  const match = token.match(/^player\s*(\d+)$/i);
  if (match) return parseInt(match[1], 10) - 1; // 1-indexed to 0-indexed
  return null;
}

function countCards(
  cards: { color: string; type: string; value: number | null }[],
  filter: string
): number {
  const lower = filter.toLowerCase().trim();
  // Check if it's a color
  if (COLOR_MAP[lower]) {
    const color = COLOR_MAP[lower];
    return cards.filter(c => c.color === color).length;
  }
  // Check if it's a type
  if (TYPE_MAP[lower]) {
    const type = TYPE_MAP[lower];
    return cards.filter(c => c.type === type).length;
  }
  // Check if it's a number
  const numVal = parseInt(lower, 10);
  if (!isNaN(numVal)) {
    return cards.filter(c => c.value === numVal).length;
  }
  // Check compound like "Red Skip", "Blue 5"
  const parts = lower.split(/\s+/);
  if (parts.length >= 2) {
    const colorPart = COLOR_MAP[parts[0]];
    const typePart = TYPE_MAP[parts.slice(1).join('')] || TYPE_MAP[parts.slice(1).join(' ')];
    const numPart = parseInt(parts[1], 10);
    if (colorPart && typePart) {
      return cards.filter(c => c.color === colorPart && c.type === typePart).length;
    }
    if (colorPart && !isNaN(numPart)) {
      return cards.filter(c => c.color === colorPart && c.value === numPart).length;
    }
  }
  return 0;
}

function getCardSource(
  sourceToken: string,
  state: GameState
): { color: string; type: string; value: number | null }[] | null {
  const lower = sourceToken.toLowerCase().trim();
  const playerIdx = resolvePlayerIndex(lower);
  if (playerIdx !== null && playerIdx >= 0 && playerIdx < state.hands.length) {
    return state.hands[playerIdx];
  }
  if (lower === 'drawpile' || lower === 'draw_pile') return state.drawPile;
  if (lower === 'discardpile' || lower === 'discard_pile') return state.discardPile;
  return null;
}

export function parseFormula(expression: string): ParsedExpression {
  const expr = expression.trim();

  return {
    evaluate: (state: GameState): boolean => {
      try {
        return evaluateExpression(expr, state);
      } catch {
        return false;
      }
    },
  };
}

function evaluateExpression(expr: string, state: GameState): boolean {
  // Handle AND/OR at top level (split by && or ||)
  // Check for || first (lower precedence)
  const orParts = splitOutsideParens(expr, '||');
  if (orParts.length > 1) {
    return orParts.some(part => evaluateExpression(part.trim(), state));
  }

  const andParts = splitOutsideParens(expr, '&&');
  if (andParts.length > 1) {
    return andParts.every(part => evaluateExpression(part.trim(), state));
  }

  // Handle NOT
  if (expr.startsWith('!') || expr.toLowerCase().startsWith('not ')) {
    const inner = expr.startsWith('!') ? expr.slice(1).trim() : expr.slice(4).trim();
    return !evaluateExpression(inner, state);
  }

  // Handle parentheses
  if (expr.startsWith('(') && expr.endsWith(')')) {
    return evaluateExpression(expr.slice(1, -1).trim(), state);
  }

  // Parse comparison expression
  const compMatch = expr.match(/^(.+?)\s*(==|!=|>=|<=|>|<)\s*(.+)$/);
  if (compMatch) {
    const left = evaluateValue(compMatch[1].trim(), state);
    const op = compMatch[2];
    const right = evaluateValue(compMatch[3].trim(), state);
    switch (op) {
      case '==': return left === right;
      case '!=': return left !== right;
      case '>': return left > right;
      case '<': return left < right;
      case '>=': return left >= right;
      case '<=': return left <= right;
    }
  }

  // Handle Contains
  const containsMatch = expr.match(/^(\w+)\.Contains\(["'](.+?)["']\)$/i);
  if (containsMatch) {
    const source = containsMatch[1];
    const filter = containsMatch[2];
    if (source.toLowerCase() === 'anyplayer' || source.toLowerCase() === 'any_player') {
      return state.hands.some(hand => countCards(hand, filter) > 0);
    }
    if (source.toLowerCase() === 'everyplayer' || source.toLowerCase() === 'every_player') {
      return state.hands.every(hand => countCards(hand, filter) > 0);
    }
    const cards = getCardSource(source, state);
    if (cards) return countCards(cards, filter) > 0;
  }

  // TopCard check
  const topCardMatch = expr.match(/^TopCard\s*==\s*["'](.+?)["']$/i);
  if (topCardMatch) {
    const filter = topCardMatch[1].toLowerCase();
    const topCard = state.discardPile.length > 0 ? state.discardPile[state.discardPile.length - 1] : null;
    if (!topCard) return false;
    if (COLOR_MAP[filter]) return topCard.color === COLOR_MAP[filter];
    if (TYPE_MAP[filter]) return topCard.type === TYPE_MAP[filter];
    return topCard.label.toLowerCase().includes(filter);
  }

  return false;
}

function evaluateValue(token: string, state: GameState): number {
  // Check for count() function
  const countMatch = token.match(/^count\((\w+)\.(.+?)\)$/i);
  if (countMatch) {
    const source = countMatch[1];
    const filter = countMatch[2];
    const cards = getCardSource(source, state);
    if (cards) return countCards(cards, filter);
    return 0;
  }

  // Check Player.Property syntax
  const dotMatch = token.match(/^(\w+)\.(\w+)$/i);
  if (dotMatch) {
    const source = dotMatch[1];
    const prop = dotMatch[2];
    const cards = getCardSource(source, state);
    if (cards) {
      if (prop.toLowerCase() === 'count' || prop.toLowerCase() === 'length') {
        return cards.length;
      }
      return countCards(cards, prop);
    }
  }

  // Check for plain number
  const num = parseFloat(token.replace(/["']/g, ''));
  if (!isNaN(num)) return num;

  return 0;
}

function splitOutsideParens(expr: string, delimiter: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  let i = 0;
  while (i < expr.length) {
    if (expr[i] === '(') depth++;
    else if (expr[i] === ')') depth--;

    if (depth === 0 && expr.substring(i, i + delimiter.length) === delimiter) {
      parts.push(current);
      current = '';
      i += delimiter.length;
      continue;
    }
    current += expr[i];
    i++;
  }
  parts.push(current);
  return parts;
}

export function validateFormula(expression: string): { valid: boolean; error?: string } {
  try {
    const trimmed = expression.trim();
    if (!trimmed) return { valid: false, error: 'Expression is empty' };
    // Basic syntax check
    const hasComparison = /==|!=|>=|<=|>|<|\.Contains/i.test(trimmed);
    if (!hasComparison) return { valid: false, error: 'Expression must contain a comparison operator (==, !=, >, <, >=, <=) or .Contains()' };
    parseFormula(trimmed); // will throw if completely invalid syntax
    return { valid: true };
  } catch (e) {
    return { valid: false, error: String(e) };
  }
}
