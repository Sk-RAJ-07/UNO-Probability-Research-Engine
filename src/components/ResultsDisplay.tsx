/**
 * Results Display - Shows probability results in all formats
 */

import React from 'react';
import type { ProbabilityResult } from '@/types';

interface Props {
  result: ProbabilityResult | null;
}

export const ResultsDisplay: React.FC<Props> = ({ result }) => {
  if (!result) return null;

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold border-b border-gray-200 pb-2">Results</h3>

      {/* Main probability display */}
      <div className="bg-gray-900 text-white rounded p-4 text-center">
        <div className="text-3xl font-mono font-bold">
          {result.percentage}
        </div>
        <div className="text-sm text-gray-400 mt-1">Probability</div>
      </div>

      {/* All formats */}
      <div className="grid grid-cols-1 gap-2">
        <div className="flex justify-between items-center text-sm border-b border-gray-100 pb-1">
          <span className="text-gray-500">Decimal</span>
          <span className="font-mono">{result.decimal}</span>
        </div>
        <div className="flex justify-between items-center text-sm border-b border-gray-100 pb-1">
          <span className="text-gray-500">Percentage</span>
          <span className="font-mono">{result.percentage}</span>
        </div>
        <div className="flex justify-between items-center text-sm border-b border-gray-100 pb-1">
          <span className="text-gray-500">Scientific</span>
          <span className="font-mono">{result.scientific}</span>
        </div>
        <div className="flex justify-between items-center text-sm border-b border-gray-100 pb-1">
          <span className="text-gray-500">Odds</span>
          <span className="font-mono">{result.oddsRatio}</span>
        </div>
        {result.confidenceInterval && (
          <div className="flex justify-between items-center text-sm border-b border-gray-100 pb-1">
            <span className="text-gray-500">95% CI</span>
            <span className="font-mono text-xs">
              [{result.confidenceInterval[0].toFixed(8)}, {result.confidenceInterval[1].toFixed(8)}]
            </span>
          </div>
        )}
        {result.simulationsRun !== undefined && (
          <div className="flex justify-between items-center text-sm border-b border-gray-100 pb-1">
            <span className="text-gray-500">Simulations</span>
            <span className="font-mono">{result.simulationsRun.toLocaleString()}</span>
          </div>
        )}
        {result.matchesFound !== undefined && (
          <div className="flex justify-between items-center text-sm border-b border-gray-100 pb-1">
            <span className="text-gray-500">Matches</span>
            <span className="font-mono">{result.matchesFound.toLocaleString()}</span>
          </div>
        )}
        <div className="flex justify-between items-center text-sm border-b border-gray-100 pb-1">
          <span className="text-gray-500">Method</span>
          <span className={`text-xs px-2 py-0.5 rounded ${result.method === 'exact' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
            {result.method === 'exact' ? 'Exact Computation' : 'Monte Carlo Simulation'}
          </span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-500">Time</span>
          <span className="font-mono">{result.computationTimeMs.toLocaleString()}ms</span>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-gray-50 border border-gray-200 rounded p-3">
        <h4 className="text-xs font-medium text-gray-600 mb-1">Explanation</h4>
        <p className="text-xs text-gray-700 leading-relaxed">{result.explanation}</p>
      </div>
    </div>
  );
};
