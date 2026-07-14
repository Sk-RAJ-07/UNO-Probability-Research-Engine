/**
 * UNO Probability Research Engine
 * Main Application Component
 */

import React, { useState, useCallback, useRef, useMemo } from 'react';
import { v4 as uuid } from 'uuid';
import type {
  DeckConfig, GameConfig, Condition, SimulationConfig,
  ProbabilityResult, Experiment, SimulationProgress,
} from '@/types';
import { createStandardDeck } from '@/engine/deckEngine';
import { formatOdds, formatScientific, wilsonConfidenceInterval } from '@/engine/mathUtils';
import { tryExactComputation, isExactFeasible } from '@/engine/probabilityEngine';
import { runSimulation } from '@/engine/simulationEngine';
import { generateSeed } from '@/engine/shuffleEngine';
import { useLocalStorage } from '@/hooks/useLocalStorage';

import { DeckEditor } from '@/components/DeckEditor';
import { PlayerConfiguration } from '@/components/PlayerConfig';
import { ScenarioBuilder } from '@/components/ScenarioBuilder';
import { FormulaEditor } from '@/components/FormulaEditor';
import { SimulationPanel } from '@/components/SimulationPanel';
import { ProgressDisplay } from '@/components/ProgressDisplay';
import { ResultsDisplay } from '@/components/ResultsDisplay';
import { Visualization } from '@/components/Visualization';
import { ExperimentHistory } from '@/components/ExperimentHistory';

type Tab = 'deck' | 'players' | 'scenario' | 'simulation' | 'history';
type QueryMode = 'builder' | 'formula';

function createDefaultGameConfig(deck: DeckConfig): GameConfig {
  return {
    deckConfig: deck,
    players: [
      { id: uuid(), name: 'Player 1', assignedCards: [], handSize: 7, locked: false },
      { id: uuid(), name: 'Player 2', assignedCards: [], handSize: 7, locked: false },
      { id: uuid(), name: 'Player 3', assignedCards: [], handSize: 7, locked: false },
      { id: uuid(), name: 'Player 4', assignedCards: [], handSize: 7, locked: false },
    ],
    cardsPerPlayer: 7,
    dealerPosition: 0,
    startingPlayer: 1,
    direction: 'clockwise',
    remainingBecomeDrawPile: true,
    drawPileCards: [],
    discardPileCards: [],
    drawPileLocked: false,
    discardPileLocked: false,
  };
}

function createDefaultSimConfig(): SimulationConfig {
  return {
    mode: 'auto',
    monteCarloIterations: 100_000,
    shuffle: { mode: 'true-random', seed: generateSeed() },
  };
}

