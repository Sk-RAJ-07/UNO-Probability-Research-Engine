/**
 * Scenario Builder - Visual rule builder with AND/OR/NOT conditions
 */

import React from 'react';
import type {
  Condition, LogicalOperator, ComparisonOperator,
  TargetLocation, PropertySelector, CardColor, CardType, GameConfig,
} from '@/types';
import { v4 as uuid } from 'uuid';

interface Props {
  conditions: Condition[];
  onChange: (conditions: Condition[]) => void;
  gameConfig: GameConfig;
}

const TARGETS: { value: TargetLocation; label: string }[] = [
  { value: 'player', label: 'Specific Player' },
  { value: 'anyPlayer', label: 'Any Player' },
  { value: 'everyPlayer', label: 'Every Player' },
  { value: 'drawPile', label: 'Draw Pile' },
  { value: 'discardPile', label: 'Discard Pile' },
  { value: 'topCard', label: 'Top Card' },
  { value: 'bottomCard', label: 'Bottom Card' },
];

const PROPERTIES: { value: PropertySelector; label: string }[] = [
  { value: 'colorCount', label: 'Count by Color' },
  { value: 'typeCount', label: 'Count by Type' },
  { value: 'specificCard', label: 'Specific Card Count' },
  { value: 'hasCard', label: 'Has Card (boolean)' },
  { value: 'cardCount', label: 'Total Card Count' },
  { value: 'uniqueCount', label: 'Unique Card Count' },
  { value: 'identicalHands', label: 'Identical Hands' },
  { value: 'cardAtPosition', label: 'Card at Position' },
];

const COMPARISONS: { value: ComparisonOperator; label: string }[] = [
  { value: '==', label: '==' },
  { value: '!=', label: '!=' },
  { value: '>', label: '>' },
  { value: '<', label: '<' },
  { value: '>=', label: '>=' },
  { value: '<=', label: '<=' },
];

const COLORS: (CardColor | 'any')[] = ['any', 'Red', 'Blue', 'Green', 'Yellow', 'Wild'];
const TYPES: (CardType | 'any')[] = ['any', 'Number', 'Skip', 'Reverse', 'DrawTwo', 'Wild', 'WildDrawFour'];

function createSimpleCondition(): Condition {
  return {
    id: uuid(),
    type: 'simple',
    target: 'player',
    playerIndex: 0,
    property: 'colorCount',
    filterColor: 'any',
    filterType: 'any',
    filterValue: null,
    comparison: '==',
    comparisonValue: 0,
  };
}

function createGroupCondition(op: LogicalOperator): Condition {
  return {
    id: uuid(),
    type: 'group',
    operator: op,
    children: [createSimpleCondition()],
  };
}

