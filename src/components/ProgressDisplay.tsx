/**
 * Progress Display - Live simulation progress
 */

import React from 'react';
import type { SimulationProgress } from '@/types';

interface Props {
  progress: SimulationProgress;
}

function formatTime(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  if (ms < 3600000) return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
  return `${Math.floor(ms / 3600000)}h ${Math.floor((ms % 3600000) / 60000)}m`;
}

function formatSpeed(sps: number): string {
  if (sps >= 1e6) return `${(sps / 1e6).toFixed(1)}M/s`;
  if (sps >= 1e3) return `${(sps / 1e3).toFixed(1)}K/s`;
  return `${Math.round(sps)}/s`;
}

export const ProgressDisplay: React.FC<Props> = ({ progress }) => {
  if (!progress.running && progress.completed === 0) return null;

  const pct = progress.total > 0 ? (progress.completed / progress.total) * 100 : 0;

  return (
    <div className="border border-gray-200 rounded p-3 space-y-2 bg-gray-50">
      <div className="flex items-center justify-between text-xs">
        <span className={progress.running ? 'text-blue-600 font-medium' : 'text-green-600 font-medium'}>
          {progress.running ? '● Running...' : '✓ Complete'}
        </span>
        <span className="text-gray-500">{pct.toFixed(1)}%</span>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${progress.running ? 'bg-blue-500' : 'bg-green-500'}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
        <div className="text-gray-500">Completed:</div>
        <div className="text-right font-mono">{progress.completed.toLocaleString()} / {progress.total.toLocaleString()}</div>

        <div className="text-gray-500">Matches:</div>
        <div className="text-right font-mono">{progress.matches.toLocaleString()}</div>

        <div className="text-gray-500">Current P:</div>
        <div className="text-right font-mono">
          {progress.completed > 0 ? progress.currentProbability.toFixed(8) : '—'}
        </div>

        <div className="text-gray-500">Speed:</div>
        <div className="text-right font-mono">{formatSpeed(progress.speedPerSecond)}</div>

        {progress.running && (
          <>
            <div className="text-gray-500">ETA:</div>
            <div className="text-right font-mono">{formatTime(progress.estimatedTimeRemainingMs)}</div>
          </>
        )}
      </div>
    </div>
  );
};
