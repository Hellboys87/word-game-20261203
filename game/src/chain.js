// chain.js — the loom thread: the rule that makes Loomwords a chain game.
// Every word after the first must START with the LAST letter of the
// previous word. The chain remembers that required letter, the words
// played so far, and how long the unbroken chain has run.

import { isWord } from "./dictionary.js";

export const MIN_WORD_LENGTH = 3;

/** A fresh chain: no required letter yet, nothing played. */
export function newChain() {
  return {
    requiredLetter: null, // null until the first word is played
    words: [], // { word, points } in play order
    usedWords: new Set(), // lower-case words already played this round
    streak: 0, // words in a row without a miss
  };
}

/**
 * Check a candidate word against the chain and the dictionary.
 * Returns { ok, reason } — reason is a short human line for the feedback bar.
 */
export function checkWord(chain, word) {
  const clean = String(word).toLowerCase();
  if (clean.length < MIN_WORD_LENGTH) {
    return { ok: false, reason: `Too short — words need ${MIN_WORD_LENGTH}+ letters.` };
  }
  if (!/^[a-z]+$/.test(clean)) {
    return { ok: false, reason: "Letters only, please." };
  }
  if (!isWord(clean)) {
    return { ok: false, reason: `"${clean.toUpperCase()}" is not in the word list.` };
  }
  if (chain.usedWords.has(clean)) {
    return { ok: false, reason: `"${clean.toUpperCase()}" was already played this round.` };
  }
  if (chain.requiredLetter && clean[0] !== chain.requiredLetter) {
    return {
      ok: false,
      reason: `Chain broken! The next word must start with ${chain.requiredLetter.toUpperCase()} — the last letter of "${chain.words[chain.words.length - 1].word.toUpperCase()}".`,
    };
  }
  return { ok: true, reason: "Good word!" };
}

/** Record an accepted word: advance the thread to its last letter. */
export function acceptWord(chain, word, points) {
  const clean = String(word).toLowerCase();
  chain.words.push({ word: clean, points });
  chain.usedWords.add(clean);
  chain.requiredLetter = clean[clean.length - 1];
  chain.streak += 1;
  return chain;
}

/** The letter the next word must start with, or null for the first word. */
export function requiredLetter(chain) {
  return chain.requiredLetter;
}
