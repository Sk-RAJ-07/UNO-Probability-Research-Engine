/**
 * Experiment History - View, rerun, and export past experiments
 */

import React, { useState } from 'react';
import type { Experiment, ExportFormat } from '@/types';
import { exportExperiment, exportAllExperiments } from '@/engine/exportEngine';

interface Props {
  experiments: Experiment[];
  onRerun: (experiment: Experiment) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
}

export const ExperimentHistory: React.FC<Props> = ({ experiments, onRerun, onDelete, onClear }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (experiments.length === 0) {
    return (
      <div className="text-xs text-gray-400 italic text-center py-8">
        No experiments recorded yet. Run a computation to save it here.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500">{experiments.length} experiment{experiments.length !== 1 ? 's' : ''}</span>
        <div className="flex gap-2">
          <button onClick={() => exportAllExperiments(experiments)}
            className="text-xs text-blue-600 hover:underline">Export All (JSON)</button>
          <button onClick={onClear}
            className="text-xs text-red-500 hover:underline">Clear All</button>
        </div>
      </div>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {experiments.map(exp => (
          <div key={exp.id} className="border border-gray-200 rounded text-xs">
            <div
              className="flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-gray-50"
              onClick={() => setExpandedId(expandedId === exp.id ? null : exp.id)}
            >
              <div className="flex items-center gap-2">
                <span className="text-gray-400">{expandedId === exp.id ? '▼' : '▶'}</span>
                <span className="font-medium">{exp.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-gray-600">{exp.result.percentage}</span>
                <span className={`px-1.5 py-0.5 rounded ${exp.result.method === 'exact' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                  {exp.result.method}
                </span>
                <span className="text-gray-400">{new Date(exp.timestamp).toLocaleDateString()}</span>
              </div>
            </div>

            {expandedId === exp.id && (
              <div className="border-t border-gray-100 px-3 py-2 space-y-2 bg-gray-50">
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                  <span className="text-gray-500">Decimal:</span>
                  <span className="font-mono">{exp.result.decimal}</span>
                  <span className="text-gray-500">Scientific:</span>
                  <span className="font-mono">{exp.result.scientific}</span>
                  <span className="text-gray-500">Odds:</span>
                  <span className="font-mono">{exp.result.oddsRatio}</span>
                  <span className="text-gray-500">Deck:</span>
                  <span>{exp.gameConfig.deckConfig.name} ({exp.gameConfig.deckConfig.cards.length} cards)</span>
                  <span className="text-gray-500">Players:</span>
                  <span>{exp.gameConfig.players.length}</span>
                  <span className="text-gray-500">Cards/Player:</span>
                  <span>{exp.gameConfig.cardsPerPlayer}</span>
                  {exp.result.simulationsRun && (
                    <>
                      <span className="text-gray-500">Simulations:</span>
                      <span className="font-mono">{exp.result.simulationsRun.toLocaleString()}</span>
                    </>
                  )}
                  <span className="text-gray-500">Time:</span>
                  <span className="font-mono">{exp.result.computationTimeMs}ms</span>
                </div>
                {exp.formulaExpression && (
                  <div>
                    <span className="text-gray-500">Formula: </span>
                    <span className="font-mono">{exp.formulaExpression}</span>
                  </div>
                )}
                <div className="text-gray-600">{exp.result.explanation}</div>

                <div className="flex gap-2 pt-1">
                  <button onClick={() => onRerun(exp)} className="px-2 py-1 bg-gray-800 text-white rounded hover:bg-gray-700">
                    Rerun
                  </button>
                  {(['json', 'csv', 'txt', 'pdf'] as ExportFormat[]).map(fmt => (
                    <button key={fmt} onClick={() => exportExperiment(exp, fmt)}
                      className="px-2 py-1 border border-gray-300 rounded hover:bg-gray-100 uppercase">
                      {fmt}
                    </button>
                  ))}
                  <button onClick={() => onDelete(exp.id)} className="px-2 py-1 text-red-500 border border-red-200 rounded hover:bg-red-50 ml-auto">
                    Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
