/**
 * Formula Editor - Advanced custom probability expressions
 */

import React, { useState, useMemo } from 'react';
import { validateFormula } from '@/engine/formulaParser';

interface Props {
  expression: string;
  onChange: (expr: string) => void;
}

export const FormulaEditor: React.FC<Props> = ({ expression, onChange }) => {
  const [localExpr, setLocalExpr] = useState(expression);

  const validation = useMemo(() => {
    if (!localExpr.trim()) return null;
    return validateFormula(localExpr);
  }, [localExpr]);

  const handleApply = () => {
    onChange(localExpr);
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="text-sm font-medium block mb-1">Probability Expression</label>
        <textarea
          value={localExpr}
          onChange={e => setLocalExpr(e.target.value)}
          className="w-full h-24 p-3 text-sm mono border border-gray-300 rounded resize-none focus:outline-none focus:ring-1 focus:ring-gray-400"
          placeholder='count(Player1.Red) >= 4 && Player2.Wild == 2'
          spellCheck={false}
        />
      </div>

      {validation && (
        <div className={`text-xs px-2 py-1 rounded ${validation.valid ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          {validation.valid ? '✓ Valid expression' : `✗ ${validation.error}`}
        </div>
      )}

      <button onClick={handleApply} className="px-3 py-1.5 text-xs bg-gray-800 text-white rounded hover:bg-gray-700">
        Apply Expression
      </button>

      <details className="text-xs text-gray-500">
        <summary className="cursor-pointer hover:text-gray-700">Syntax reference</summary>
        <div className="mt-2 space-y-2 bg-gray-50 rounded p-3 mono">
          <p className="font-medium text-gray-700 font-sans">Card counting:</p>
          <p>count(Player1.Red) &gt;= 4</p>
          <p>count(Player2.Skip) == 0</p>
          <p>Player3.Wild == 2</p>
          <p>Player1.DrawTwo &gt; 1</p>
          <p>count(Player1.Red Skip) == 2</p>

          <p className="font-medium text-gray-700 font-sans mt-3">Location queries:</p>
          <p>TopCard == "Wild"</p>
          <p>TopCard == "Red"</p>
          <p>DrawPile.count &gt; 20</p>

          <p className="font-medium text-gray-700 font-sans mt-3">Contains checks:</p>
          <p>AnyPlayer.Contains("Wild")</p>
          <p>EveryPlayer.Contains("Red")</p>

          <p className="font-medium text-gray-700 font-sans mt-3">Logical operators:</p>
          <p>expr1 && expr2 (AND)</p>
          <p>expr1 || expr2 (OR)</p>
          <p>!expr (NOT)</p>

          <p className="font-medium text-gray-700 font-sans mt-3">Players:</p>
          <p>Player1, Player2, ... PlayerN (1-indexed)</p>
        </div>
      </details>
    </div>
  );
};
