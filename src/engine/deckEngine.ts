/**
 * Deck Engine - Creates and manages UNO decks
 */

import { v4 as uuid } from 'uuid';
import type { UnoCard, CardColor, CardType, DeckConfig } from '@/types';

/** Create a single UNO card */
export function createCard(
  color: CardColor,
  type: CardType,
  value: number | null,
  label?: string
): UnoCard {
  const autoLabel = label ?? generateLabel(color, type, value);
  return { id: uuid(), color, type, value, label: autoLabel };
}

function generateLabel(color: CardColor, type: CardType, value: number | null): string {
  if (type === 'Wild') return 'Wild';
  if (type === 'WildDrawFour') return 'Wild Draw Four';
  if (type === 'Number') return `${color} ${value}`;
  return `${color} ${type}`;
}

/** Generate standard 108-card UNO deck */
export function createStandardDeck(): DeckConfig {
  const cards: UnoCard[] = [];
  const colors: CardColor[] = ['Red', 'Blue', 'Green', 'Yellow'];

  for (const color of colors) {
    // One 0 card per color
    cards.push(createCard(color, 'Number', 0));

    // Two of each 1-9 per color
    for (let v = 1; v <= 9; v++) {
      cards.push(createCard(color, 'Number', v));
      cards.push(createCard(color, 'Number', v));
    }

    // Two Skip, Reverse, Draw Two per color
    for (let i = 0; i < 2; i++) {
      cards.push(createCard(color, 'Skip', null));
      cards.push(createCard(color, 'Reverse', null));
      cards.push(createCard(color, 'DrawTwo', null));
    }
  }

  // Four Wild and four Wild Draw Four
  for (let i = 0; i < 4; i++) {
    cards.push(createCard('Wild', 'Wild', null));
    cards.push(createCard('Wild', 'WildDrawFour', null));
  }

  return {
    id: uuid(),
    name: 'Standard UNO (108 cards)',
    cards,
    isCustom: false,
  };
}

/** Clone a deck config with new IDs */
export function cloneDeck(deck: DeckConfig): DeckConfig {
  return {
    ...deck,
    id: uuid(),
    cards: deck.cards.map(c => ({ ...c, id: uuid() })),
  };
}

/** Export deck as JSON string */
export function exportDeckJSON(deck: DeckConfig): string {
  return JSON.stringify(deck, null, 2);
}

/** Import deck from JSON string */
export function importDeckJSON(json: string): DeckConfig {
  const parsed = JSON.parse(json);
  // Validate structure
  if (!parsed.cards || !Array.isArray(parsed.cards)) {
    throw new Error('Invalid deck JSON: missing cards array');
  }
  return {
    id: parsed.id || uuid(),
    name: parsed.name || 'Imported Deck',
    cards: parsed.cards.map((c: Partial<UnoCard>) => ({
      id: c.id || uuid(),
      color: c.color || 'Wild',
      type: c.type || 'Wild',
      value: c.value ?? null,
      label: c.label || 'Unknown',
    })),
    isCustom: true,
  };
}

/** Get deck summary statistics */
export function getDeckSummary(cards: UnoCard[]) {
  const byColor: Record<string, number> = {};
  const byType: Record<string, number> = {};

  for (const c of cards) {
    byColor[c.color] = (byColor[c.color] || 0) + 1;
    byType[c.type] = (byType[c.type] || 0) + 1;
  }

  return { total: cards.length, byColor, byType };
}
