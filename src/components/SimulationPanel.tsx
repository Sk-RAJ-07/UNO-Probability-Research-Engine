/**
 * Simulation Panel - Configure and run simulations
 */

import React, { useState } from 'react';
import type { SimulationConfig, ComputationMode, ShuffleConfig } from '@/types';
import { generateSeed } from '@/engine/shuffleEngine';

interface Props {
  config: SimulationConfig;
  onChange: (config: SimulationConfig) => void;
  onRun: () => void;
  onCancel: () => void;
  isRunning: boolean;
}

const PRESETS = [
  { label: '1K', value: 1_000 },
  { label: '10K', value: 10_000 },
  { label: '100K', value: 100_000 },
  { label: '1M', value: 1_000_000 },
  { label: '10M', value: 10_000_000 },
  { label: '100M', value: 100_000_000 },
];

export const SimulationPanel: React.FC<Props> = ({ config, onChange, onRun, onCancel, isRunning }) => {
  const [customIterations, setCustomIterations] = useState('');

  const updateShuffle = (updates: Partial<ShuffleConfig>) => {
    onChange({ ...config, shuffle: { ...config.shuffle, ...updates } });
  };

  const handleCustomIterations = () => {
    const val = parseInt(customIterations.replace(/,/g, ''), 10);
    if (!isNaN(val) && val > 0) {
      onChange({ ...config, monteCarloIterations: val });
    }
  };

  return (
    <div className="space-y-4">
      {/* Computation Mode */}
      <div>
        <label className="text-xs text-gray-500 block mb-1">Computation Mode</label>
        <div className="flex gap-2">
          {(['auto', 'exact', 'montecarlo'] as ComputationMode[]).map(mode => (
            <button key={mode} onClick={() => onChange({ ...config, mode })}
              className={`px-3 py-1.5 text-xs rounded border ${config.mode === mode ? 'bg-gray-800 text-white border-gray-800' : 'border-gray-300 hover:bg-gray-100'}`}>
              {mode === 'auto' ? 'Auto' : mode === 'exact' ? 'Exact' : 'Monte Carlo'}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-1">
          {config.mode === 'auto' && 'Automatically chooses exact computation when feasible, otherwise Monte Carlo.'}
          {config.mode === 'exact' && 'Forces exact combinatorial computation. May fail for complex queries.'}
          {config.mode === 'montecarlo' && 'Forces Monte Carlo simulation regardless of query complexity.'}
        </p>
      </div>

      {/* Iterations */}
      <div>
        <label className="text-xs text-gray-500 block mb-1">
          Monte Carlo Iterations: <span className="font-mono font-medium text-gray-700">{config.monteCarloIterations.toLocaleString()}</span>
        </label>
        <div className="flex gap-1 flex-wrap">
          {PRESETS.map(p => (
            <button key={p.value} onClick={() => onChange({ ...config, monteCarloIterations: p.value })}
              className={`px-2 py-1 text-xs rounded border ${config.monteCarloIterations === p.value ? 'bg-gray-800 text-white border-gray-800' : 'border-gray-300 hover:bg-gray-100'}`}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex gap-1 mt-1">
          <input
            type="text"
            value={customIterations}
            onChange={e => setCustomIterations(e.target.value)}
            placeholder="Custom (e.g. 500000)"
            className="text-xs border border-gray-300 rounded px-2 py-1 w-40"
          />
          <button onClick={handleCustomIterations} className="text-xs border border-gray-300 rounded px-2 py-1 hover:bg-gray-100">
            Set
          </button>
        </div>
      </div>

      {/* Shuffle Config */}
      <div>
        <label className="text-xs text-gray-500 block mb-1">Randomization</label>
        <div className="flex gap-2 mb-2">
          <button onClick={() => updateShuffle({ mode: 'true-random' })}
            className={`px-3 py-1.5 text-xs rounded border ${config.shuffle.mode === 'true-random' ? 'bg-gray-800 text-white border-gray-800' : 'border-gray-300 hover:bg-gray-100'}`}>
            True Random
          </button>
          <button onClick={() => updateShuffle({ mode: 'seeded' })}
            className={`px-3 py-1.5 text-xs rounded border ${config.shuffle.mode === 'seeded' ? 'bg-gray-800 text-white border-gray-800' : 'border-gray-300 hover:bg-gray-100'}`}>
            Seeded (Repeatable)
          </button>
        </div>
        {config.shuffle.mode === 'seeded' && (
          <div className="flex gap-1 items-center">
            <input
              type="text"
              value={config.shuffle.seed}
              onChange={e => updateShuffle({ seed: e.target.value })}
              className="text-xs mono border border-gray-300 rounded px-2 py-1 w-40"
              placeholder="Seed value"
            />
            <button onClick={() => updateShuffle({ seed: generateSeed() })}
              className="text-xs border border-gray-300 rounded px-2 py-1 hover:bg-gray-100">
              Random Seed
            </button>
          </div>
        )}
      </div>

      {/* Run Button */}
      <div className="pt-2">
        {isRunning ? (
          <button onClick={onCancel}
            className="w-full py-2.5 text-sm bg-red-600 text-white rounded hover:bg-red-700 font-medium">
            ■ Cancel Simulation
          </button>
        ) : (
          <button onClick={onRun}
            className="w-full py-2.5 text-sm bg-gray-900 text-white rounded hover:bg-gray-800 font-medium">
            ▶ Run Computation
          </button>
        )}
      </div>
    </div>
  );
};
