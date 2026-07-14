/**
 * UNO Probability Research Engine - Core Type Definitions
 */

// ============================================================
// Card Types
// ============================================================

export type CardColor = 'Red' | 'Blue' | 'Green' | 'Yellow' | 'Wild';

export type CardType = 'Number' | 'Skip' | 'Reverse' | 'DrawTwo' | 'Wild' | 'WildDrawFour';

export interface UnoCard {
  id: string;
  color: CardColor;
  type: CardType;
  value: number | null; // 0-9 for number cards, null for action/wild
  label: string;
}

// ============================================================
// Deck Types
// ============================================================

export interface DeckConfig {
  id: string;
  name: string;
  cards: UnoCard[];
  isCustom: boolean;
}

// ============================================================
// Player Types
// ============================================================

export interface PlayerConfig {
  id: string;
  name: string;
  assignedCards: UnoCard[]; // manually assigned cards
  handSize: number; // how many cards dealt
  locked: boolean; // if true, assigned cards are fixed
}

// ============================================================
// Game Configuration
// ============================================================

export type Direction = 'clockwise' | 'counterclockwise';

export interface GameConfig {
  deckConfig: DeckConfig;
  players: PlayerConfig[];
  cardsPerPlayer: number;
  dealerPosition: number;
  startingPlayer: number;
  direction: Direction;
  remainingBecomeDrawPile: boolean;
  drawPileCards: UnoCard[]; // manually assigned draw pile cards
  discardPileCards: UnoCard[]; // manually assigned discard pile cards
  drawPileLocked: boolean;
  discardPileLocked: boolean;
}

// ============================================================
// Shuffle / Randomization
// ============================================================

export interface ShuffleConfig {
  mode: 'true-random' | 'seeded';
  seed: string;
}

// ============================================================
// Scenario / Rule Builder Types
// ============================================================

export type LogicalOperator = 'AND' | 'OR' | 'NOT';

export type ComparisonOperator = '==' | '!=' | '>' | '<' | '>=' | '<=';

export type TargetLocation =
  | 'player'
  | 'drawPile'
  | 'discardPile'
  | 'topCard'
  | 'bottomCard'
  | 'anyPlayer'
  | 'everyPlayer';

export type PropertySelector =
  | 'cardCount'
  | 'colorCount'
  | 'typeCount'
  | 'valueCount'
  | 'specificCard'
  | 'hasCard'
  | 'cardAtPosition'
  | 'uniqueCount'
  | 'identicalHands';

export interface Condition {
  id: string;
  type: 'simple' | 'group';
  // Simple condition fields
  target?: TargetLocation;
  playerIndex?: number;
  property?: PropertySelector;
  filterColor?: CardColor | 'any';
  filterType?: CardType | 'any';
  filterValue?: number | null;
  comparison?: ComparisonOperator;
  comparisonValue?: number;
  // Group condition fields
  operator?: LogicalOperator;
  children?: Condition[];
}

// ============================================================
// Formula Mode
// ============================================================

export interface FormulaQuery {
  expression: string;
}

// ============================================================
// Computation Mode
// ============================================================

export type ComputationMode = 'auto' | 'exact' | 'montecarlo';

// ============================================================
// Simulation Configuration
// ============================================================

export interface SimulationConfig {
  mode: ComputationMode;
  monteCarloIterations: number;
  shuffle: ShuffleConfig;
}

// ============================================================
// Results
// ============================================================

export interface ProbabilityResult {
  probability: number;
  percentage: string;
  decimal: string;
  scientific: string;
  oddsRatio: string;
  method: 'exact' | 'montecarlo';
  explanation: string;
  simulationsRun?: number;
  matchesFound?: number;
  confidenceInterval?: [number, number];
  convergenceData?: { iteration: number; probability: number }[];
  frequencyData?: { bucket: string; count: number }[];
  computationTimeMs: number;
}

// ============================================================
// Experiment History
// ============================================================

export interface Experiment {
  id: string;
  timestamp: string;
  name: string;
  gameConfig: GameConfig;
  simulationConfig: SimulationConfig;
  conditions: Condition[];
  formulaExpression?: string;
  result: ProbabilityResult;
}

// ============================================================
// Simulation Progress
// ============================================================

export interface SimulationProgress {
  running: boolean;
  completed: number;
  total: number;
  matches: number;
  currentProbability: number;
  estimatedTimeRemainingMs: number;
  speedPerSecond: number;
  convergenceData: { iteration: number; probability: number }[];
}

// ============================================================
// Export Format
// ============================================================

export type ExportFormat = 'json' | 'csv' | 'txt' | 'pdf';