const App: React.FC = () => {
  // State
  const [activeTab, setActiveTab] = useState<Tab>('scenario');
  const [queryMode, setQueryMode] = useState<QueryMode>('builder');
  const [deck, setDeck] = useState<DeckConfig>(() => createStandardDeck());
  const [gameConfig, setGameConfig] = useState<GameConfig>(() => createDefaultGameConfig(deck));
  const [conditions, setConditions] = useState<Condition[]>([]);
  const [formulaExpression, setFormulaExpression] = useState('');
  const [simConfig, setSimConfig] = useState<SimulationConfig>(createDefaultSimConfig);
  const [result, setResult] = useState<ProbabilityResult | null>(null);
  const [progress, setProgress] = useState<SimulationProgress>({
    running: false, completed: 0, total: 0, matches: 0,
    currentProbability: 0, estimatedTimeRemainingMs: 0,
    speedPerSecond: 0, convergenceData: [],
  });
  const [experiments, setExperiments] = useLocalStorage<Experiment[]>('uno-experiments', []);
  const [experimentName, setExperimentName] = useState('');

  const cancelRef = useRef(false);

  // Keep gameConfig in sync with deck changes
  const handleDeckChange = useCallback((newDeck: DeckConfig) => {
    setDeck(newDeck);
    setGameConfig(prev => ({ ...prev, deckConfig: newDeck }));
  }, []);

  // Helper to save experiment
  const doSaveExperiment = useCallback((
    prob: ProbabilityResult,
    gc: GameConfig,
    conds: Condition[],
    sc: SimulationConfig,
    name: string,
    formula?: string,
  ) => {
    const expName = name.trim() || `Experiment ${new Date().toLocaleTimeString()}`;
    const exp: Experiment = {
      id: uuid(),
      timestamp: new Date().toISOString(),
      name: expName,
      gameConfig: gc,
      simulationConfig: sc,
      conditions: conds,
      formulaExpression: formula,
      result: prob,
    };
    setExperiments(prev => [exp, ...prev]);
  }, [setExperiments]);

  // Computation handler
  const handleRun = useCallback(() => {
    cancelRef.current = false;
    setResult(null);
    const startTime = Date.now();

    const currentGameConfig = { ...gameConfig, deckConfig: deck };
    const activeConditions = queryMode === 'builder' ? conditions : [];
    const activeFormula = queryMode === 'formula' ? formulaExpression : undefined;
    const currentExpName = experimentName;
    const currentSimConfig = simConfig;

    // Check if exact computation is possible
    if (currentSimConfig.mode !== 'montecarlo' && queryMode === 'builder' && activeConditions.length > 0) {
      if (isExactFeasible(activeConditions, currentGameConfig)) {
        const singleCond = activeConditions[0].type === 'group'
          ? activeConditions[0].children?.[0]
          : activeConditions[0];
        if (singleCond) {
          const exactResult = tryExactComputation(singleCond, currentGameConfig);
          if (exactResult.feasible && exactResult.probability !== undefined) {
            const p = exactResult.probability;
            const computationTime = Date.now() - startTime;
            const prob: ProbabilityResult = {
              probability: p,
              percentage: (p * 100).toFixed(6) + '%',
              decimal: p.toFixed(12),
              scientific: formatScientific(p),
              oddsRatio: formatOdds(p),
              method: 'exact',
              explanation: exactResult.explanation,
              computationTimeMs: computationTime,
            };
            setResult(prob);
            doSaveExperiment(prob, currentGameConfig, activeConditions, currentSimConfig, currentExpName, activeFormula);
            return;
          }
        }
      }
    }

    // Force exact mode but can't compute
    if (currentSimConfig.mode === 'exact') {
      setResult({
        probability: 0,
        percentage: '—',
        decimal: '—',
        scientific: '—',
        oddsRatio: '—',
        method: 'exact',
        explanation: 'Exact computation is not feasible for this query. The condition is too complex for combinatorial analysis. Please use Auto or Monte Carlo mode.',
        computationTimeMs: Date.now() - startTime,
      });
      return;
    }

    // Monte Carlo simulation
    const seed = currentSimConfig.shuffle.mode === 'seeded' ? currentSimConfig.shuffle.seed : undefined;

    setProgress({
      running: true, completed: 0, total: currentSimConfig.monteCarloIterations,
      matches: 0, currentProbability: 0, estimatedTimeRemainingMs: 0,
      speedPerSecond: 0, convergenceData: [],
    });

    // Use setTimeout to let the UI update before starting
    setTimeout(() => {
      runSimulation({
        gameConfig: currentGameConfig,
        conditions: activeConditions,
        formulaExpression: activeFormula,
        iterations: currentSimConfig.monteCarloIterations,
        seed,
        shouldCancel: () => cancelRef.current,
        onProgress: (prog) => {
          setProgress(prog);
        },
        onComplete: (prog) => {
          setProgress(prog);
          const computationTime = Date.now() - startTime;
          const p = prog.currentProbability;
          const ci = wilsonConfidenceInterval(prog.matches, prog.completed);

          const exactWasChecked = currentSimConfig.mode === 'auto';
          let explanation = `This probability was estimated using Monte Carlo simulation with ${prog.completed.toLocaleString()} iterations.`;
          if (exactWasChecked) {
            explanation += ' Exact computation was attempted first but determined to be infeasible for this query.';
          }
          explanation += ` ${prog.matches.toLocaleString()} matches found out of ${prog.completed.toLocaleString()} trials.`;

          const prob: ProbabilityResult = {
            probability: p,
            percentage: (p * 100).toFixed(6) + '%',
            decimal: p.toFixed(12),
            scientific: formatScientific(p),
            oddsRatio: formatOdds(p),
            method: 'montecarlo',
            explanation,
            simulationsRun: prog.completed,
            matchesFound: prog.matches,
            confidenceInterval: ci,
            convergenceData: prog.convergenceData,
            computationTimeMs: computationTime,
          };
          setResult(prob);
          doSaveExperiment(prob, currentGameConfig, activeConditions, currentSimConfig, currentExpName, activeFormula);
        },
      });
    }, 50);
  }, [gameConfig, deck, conditions, formulaExpression, simConfig, queryMode, experimentName, doSaveExperiment]);

  const handleCancel = useCallback(() => {
    cancelRef.current = true;
  }, []);

  const handleRerun = useCallback((exp: Experiment) => {
    setDeck(exp.gameConfig.deckConfig);
    setGameConfig(exp.gameConfig);
    setConditions(exp.conditions);
    setFormulaExpression(exp.formulaExpression || '');
    setSimConfig(exp.simulationConfig);
    setQueryMode(exp.formulaExpression ? 'formula' : 'builder');
    setActiveTab('scenario');
  }, []);

  // Deck summary for header
  const deckInfo = useMemo(() => {
    return `${deck.cards.length} cards, ${gameConfig.players.length} players, ${gameConfig.cardsPerPlayer} cards/player`;
  }, [deck.cards.length, gameConfig.players.length, gameConfig.cardsPerPlayer]);

  const TABS: { key: Tab; label: string }[] = [
    { key: 'scenario', label: 'Scenario' },
    { key: 'deck', label: 'Deck' },
    { key: 'players', label: 'Players' },
    { key: 'simulation', label: 'Simulation' },
    { key: 'history', label: `History (${experiments.length})` },
  ];

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900 tracking-tight">UNO Probability Research Engine</h1>
            <p className="text-xs text-gray-400">{deckInfo}</p>
          </div>
          <div className="text-xs text-gray-400">
            Mathematical & Statistical Research Tool
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-4">
        <div className="grid grid-cols-12 gap-4">
          {/* Left panel: Configuration */}
          <div className="col-span-12 lg:col-span-7">
            {/* Tabs */}
            <div className="flex border-b border-gray-200 mb-4 gap-0">
              {TABS.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-4 py-2 text-sm transition-colors ${
                    activeTab === tab.key
                      ? 'border-b-2 border-gray-900 text-gray-900 font-medium -mb-px'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              {activeTab === 'deck' && (
                <DeckEditor deck={deck} onChange={handleDeckChange} />
              )}

              {activeTab === 'players' && (
                <PlayerConfiguration config={gameConfig} onChange={setGameConfig} />
              )}

              {activeTab === 'scenario' && (
                <div className="space-y-4">
                  {/* Query Mode Toggle */}
                  <div className="flex gap-2 border-b border-gray-100 pb-3">
                    <button onClick={() => setQueryMode('builder')}
                      className={`px-3 py-1.5 text-xs rounded ${queryMode === 'builder' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                      Rule Builder
                    </button>
                    <button onClick={() => setQueryMode('formula')}
                      className={`px-3 py-1.5 text-xs rounded ${queryMode === 'formula' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                      Formula Mode
                    </button>
                  </div>

                  {queryMode === 'builder' ? (
                    <ScenarioBuilder
                      conditions={conditions}
                      onChange={setConditions}
                      gameConfig={gameConfig}
                    />
                  ) : (
                    <FormulaEditor
                      expression={formulaExpression}
                      onChange={setFormulaExpression}
                    />
                  )}
                </div>
              )}

              {activeTab === 'simulation' && (
                <SimulationPanel
                  config={simConfig}
                  onChange={setSimConfig}
                  onRun={handleRun}
                  onCancel={handleCancel}
                  isRunning={progress.running}
                />
              )}

              {activeTab === 'history' && (
                <ExperimentHistory
                  experiments={experiments}
                  onRerun={handleRerun}
                  onDelete={id => setExperiments(prev => prev.filter(e => e.id !== id))}
                  onClear={() => setExperiments([])}
                />
              )}
            </div>
          </div>

          {/* Right panel: Run + Results */}
          <div className="col-span-12 lg:col-span-5 space-y-4">
            {/* Quick Run */}
            <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
              <h3 className="text-sm font-semibold">Run Computation</h3>
              <div>
                <label className="text-xs text-gray-500 block mb-1">Experiment Name</label>
                <input
                  type="text"
                  value={experimentName}
                  onChange={e => setExperimentName(e.target.value)}
                  placeholder="e.g. Red card probability"
                  className="w-full text-sm border border-gray-300 rounded px-2 py-1.5"
                />
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span>Mode: <strong className="text-gray-700">{simConfig.mode}</strong></span>
                <span>•</span>
                <span>Iterations: <strong className="text-gray-700">{simConfig.monteCarloIterations.toLocaleString()}</strong></span>
              </div>
              {progress.running ? (
                <button onClick={handleCancel}
                  className="w-full py-2 text-sm bg-red-600 text-white rounded hover:bg-red-700 font-medium">
                  ■ Cancel
                </button>
              ) : (
                <button onClick={handleRun}
                  className="w-full py-2 text-sm bg-gray-900 text-white rounded hover:bg-gray-800 font-medium">
                  ▶ Run
                </button>
              )}
            </div>

            {/* Progress */}
            <ProgressDisplay progress={progress} />

            {/* Results */}
            {result && (
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <ResultsDisplay result={result} />
              </div>
            )}

            {/* Charts */}
            {result && (result.convergenceData?.length || result.frequencyData?.length) ? (
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h3 className="text-sm font-semibold mb-3">Visualization</h3>
                <Visualization result={result} />
              </div>
            ) : null}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 mt-8 py-3 text-center text-xs text-gray-400">
        UNO Probability Research Engine — Mathematical & Statistical Analysis Tool
      </footer>
    </div>
  );
};

export default App;
