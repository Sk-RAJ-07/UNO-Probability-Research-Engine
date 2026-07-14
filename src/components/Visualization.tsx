/**
 * Visualization - Minimal charts for results
 */

import React from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar,
} from 'recharts';
import type { ProbabilityResult } from '@/types';

interface Props {
  result: ProbabilityResult | null;
}

export const Visualization: React.FC<Props> = ({ result }) => {
  if (!result) return null;

  const hasConvergence = result.convergenceData && result.convergenceData.length > 1;
  const hasFrequency = result.frequencyData && result.frequencyData.length > 0;

  if (!hasConvergence && !hasFrequency) {
    return (
      <div className="text-xs text-gray-400 italic text-center py-4">
        Charts available for Monte Carlo simulations with sufficient data points.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Convergence Chart */}
      {hasConvergence && (
        <div>
          <h4 className="text-xs font-medium text-gray-600 mb-2">Probability Convergence</h4>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={result.convergenceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="iteration"
                  tickFormatter={v => {
                    if (v >= 1e6) return `${(v / 1e6).toFixed(0)}M`;
                    if (v >= 1e3) return `${(v / 1e3).toFixed(0)}K`;
                    return v;
                  }}
                  tick={{ fontSize: 10 }}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tickFormatter={v => (v * 100).toFixed(2) + '%'}
                  tick={{ fontSize: 10 }}
                  width={60}
                />
                <Tooltip
                  formatter={(value) => [(Number(value) * 100).toFixed(6) + '%', 'Probability']}
                  labelFormatter={v => `Iteration: ${Number(v).toLocaleString()}`}
                  contentStyle={{ fontSize: 11 }}
                />
                <Line type="monotone" dataKey="probability" stroke="#374151" dot={false} strokeWidth={1.5} />
                {/* Reference line for final probability */}
                <Line
                  type="monotone"
                  dataKey={() => result.probability}
                  stroke="#9ca3af"
                  strokeDasharray="4 4"
                  dot={false}
                  strokeWidth={1}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Frequency Distribution */}
      {hasFrequency && (
        <div>
          <h4 className="text-xs font-medium text-gray-600 mb-2">Frequency Distribution</h4>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={result.frequencyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="bucket" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ fontSize: 11 }} />
                <Bar dataKey="count" fill="#374151" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Confidence Interval Visualization */}
      {result.confidenceInterval && (
        <div>
          <h4 className="text-xs font-medium text-gray-600 mb-2">95% Confidence Interval</h4>
          <div className="relative h-8 bg-gray-100 rounded overflow-hidden">
            {/* CI range */}
            <div
              className="absolute h-full bg-blue-200"
              style={{
                left: `${Math.max(0, result.confidenceInterval[0] * 100)}%`,
                width: `${Math.max(0.5, (result.confidenceInterval[1] - result.confidenceInterval[0]) * 100)}%`,
              }}
            />
            {/* Point estimate */}
            <div
              className="absolute h-full w-0.5 bg-gray-800"
              style={{ left: `${result.probability * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>{(result.confidenceInterval[0] * 100).toFixed(4)}%</span>
            <span className="font-medium text-gray-600">{(result.probability * 100).toFixed(4)}%</span>
            <span>{(result.confidenceInterval[1] * 100).toFixed(4)}%</span>
          </div>
        </div>
      )}
    </div>
  );
};
