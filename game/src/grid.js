// grid.js — the 5x5 letter board: dealing tiles and checking adjacency.
// A tile is { row, col, letter, id }. Two tiles are neighbours when they
// touch side-to-side or corner-to-corner (king moves), so words can snake.

import { mulberry32, shuffle } from "./random.js";

export const GRID_SIZE = 5;

// Rough English letter frequency, used as weights when dealing tiles.
// Vowels are boosted a little so boards stay playable.
const LETTER_BAG =
  "EEEEEEEEEEEE" + "AAAAAAA" + "IIIIIII" + "OOOOOO" + "NNNNNN" + "RRRRRR" +
  "TTTTTT" + "LLLL" + "SSSS" + "UUU" + "DDDD" + "GG" + "BB" + "CC" + "MM" +
  "PP" + "FF" + "HH" + "VV" + "WW" + "YY" + "KK" + "JJ" + "XX" + "QQ" + "ZZ";

/** Deal a fresh 5x5 board of tiles from a seed. */
export function dealGrid(seed) {
  const rand = mulberry32(seed);
  const tiles = [];
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const letter = LETTER_BAG[Math.floor(rand() * LETTER_BAG.length)];
      tiles.push({ id: row * GRID_SIZE + col, row, col, letter });
    }
  }
  return tiles;
}

/** True when tile b sits next to tile a (including diagonally). */
export function isNeighbour(a, b) {
  if (!a || !b || a.id === b.id) return false;
  return Math.abs(a.row - b.row) <= 1 && Math.abs(a.col - b.col) <= 1;
}

/** The tile at a row/col, or undefined. */
export function tileAt(tiles, row, col) {
  return tiles.find((t) => t.row === row && t.col === col);
}

/** All tiles whose letter matches, in board order. */
export function tilesWithLetter(tiles, letter) {
  const want = letter.toUpperCase();
  return tiles.filter((t) => t.letter === want);
}

/** A shuffled copy of the board's letters, for the "shuffle" flavour. */
export function shuffledLetters(seed) {
  const rand = mulberry32(seed);
  return shuffle(LETTER_BAG.split(""), rand);
}
