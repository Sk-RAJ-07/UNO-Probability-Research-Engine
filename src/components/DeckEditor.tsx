/**
 * Deck Editor Component
 * Allows creating, editing, importing/exporting UNO decks
 */

import React, { useState, useMemo } from 'react';
import type { DeckConfig, UnoCard, CardColor, CardType } from '@/types';
import { createCard, createStandardDeck, exportDeckJSON, importDeckJSON, getDeckSummary } from '@/engine/deckEngine';
import { v4 as uuid } from 'uuid';

interface Props {
  deck: DeckConfig;
  onChange: (deck: DeckConfig) => void;
}

const COLORS: CardColor[] = ['Red', 'Blue', 'Green', 'Yellow', 'Wild'];
const TYPES: CardType[] = ['Number', 'Skip', 'Reverse', 'DrawTwo', 'Wild', 'WildDrawFour'];

const COLOR_CLASSES: Record<CardColor, string> = {
  Red: 'bg-red-600 text-white',
  Blue: 'bg-blue-600 text-white',
  Green: 'bg-green-600 text-white',
  Yellow: 'bg-yellow-400 text-black',
  Wild: 'bg-gray-800 text-white',
};

export const DeckEditor: React.FC<Props> = ({ deck, onChange }) => {
  const [newColor, setNewColor] = useState<CardColor>('Red');
  const [newType, setNewType] = useState<CardType>('Number');
  const [newValue, setNewValue] = useState<string>('0');
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [filter, setFilter] = useState<string>('all');

  const summary = useMemo(() => getDeckSummary(deck.cards), [deck.cards]);

  const filteredCards = useMemo(() => {
    if (filter === 'all') return deck.cards;
    if (COLORS.includes(filter as CardColor)) return deck.cards.filter(c => c.color === filter);
    if (TYPES.includes(filter as CardType)) return deck.cards.filter(c => c.type === filter);
    return deck.cards;
  }, [deck.cards, filter]);

  const addCard = () => {
    const val = newType === 'Number' ? parseInt(newValue, 10) : null;
    const card = createCard(newColor, newType, val);
    onChange({ ...deck, cards: [...deck.cards, card], isCustom: true });
  };

  const deleteCard = (id: string) => {
    onChange({ ...deck, cards: deck.cards.filter(c => c.id !== id), isCustom: true });
  };

  const duplicateCard = (card: UnoCard) => {
    const dup = { ...card, id: uuid() };
    onChange({ ...deck, cards: [...deck.cards, dup], isCustom: true });
  };

  const resetToStandard = () => {
    onChange(createStandardDeck());
  };

  const handleExport = () => {
    const json = exportDeckJSON(deck);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deck-${deck.name}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    try {
      const imported = importDeckJSON(importText);
      onChange(imported);
      setShowImport(false);
      setImportText('');
    } catch (e) {
      alert('Invalid JSON: ' + String(e));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">{deck.name}</h3>
          <p className="text-sm text-gray-500">{deck.cards.length} cards total</p>
        </div>
        <div className="flex gap-2">
          <button onClick={resetToStandard} className="px-3 py-1.5 text-xs border border-gray-300 rounded hover:bg-gray-100">
            Reset Standard
          </button>
          <button onClick={handleExport} className="px-3 py-1.5 text-xs border border-gray-300 rounded hover:bg-gray-100">
            Export JSON
          </button>
          <button onClick={() => setShowImport(!showImport)} className="px-3 py-1.5 text-xs border border-gray-300 rounded hover:bg-gray-100">
            Import JSON
          </button>
        </div>
      </div>

      {/* Deck Summary */}
      <div className="grid grid-cols-5 gap-2 text-xs">
        {Object.entries(summary.byColor).map(([color, count]) => (
          <div key={color} className={`px-2 py-1 rounded text-center ${COLOR_CLASSES[color as CardColor] || 'bg-gray-200'}`}>
            {color}: {count}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-6 gap-2 text-xs">
        {Object.entries(summary.byType).map(([type, count]) => (
          <div key={type} className="px-2 py-1 rounded text-center bg-gray-200">
            {type}: {count}
          </div>
        ))}
      </div>

      {/* Import Panel */}
      {showImport && (
        <div className="border border-gray-300 rounded p-3 space-y-2">
          <textarea
            className="w-full h-32 p-2 text-xs mono border border-gray-200 rounded resize-none"
            value={importText}
            onChange={e => setImportText(e.target.value)}
            placeholder="Paste deck JSON here..."
          />
          <button onClick={handleImport} className="px-3 py-1.5 text-xs bg-gray-800 text-white rounded hover:bg-gray-700">
            Import
          </button>
        </div>
      )}

      {/* Add Card */}
      <div className="border border-gray-200 rounded p-3">
        <h4 className="text-sm font-medium mb-2">Add Card</h4>
        <div className="flex items-end gap-2 flex-wrap">
          <div>
            <label className="text-xs text-gray-500 block">Color</label>
            <select value={newColor} onChange={e => setNewColor(e.target.value as CardColor)}
              className="text-sm border border-gray-300 rounded px-2 py-1">
              {COLORS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 block">Type</label>
            <select value={newType} onChange={e => setNewType(e.target.value as CardType)}
              className="text-sm border border-gray-300 rounded px-2 py-1">
              {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          {newType === 'Number' && (
            <div>
              <label className="text-xs text-gray-500 block">Value</label>
              <input type="number" min="0" max="9" value={newValue} onChange={e => setNewValue(e.target.value)}
                className="text-sm border border-gray-300 rounded px-2 py-1 w-16" />
            </div>
          )}
          <button onClick={addCard} className="px-3 py-1.5 text-xs bg-gray-800 text-white rounded hover:bg-gray-700">
            + Add
          </button>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-1 flex-wrap">
        <button onClick={() => setFilter('all')}
          className={`px-2 py-0.5 text-xs rounded ${filter === 'all' ? 'bg-gray-800 text-white' : 'bg-gray-100'}`}>
          All
        </button>
        {COLORS.map(c => (
          <button key={c} onClick={() => setFilter(c)}
            className={`px-2 py-0.5 text-xs rounded ${filter === c ? COLOR_CLASSES[c] : 'bg-gray-100'}`}>
            {c}
          </button>
        ))}
      </div>

      {/* Card List */}
      <div className="max-h-64 overflow-y-auto border border-gray-200 rounded">
        <table className="w-full text-xs">
          <thead className="bg-gray-50 sticky top-0">
            <tr>
              <th className="text-left px-2 py-1">#</th>
              <th className="text-left px-2 py-1">Card</th>
              <th className="text-left px-2 py-1">Color</th>
              <th className="text-left px-2 py-1">Type</th>
              <th className="text-left px-2 py-1">Value</th>
              <th className="text-right px-2 py-1">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredCards.map((card, i) => (
              <tr key={card.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-2 py-1 text-gray-400">{i + 1}</td>
                <td className="px-2 py-1">
                  <span className={`inline-block px-1.5 py-0.5 rounded text-xs ${COLOR_CLASSES[card.color]}`}>
                    {card.label}
                  </span>
                </td>
                <td className="px-2 py-1">{card.color}</td>
                <td className="px-2 py-1">{card.type}</td>
                <td className="px-2 py-1">{card.value ?? '—'}</td>
                <td className="px-2 py-1 text-right">
                  <button onClick={() => duplicateCard(card)} className="text-blue-600 hover:underline mr-2" title="Duplicate">⧉</button>
                  <button onClick={() => deleteCard(card.id)} className="text-red-600 hover:underline" title="Delete">✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
