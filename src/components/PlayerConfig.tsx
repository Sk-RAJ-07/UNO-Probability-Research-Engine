/**
 * Player Configuration Component
 */

import React, { useState } from 'react';
import type { GameConfig, PlayerConfig as PlayerConfigType, Direction, CardColor, CardType } from '@/types';
import { v4 as uuid } from 'uuid';
import { createCard } from '@/engine/deckEngine';

interface Props {
  config: GameConfig;
  onChange: (config: GameConfig) => void;
}

const COLORS: CardColor[] = ['Red', 'Blue', 'Green', 'Yellow', 'Wild'];
const TYPES: CardType[] = ['Number', 'Skip', 'Reverse', 'DrawTwo', 'Wild', 'WildDrawFour'];

const COLOR_DOTS: Record<CardColor, string> = {
  Red: 'bg-red-600', Blue: 'bg-blue-600', Green: 'bg-green-600',
  Yellow: 'bg-yellow-400', Wild: 'bg-gray-800',
};

export const PlayerConfiguration: React.FC<Props> = ({ config, onChange }) => {
  const [assignColor, setAssignColor] = useState<CardColor>('Red');
  const [assignType, setAssignType] = useState<CardType>('Number');
  const [assignValue, setAssignValue] = useState('0');
  const [assigningTo, setAssigningTo] = useState<string | null>(null);

  const updatePlayers = (players: PlayerConfigType[]) => {
    onChange({ ...config, players });
  };

  const addPlayer = () => {
    const newPlayer: PlayerConfigType = {
      id: uuid(),
      name: `Player ${config.players.length + 1}`,
      assignedCards: [],
      handSize: config.cardsPerPlayer,
      locked: false,
    };
    updatePlayers([...config.players, newPlayer]);
  };

  const removePlayer = (id: string) => {
    if (config.players.length <= 2) return;
    const filtered = config.players.filter(p => p.id !== id);
    onChange({
      ...config,
      players: filtered,
      dealerPosition: Math.min(config.dealerPosition, filtered.length - 1),
      startingPlayer: Math.min(config.startingPlayer, filtered.length - 1),
    });
  };

  const updatePlayer = (id: string, updates: Partial<PlayerConfigType>) => {
    updatePlayers(config.players.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  const assignCardToPlayer = (playerId: string) => {
    const val = assignType === 'Number' ? parseInt(assignValue, 10) : null;
    const card = createCard(assignColor, assignType, val);
    const player = config.players.find(p => p.id === playerId);
    if (player) {
      updatePlayer(playerId, { assignedCards: [...player.assignedCards, card] });
    }
    setAssigningTo(null);
  };

  const removeAssignedCard = (playerId: string, cardId: string) => {
    const player = config.players.find(p => p.id === playerId);
    if (player) {
      updatePlayer(playerId, { assignedCards: player.assignedCards.filter(c => c.id !== cardId) });
    }
  };

  const assignCardToPile = (pile: 'draw' | 'discard') => {
    const val = assignType === 'Number' ? parseInt(assignValue, 10) : null;
    const card = createCard(assignColor, assignType, val);
    if (pile === 'draw') {
      onChange({ ...config, drawPileCards: [...config.drawPileCards, card] });
    } else {
      onChange({ ...config, discardPileCards: [...config.discardPileCards, card] });
    }
    setAssigningTo(null);
  };

  return (
    <div className="space-y-4">
      {/* General Settings */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-gray-500 block mb-1">Cards per player</label>
          <input type="number" min="1" max="50" value={config.cardsPerPlayer}
            onChange={e => onChange({ ...config, cardsPerPlayer: parseInt(e.target.value, 10) || 7 })}
            className="w-full text-sm border border-gray-300 rounded px-2 py-1" />
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Direction</label>
          <select value={config.direction}
            onChange={e => onChange({ ...config, direction: e.target.value as Direction })}
            className="w-full text-sm border border-gray-300 rounded px-2 py-1">
            <option value="clockwise">Clockwise</option>
            <option value="counterclockwise">Counter-clockwise</option>
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Dealer position</label>
          <select value={config.dealerPosition}
            onChange={e => onChange({ ...config, dealerPosition: parseInt(e.target.value, 10) })}
            className="w-full text-sm border border-gray-300 rounded px-2 py-1">
            {config.players.map((p, i) => <option key={p.id} value={i}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Starting player</label>
          <select value={config.startingPlayer}
            onChange={e => onChange({ ...config, startingPlayer: parseInt(e.target.value, 10) })}
            className="w-full text-sm border border-gray-300 rounded px-2 py-1">
            {config.players.map((p, i) => <option key={p.id} value={i}>{p.name}</option>)}
          </select>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={config.remainingBecomeDrawPile}
          onChange={e => onChange({ ...config, remainingBecomeDrawPile: e.target.checked })}
          className="rounded" />
        Remaining cards become draw pile
      </label>

      {/* Players */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium">Players ({config.players.length})</h4>
          <button onClick={addPlayer} className="px-2 py-1 text-xs bg-gray-800 text-white rounded hover:bg-gray-700">
            + Add Player
          </button>
        </div>

        {config.players.map((player, idx) => (
          <div key={player.id} className="border border-gray-200 rounded p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <input
                  value={player.name}
                  onChange={e => updatePlayer(player.id, { name: e.target.value })}
                  className="text-sm font-medium border-b border-transparent hover:border-gray-300 focus:border-gray-500 outline-none px-1"
                />
                <span className="text-xs text-gray-400">#{idx + 1}</span>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1 text-xs text-gray-500">
                  <input type="checkbox" checked={player.locked}
                    onChange={e => updatePlayer(player.id, { locked: e.target.checked })} />
                  Lock
                </label>
                {config.players.length > 2 && (
                  <button onClick={() => removePlayer(player.id)} className="text-red-500 text-xs hover:underline">
                    Remove
                  </button>
                )}
              </div>
            </div>

            {/* Assigned cards */}
            <div className="flex flex-wrap gap-1">
              {player.assignedCards.map(card => (
                <span key={card.id} className="inline-flex items-center gap-1 text-xs bg-gray-100 rounded px-1.5 py-0.5">
                  <span className={`w-2 h-2 rounded-full ${COLOR_DOTS[card.color]}`} />
                  {card.label}
                  <button onClick={() => removeAssignedCard(player.id, card.id)} className="text-red-400 hover:text-red-600">✕</button>
                </span>
              ))}
              {player.assignedCards.length === 0 && (
                <span className="text-xs text-gray-400 italic">No assigned cards (random)</span>
              )}
            </div>

            {/* Assign card button */}
            {assigningTo === player.id ? (
              <div className="flex items-end gap-1 flex-wrap">
                <select value={assignColor} onChange={e => setAssignColor(e.target.value as CardColor)}
                  className="text-xs border rounded px-1 py-0.5">
                  {COLORS.map(c => <option key={c}>{c}</option>)}
                </select>
                <select value={assignType} onChange={e => setAssignType(e.target.value as CardType)}
                  className="text-xs border rounded px-1 py-0.5">
                  {TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
                {assignType === 'Number' && (
                  <input type="number" min="0" max="9" value={assignValue}
                    onChange={e => setAssignValue(e.target.value)}
                    className="text-xs border rounded px-1 py-0.5 w-12" />
                )}
                <button onClick={() => assignCardToPlayer(player.id)}
                  className="text-xs bg-gray-700 text-white rounded px-2 py-0.5">Add</button>
                <button onClick={() => setAssigningTo(null)}
                  className="text-xs text-gray-500">Cancel</button>
              </div>
            ) : (
              <button onClick={() => setAssigningTo(player.id)}
                className="text-xs text-blue-600 hover:underline">+ Assign card</button>
            )}
          </div>
        ))}
      </div>

      {/* Draw/Discard Pile */}
      <div className="grid grid-cols-2 gap-3">
        <div className="border border-gray-200 rounded p-3">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-medium">Draw Pile</h4>
            <label className="flex items-center gap-1 text-xs text-gray-500">
              <input type="checkbox" checked={config.drawPileLocked}
                onChange={e => onChange({ ...config, drawPileLocked: e.target.checked })} />
              Lock
            </label>
          </div>
          <div className="flex flex-wrap gap-1 mb-2">
            {config.drawPileCards.map(card => (
              <span key={card.id} className="inline-flex items-center gap-1 text-xs bg-gray-100 rounded px-1.5 py-0.5">
                <span className={`w-2 h-2 rounded-full ${COLOR_DOTS[card.color]}`} />
                {card.label}
                <button onClick={() => onChange({ ...config, drawPileCards: config.drawPileCards.filter(c => c.id !== card.id) })}
                  className="text-red-400">✕</button>
              </span>
            ))}
          </div>
          {assigningTo === 'draw' ? (
            <div className="flex items-end gap-1 flex-wrap">
              <select value={assignColor} onChange={e => setAssignColor(e.target.value as CardColor)} className="text-xs border rounded px-1 py-0.5">
                {COLORS.map(c => <option key={c}>{c}</option>)}
              </select>
              <select value={assignType} onChange={e => setAssignType(e.target.value as CardType)} className="text-xs border rounded px-1 py-0.5">
                {TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
              {assignType === 'Number' && (
                <input type="number" min="0" max="9" value={assignValue} onChange={e => setAssignValue(e.target.value)}
                  className="text-xs border rounded px-1 py-0.5 w-12" />
              )}
              <button onClick={() => assignCardToPile('draw')} className="text-xs bg-gray-700 text-white rounded px-2 py-0.5">Add</button>
              <button onClick={() => setAssigningTo(null)} className="text-xs text-gray-500">Cancel</button>
            </div>
          ) : (
            <button onClick={() => setAssigningTo('draw')} className="text-xs text-blue-600 hover:underline">+ Assign card</button>
          )}
        </div>

        <div className="border border-gray-200 rounded p-3">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-medium">Discard Pile</h4>
            <label className="flex items-center gap-1 text-xs text-gray-500">
              <input type="checkbox" checked={config.discardPileLocked}
                onChange={e => onChange({ ...config, discardPileLocked: e.target.checked })} />
              Lock
            </label>
          </div>
          <div className="flex flex-wrap gap-1 mb-2">
            {config.discardPileCards.map(card => (
              <span key={card.id} className="inline-flex items-center gap-1 text-xs bg-gray-100 rounded px-1.5 py-0.5">
                <span className={`w-2 h-2 rounded-full ${COLOR_DOTS[card.color]}`} />
                {card.label}
                <button onClick={() => onChange({ ...config, discardPileCards: config.discardPileCards.filter(c => c.id !== card.id) })}
                  className="text-red-400">✕</button>
              </span>
            ))}
          </div>
          {assigningTo === 'discard' ? (
            <div className="flex items-end gap-1 flex-wrap">
              <select value={assignColor} onChange={e => setAssignColor(e.target.value as CardColor)} className="text-xs border rounded px-1 py-0.5">
                {COLORS.map(c => <option key={c}>{c}</option>)}
              </select>
              <select value={assignType} onChange={e => setAssignType(e.target.value as CardType)} className="text-xs border rounded px-1 py-0.5">
                {TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
              {assignType === 'Number' && (
                <input type="number" min="0" max="9" value={assignValue} onChange={e => setAssignValue(e.target.value)}
                  className="text-xs border rounded px-1 py-0.5 w-12" />
              )}
              <button onClick={() => assignCardToPile('discard')} className="text-xs bg-gray-700 text-white rounded px-2 py-0.5">Add</button>
              <button onClick={() => setAssigningTo(null)} className="text-xs text-gray-500">Cancel</button>
            </div>
          ) : (
            <button onClick={() => setAssigningTo('discard')} className="text-xs text-blue-600 hover:underline">+ Assign card</button>
          )}
        </div>
      </div>
    </div>
  );
};
