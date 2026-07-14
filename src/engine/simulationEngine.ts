/**
 * Monte Carlo Simulation Engine
 * Runs simulations in batches to avoid blocking the main thread
 * Reports progress via callbacks
 */

import type { UnoCard, GameConfig, Condition, SimulationProgress } from '@/types';
import { evaluateCondition, type GameState } from './ruleEvaluator';
import { parseFormula } from './formulaParser';
import { mulberry32, hashSeed, fisherYatesShuffle } from './shuffleEngine';
import { wilsonConfidenceInterval } from './mathUtils';

const BATCH_SIZE = 5000; // Process this many per batch for smooth progress
const CONVERGENCE_SAMPLE_RATE = 10000; // Record convergence every N iterations

export interface SimulationOptions {
  gameConfig: GameConfig;
  conditions: Condition[];
  formulaExpression?: string;
  iterations: number;
  seed?: string;
  onProgress: (progress: SimulationProgress) => void;
  onComplete: (progress: SimulationProgress) => void;
  shouldCancel: () => boolean;
}

/**
 * Deal cards from a shuffled deck to players and piles
 * Respects locked/assigned cards
 */
function dealCards(
  shuffledDeck: UnoCard[],
  gameConfig: GameConfig
): GameState {
  const hands: UnoCard[][] = [];
  const deckCopy = [...shuffledDeck];

  // First, assign locked cards to players
  for (let i = 0; i < gameConfig.players.length; i++) {
    const player = gameConfig.players[i];
    if (player.locked && player.assignedCards.length > 0) {
      hands.push([...player.assignedCards]);
    } else if (player.assignedCards.length > 0 && !player.locked) {
      // Partially assigned - start with assigned, fill from deck
      hands.push([...player.assignedCards]);
    } else {
      hands.push([]);
    }
  }

  // Remove assigned cards from available deck
  const usedIds = new Set<string>();
  for (const player of gameConfig.players) {
    for (const card of player.assignedCards) {
      usedIds.add(card.id);
    }
  }
  for (const card of gameConfig.drawPileCards) {
    usedIds.add(card.id);
  }
  for (const card of gameConfig.discardPileCards) {
    usedIds.add(card.id);
  }

  const availableCards = deckCopy.filter(c => !usedIds.has(c.id));

  // Deal from available cards starting from dealer position
  let cardIdx = 0;
  const startIdx = gameConfig.dealerPosition;
  const numPlayers = gameConfig.players.length;
  const dir = gameConfig.direction === 'clockwise' ? 1 : -1;

  for (let round = 0; round < gameConfig.cardsPerPlayer; round++) {
    for (let p = 0; p < numPlayers; p++) {
      const playerIdx = ((startIdx + dir * (p + 1)) % numPlayers + numPlayers) % numPlayers;
      const currentHandSize = hands[playerIdx].length;
      const neededCards = gameConfig.cardsPerPlayer;
      if (currentHandSize < neededCards && cardIdx < availableCards.length) {
        hands[playerIdx].push(availableCards[cardIdx]);
        cardIdx++;
      }
    }
  }

  // Remaining cards form draw pile (unless manually set)
  let drawPile: UnoCard[];
  if (gameConfig.drawPileLocked && gameConfig.drawPileCards.length > 0) {
    drawPile = [...gameConfig.drawPileCards];
  } else if (gameConfig.remainingBecomeDrawPile) {
    drawPile = [...gameConfig.drawPileCards, ...availableCards.slice(cardIdx)];
  } else {
    drawPile = availableCards.slice(cardIdx);
  }

  // Discard pile
  let discardPile: UnoCard[];
  if (gameConfig.discardPileLocked && gameConfig.discardPileCards.length > 0) {
    discardPile = [...gameConfig.discardPileCards];
  } else if (drawPile.length > 0 && !gameConfig.drawPileLocked) {
    // Top card of draw pile goes to discard as opening card
    discardPile = [...gameConfig.discardPileCards, drawPile.shift()!];
  } else {
    discardPile = [...gameConfig.discardPileCards];
  }

  return { hands, drawPile, discardPile };
}

/**
 * Run Monte Carlo simulation
 */
export function runSimulation(options: SimulationOptions): void {
  const { gameConfig, conditions, formulaExpression, iterations, seed, onProgress, onComplete, shouldCancel } = options;

  // Build evaluator
  let evaluate: (state: GameState) => boolean;

  if (formulaExpression && formulaExpression.trim()) {
    const parsed = parseFormula(formulaExpression);
    evaluate = (state) => parsed.evaluate(state);
  } else if (conditions.length > 0) {
    // Wrap all conditions in an AND group
    const rootCondition: Condition = conditions.length === 1
      ? conditions[0]
      : { id: 'root', type: 'group', operator: 'AND', children: conditions };
    evaluate = (state) => evaluateCondition(rootCondition, state);
  } else {
    evaluate = () => true;
  }

  // Get the full deck
  const fullDeck = [...gameConfig.deckConfig.cards];

  // Create RNG
  const rng = seed
    ? mulberry32(hashSeed(seed))
    : () => Math.random();

  // Run in batches using setTimeout for non-blocking
  let completed = 0;
  let matches = 0;
  const convergenceData: { iteration: number; probability: number }[] = [];
  const startTime = Date.now();

  function processBatch() {
    if (shouldCancel()) {
      const elapsed = Date.now() - startTime;
      onComplete({
        running: false, completed, total: iterations, matches,
        currentProbability: completed > 0 ? matches / completed : 0,
        estimatedTimeRemainingMs: 0,
        speedPerSecond: completed / (elapsed / 1000),
        convergenceData,
      });
      return;
    }

    const batchEnd = Math.min(completed + BATCH_SIZE, iterations);

    for (let i = completed; i < batchEnd; i++) {
      // Shuffle the full deck
      const shuffled = fisherYatesShuffle([...fullDeck], rng);

      // Deal and evaluate
      const state = dealCards(shuffled, gameConfig);
      if (evaluate(state)) {
        matches++;
      }

      // Record convergence periodically
      if ((i + 1) % CONVERGENCE_SAMPLE_RATE === 0 || i === iterations - 1) {
        convergenceData.push({
          iteration: i + 1,
          probability: matches / (i + 1),
        });
      }
    }

    completed = batchEnd;
    const elapsed = Date.now() - startTime;
    const speed = completed / (elapsed / 1000);
    const remaining = iterations - completed;
    const estimatedRemainingMs = speed > 0 ? (remaining / speed) * 1000 : 0;

    const progress: SimulationProgress = {
      running: completed < iterations,
      completed,
      total: iterations,
      matches,
      currentProbability: completed > 0 ? matches / completed : 0,
      estimatedTimeRemainingMs: estimatedRemainingMs,
      speedPerSecond: speed,
      convergenceData: [...convergenceData],
    };

    onProgress(progress);

    if (completed < iterations) {
      setTimeout(processBatch, 0);
    } else {
      onComplete({ ...progress, running: false });
    }
  }

  processBatch();
}

/** Build the final probability result from simulation progress */
export function buildResult(progress: SimulationProgress) {
  const p = progress.currentProbability;
  const ci = wilsonConfidenceInterval(progress.matches, progress.completed);

  return {
    probability: p,
    matches: progress.matches,
    completed: progress.completed,
    confidenceInterval: ci,
    convergenceData: progress.convergenceData,
  };
}