const ConditionEditor: React.FC<{
  condition: Condition;
  onChange: (c: Condition) => void;
  onDelete: () => void;
  depth: number;
  gameConfig: GameConfig;
}> = ({ condition, onChange, onDelete, depth, gameConfig }) => {
  if (condition.type === 'group') {
    return (
      <div className={`border-l-2 ${depth % 3 === 0 ? 'border-blue-400' : depth % 3 === 1 ? 'border-green-400' : 'border-purple-400'} pl-3 py-2 space-y-2`}>
        <div className="flex items-center gap-2">
          <select
            value={condition.operator}
            onChange={e => onChange({ ...condition, operator: e.target.value as LogicalOperator })}
            className="text-xs font-bold border rounded px-2 py-1 bg-gray-50"
          >
            <option value="AND">AND (all must match)</option>
            <option value="OR">OR (any must match)</option>
            <option value="NOT">NOT (negate first child)</option>
          </select>
          <button onClick={() => onChange({
            ...condition,
            children: [...(condition.children || []), createSimpleCondition()],
          })} className="text-xs text-blue-600 hover:underline">+ Condition</button>
          <button onClick={() => onChange({
            ...condition,
            children: [...(condition.children || []), createGroupCondition('AND')],
          })} className="text-xs text-green-600 hover:underline">+ Group</button>
          <button onClick={onDelete} className="text-xs text-red-500 hover:underline ml-auto">Remove Group</button>
        </div>
        {(condition.children || []).map((child, i) => (
          <ConditionEditor
            key={child.id}
            condition={child}
            onChange={updated => {
              const newChildren = [...(condition.children || [])];
              newChildren[i] = updated;
              onChange({ ...condition, children: newChildren });
            }}
            onDelete={() => {
              onChange({ ...condition, children: (condition.children || []).filter((_, j) => j !== i) });
            }}
            depth={depth + 1}
            gameConfig={gameConfig}
          />
        ))}
      </div>
    );
  }

  // Simple condition
  const needsPlayer = condition.target === 'player';
  const isTopBottom = condition.target === 'topCard' || condition.target === 'bottomCard';
  const needsColor = ['colorCount', 'specificCard', 'hasCard', 'cardAtPosition'].includes(condition.property || '');
  const needsType = ['typeCount', 'specificCard', 'hasCard', 'cardAtPosition'].includes(condition.property || '');
  const needsComparison = condition.property !== 'hasCard';

  return (
    <div className="flex items-center gap-1.5 flex-wrap bg-white border border-gray-200 rounded px-2 py-1.5 text-xs">
      {/* Target */}
      <select value={condition.target} onChange={e => onChange({ ...condition, target: e.target.value as TargetLocation })}
        className="border rounded px-1 py-0.5 bg-gray-50">
        {TARGETS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
      </select>

      {/* Player Index */}
      {needsPlayer && (
        <select value={condition.playerIndex ?? 0} onChange={e => onChange({ ...condition, playerIndex: parseInt(e.target.value, 10) })}
          className="border rounded px-1 py-0.5 bg-gray-50">
          {gameConfig.players.map((p, i) => <option key={p.id} value={i}>{p.name}</option>)}
        </select>
      )}

      {/* Property */}
      {!isTopBottom && (
        <select value={condition.property} onChange={e => onChange({ ...condition, property: e.target.value as PropertySelector })}
          className="border rounded px-1 py-0.5 bg-gray-50">
          {PROPERTIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
      )}

      {isTopBottom && (
        <span className="text-gray-500">is</span>
      )}

      {/* Color filter */}
      {(needsColor || isTopBottom) && (
        <select value={condition.filterColor || 'any'} onChange={e => onChange({ ...condition, filterColor: e.target.value as CardColor | 'any' })}
          className="border rounded px-1 py-0.5 bg-gray-50">
          {COLORS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      )}

      {/* Type filter */}
      {(needsType || isTopBottom) && (
        <select value={condition.filterType || 'any'} onChange={e => onChange({ ...condition, filterType: e.target.value as CardType | 'any' })}
          className="border rounded px-1 py-0.5 bg-gray-50">
          {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      )}

      {/* Comparison */}
      {needsComparison && !isTopBottom && (
        <>
          <select value={condition.comparison} onChange={e => onChange({ ...condition, comparison: e.target.value as ComparisonOperator })}
            className="border rounded px-1 py-0.5 bg-gray-50 font-mono">
            {COMPARISONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
          <input type="number" min="0" value={condition.comparisonValue ?? 0}
            onChange={e => onChange({ ...condition, comparisonValue: parseInt(e.target.value, 10) || 0 })}
            className="border rounded px-1 py-0.5 w-14 text-center" />
        </>
      )}

      <button onClick={onDelete} className="text-red-400 hover:text-red-600 ml-1">✕</button>
    </div>
  );
};

export const ScenarioBuilder: React.FC<Props> = ({ conditions, onChange, gameConfig }) => {
  const addSimple = () => {
    onChange([...conditions, createSimpleCondition()]);
  };

  const addGroup = () => {
    onChange([...conditions, createGroupCondition('AND')]);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">Conditions</h4>
        <div className="flex gap-2">
          <button onClick={addSimple} className="px-2 py-1 text-xs bg-gray-800 text-white rounded hover:bg-gray-700">
            + Condition
          </button>
          <button onClick={addGroup} className="px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-100">
            + Group (AND/OR/NOT)
          </button>
        </div>
      </div>

      {conditions.length === 0 && (
        <p className="text-xs text-gray-400 italic py-4 text-center">
          No conditions defined. Add conditions to define your probability query.
        </p>
      )}

      <div className="space-y-2">
        {conditions.map((cond, i) => (
          <ConditionEditor
            key={cond.id}
            condition={cond}
            onChange={updated => {
              const newConds = [...conditions];
              newConds[i] = updated;
              onChange(newConds);
            }}
            onDelete={() => onChange(conditions.filter((_, j) => j !== i))}
            depth={0}
            gameConfig={gameConfig}
          />
        ))}
      </div>

      {/* Example conditions */}
      <details className="text-xs text-gray-500">
        <summary className="cursor-pointer hover:text-gray-700">Example conditions</summary>
        <ul className="mt-1 ml-4 space-y-1 list-disc">
          <li>Player 1 has exactly 3 Skip cards → Player, Count by Type, Skip, == 3</li>
          <li>Player 2 has more than 4 red cards → Player, Count by Color, Red, &gt; 4</li>
          <li>Top card is Wild → Top Card, Wild, any</li>
          <li>No player has Draw Four → Every Player, Count by Type, WildDrawFour, == 0</li>
          <li>Use AND/OR/NOT groups for compound conditions</li>
        </ul>
      </details>
    </div>
  );
};
