/**
 * Shuffle Engine - True random and seeded shuffling
 * Uses Fisher-Yates (Knuth) shuffle for uniform distribution
 */

import type { UnoCard } from '@/types';

/**
 * Seeded PRNG (Mulberry32) - deterministic, fast, 32-bit
 * Period: 2^32
 */
export function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Convert a string seed to a numeric seed using simple hash */
export function hashSeed(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    hash = ((hash << 5) - hash + ch) | 0;
  }
  return hash;
}

/** Generate a random seed string */
export function generateSeed(): string {
  return Math.random().toString(36).substring(2, 10);
}

/**
 * Fisher-Yates shuffle (in-place, returns same array)
 * @param arr array to shuffle
 * @param rng random number generator returning [0, 1)
 */
export function fisherYatesShuffle<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Shuffle cards using true random */
export function shuffleTrueRandom(cards: UnoCard[]): UnoCard[] {
  const copy = [...cards];
  return fisherYatesShuffle(copy, Math.random);
}

/** Shuffle cards using a seed */
export function shuffleSeeded(cards: UnoCard[], seed: string): UnoCard[] {
  const copy = [...cards];
  const rng = mulberry32(hashSeed(seed));
  return fisherYatesShuffle(copy, rng);
}

/** Create a seeded RNG from string */
export function createSeededRng(seed: string): () => number {
  return mulberry32(hashSeed(seed));
}
