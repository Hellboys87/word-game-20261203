// scoring.js — points for a word. Longer words pay quadratically, rare
// letters pay extra, and a long unbroken chain multiplies everything:
// the combo grows with the streak, so chaining is always worth more
// than hunting one big word.

import { letterPoints } from "./dictionary.js";

/** Combo multiplier for the current streak (streak counts the new word). */
export function comboMultiplier(streak) {
  if (streak <= 1) return 1;
  if (streak === 2) return 1.25;
  if (streak === 3) return 1.5;
  if (streak === 4) return 1.75;
  return 2;
}

/** Points for a word at the given streak, before rounding. */
export function scoreWord(word, streak) {
  const clean = String(word).toLowerCase();
  const lengthBonus = clean.length * clean.length;
  const letterBonus = [...clean].reduce((sum, ch) => sum + letterPoints(ch), 0);
  const raw = (lengthBonus + letterBonus) * comboMultiplier(streak);
  return Math.round(raw);
}

/** A short breakdown line shown on the end-of-round screen. */
export function scoreBreakdown(word, streak) {
  const clean = String(word).toLowerCase();
  const lengthBonus = clean.length * clean.length;
  const letterBonus = [...clean].reduce((sum, ch) => sum + letterPoints(ch), 0);
  const mult = comboMultiplier(streak);
  return `${clean.length}² length (${lengthBonus}) + letters (${letterBonus}) × ${mult} combo = ${scoreWord(word, streak)} pts`;
}
