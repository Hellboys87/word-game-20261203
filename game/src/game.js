// game.js — the Loomwords controller: input, timer, rounds, and the
// screenshot states. It wires the board, the chain and the scoring
// together and owns the game state; the rules live in chain.js,
// scoring.js and grid.js, the drawing in ui.js.

import { dealGrid, isNeighbour, tilesWithLetter, GRID_SIZE } from "./grid.js";
import { newChain, checkWord, acceptWord, MIN_WORD_LENGTH } from "./chain.js";
import { scoreWord, comboMultiplier } from "./scoring.js";
import { WORDS, isWord } from "./dictionary.js";
import { freshSeed } from "./random.js";
import {
  buildBoard, renderBoard, renderCurrentWord, renderHud, renderHistory,
  renderFeedback, showScreen, renderEndScreen,
} from "./ui.js";

const ROUND_SECONDS = 90;
const ROUNDS_TOTAL = 3;

const params = new URLSearchParams(window.location.search);
const shot = params.get("shot"); // "start" | "play" | "end" — screenshot states
const seedParam = Number(params.get("seed"));
const seed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : 1;

const state = {
  round: 1,
  score: 0, // this round's points
  totalScore: 0, // all rounds so far, including this one
  timeLeft: ROUND_SECONDS,
  tiles: [],
  selection: [], // tile ids, in pick order
  chain: newChain(),
  bestStreak: 0,
  timerId: null,
  playing: false,
};

/** The word spelled by the current selection. */
function currentWord() {
  return state.selection
    .map((id) => state.tiles[id].letter.toLowerCase())
    .join("");
}

/** Refresh every on-screen element from the state. */
function refresh() {
  renderBoard(state.tiles, state.selection, state.chain.requiredLetter);
  renderCurrentWord(currentWord().toUpperCase());
  renderHud(state);
  renderHistory(state.chain);
}

/** Start a round: fresh board, fresh chain, full timer. */
function startRound(roundNumber, seedForBoard) {
  state.round = roundNumber;
  state.score = 0;
  state.timeLeft = ROUND_SECONDS;
  state.tiles = dealGrid(seedForBoard);
  state.selection = [];
  state.chain = newChain();
  state.bestStreak = 0;
  state.playing = true;
  refresh();
  renderFeedback(
    "First word: any 3+ letter word. After that, each word must start with the last letter of the one before it.",
    "info",
  );
  showScreen("play");
  startTimer();
}

function startTimer() {
  stopTimer();
  state.timerId = window.setInterval(() => {
    state.timeLeft -= 1;
    renderHud(state);
    if (state.timeLeft <= 0) endRound();
  }, 1000);
}

function stopTimer() {
  if (state.timerId !== null) {
    window.clearInterval(state.timerId);
    state.timerId = null;
  }
}

/**
 * Extra praise for long words, so players get richer feedback the
 * further they stretch: length pays quadratically in scoring.js, and
 * the feedback line should celebrate that instead of treating a
 * 7-letter find the same as a 3-letter one. Returns "" for short words.
 */
function longWordPraise(word) {
  if (word.length >= 7) return ` Brilliant — a ${word.length}-letter word!`;
  if (word.length === 6) return ` Great — a ${word.length}-letter word!`;
  if (word.length === 5) return ` Nice long word — ${word.length} letters!`;
  return "";
}

/** Submit the current selection as a word. */
function submitWord() {
  const word = currentWord();
  if (word.length === 0) {
    renderFeedback("Pick some tiles first — tap letters to spell a word.", "info");
    return;
  }
  if (word.length < MIN_WORD_LENGTH) {
    renderFeedback(`"${word.toUpperCase()}" is too short — words need ${MIN_WORD_LENGTH}+ letters.`, "bad");
    return;
  }
  const check = checkWord(state.chain, word);
  if (!check.ok) {
    renderFeedback(check.reason, "bad");
    state.selection = [];
    refresh();
    return;
  }
  const streak = state.chain.streak + 1;
  const points = scoreWord(word, streak);
  acceptWord(state.chain, word, points);
  state.score += points;
  state.totalScore += points;
  state.bestStreak = Math.max(state.bestStreak, state.chain.streak);
  const mult = comboMultiplier(streak);
  renderFeedback(
    `+${points} — "${word.toUpperCase()}"!${longWordPraise(word)} Chain ×${streak}${mult > 1 ? ` (combo ×${mult})` : ""}. Next word starts with ${state.chain.requiredLetter.toUpperCase()}.`,
    "good",
  );
  state.selection = [];
  refresh();
}

/** Clear the current selection. */
function clearSelection() {
  state.selection = [];
  refresh();
}

/** Click a tile: add it if it neighbours the last pick, un-pick if it is last. */
function onTile(id) {
  if (!state.playing) return;
  const last = state.selection[state.selection.length - 1];
  if (last === id) {
    state.selection = state.selection.slice(0, -1);
  } else if (!state.selection.includes(id)) {
    const tile = state.tiles[id];
    const prev = last === undefined ? null : state.tiles[last];
    if (prev === null || isNeighbour(prev, tile)) {
      state.selection.push(id);
    } else {
      renderFeedback("Tiles must touch — pick a neighbour of the last letter.", "bad");
      return;
    }
  }
  refresh();
}

/** Keyboard: type a letter to pick a matching tile, Enter submits. */
function onKey(event) {
  if (!state.playing) {
    if (event.key === "Enter" && document.getElementById("screen-howto").classList.contains("active")) {
      startGame();
    }
    return;
  }
  if (event.key === "Enter") {
    submitWord();
  } else if (event.key === "Backspace") {
    state.selection = state.selection.slice(0, -1);
    refresh();
  } else if (event.key === "Escape") {
    clearSelection();
  } else if (/^[a-zA-Z]$/.test(event.key)) {
    const letter = event.key.toLowerCase();
    const last = state.selection[state.selection.length - 1];
    const prev = last === undefined ? null : state.tiles[last];
    const candidates = tilesWithLetter(state.tiles, letter)
      .filter((t) => !state.selection.includes(t.id))
      .filter((t) => prev === null || isNeighbour(prev, t));
    if (candidates.length > 0) {
      state.selection.push(candidates[0].id);
      refresh();
    }
  }
}

/** End the round: stop the clock, show the breakdown. */
function endRound() {
  stopTimer();
  state.playing = false;
  renderEndScreen(state);
  showScreen("end");
}

/** Start the whole game from the how-to screen. */
function startGame() {
  document.getElementById("btn-resume").hidden = true;
  document.getElementById("btn-start").textContent = "▶ Start weaving — Round 1";
  startRound(1, freshSeed());
}

// ---- screenshot states: deterministic mid-game and end-game views ----

/**
 * Find a path of adjacent, unused tiles spelling `word` on the board.
 * Depth-first search, used to pre-play real words for the screenshots.
 */
export function findWordPath(tiles, word) {
  const letters = word.toUpperCase().split("");
  const used = new Set();
  const path = [];
  function step(index, row, col) {
    if (index === letters.length) return true;
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const tile = tiles[r * GRID_SIZE + c];
        if (used.has(tile.id) || tile.letter !== letters[index]) continue;
        if (index > 0 && Math.abs(r - row) > 1 && Math.abs(c - col) > 1) continue;
        if (index > 0 && (Math.abs(r - row) > 1 || Math.abs(c - col) > 1)) continue;
        used.add(tile.id);
        path.push(tile.id);
        if (step(index + 1, r, c)) return true;
        used.delete(tile.id);
        path.pop();
      }
    }
    return false;
  }
  return step(0, -1, -1) ? path : null;
}

/** Play a few real chain words on the current board, for ?shot=play/end. */
function autoPlayChain(maxWords) {
  let guard = 0;
  while (state.chain.words.length < maxWords && guard < 40) {
    guard += 1;
    const need = state.chain.requiredLetter;
    const candidates = WORDS.filter(
      (w) => w.length >= 3 && w.length <= 5 && (!need || w[0] === need),
    );
    let played = false;
    for (const word of candidates) {
      if (state.chain.usedWords.has(word)) continue;
      const path = findWordPath(state.tiles, word);
      if (!path) continue;
      const check = checkWord(state.chain, word);
      if (!check.ok) continue;
      const points = scoreWord(word, state.chain.streak + 1);
      acceptWord(state.chain, word, points);
      state.score += points;
      state.totalScore += points;
      state.bestStreak = Math.max(state.bestStreak, state.chain.streak);
      played = true;
      break;
    }
    if (!played) break;
  }
}

/** Set up the deterministic screenshot states. */
function setupShot() {
  if (shot === "play" || shot === "end") {
    state.round = 1;
    state.tiles = dealGrid(seed);
    state.chain = newChain();
    state.score = 0;
    state.totalScore = 0;
    state.timeLeft = 47;
    autoPlayChain(4);
    if (shot === "play") {
      // A live selection in progress, mid-word, to show the board at work.
      const need = state.chain.requiredLetter;
      const word = WORDS.find(
        (w) => w.length === 4 && (!need || w[0] === need) && findWordPath(state.tiles, w),
      );
      if (word) {
        const path = findWordPath(state.tiles, word);
        state.selection = path.slice(0, 3);
        renderFeedback(
          `Spelling "${word.slice(0, 3).toUpperCase()}"… — one more letter makes "${word.toUpperCase()}".`,
          "info",
        );
      } else {
        renderFeedback("Chain ×4 — keep the thread going!", "good");
      }
      state.playing = true;
      refresh();
      showScreen("play");
    } else {
      state.timeLeft = 0;
      state.playing = false;
      refresh();
      renderEndScreen(state);
      showScreen("end");
    }
    return true;
  }
  return false;
}

// ---- boot ----

buildBoard(onTile);
document.getElementById("btn-submit").addEventListener("click", submitWord);
document.getElementById("btn-clear").addEventListener("click", clearSelection);
document.getElementById("btn-start").addEventListener("click", startGame);
document.getElementById("btn-next-round").addEventListener("click", () => {
  if (state.round >= ROUNDS_TOTAL) {
    startGame();
  } else {
    startRound(state.round + 1, freshSeed());
  }
});
document.getElementById("btn-howto").addEventListener("click", () => {
  stopTimer();
  state.playing = false;
  document.getElementById("btn-resume").hidden = false;
  document.getElementById("btn-start").textContent = "↺ Restart game (Round 1)";
  showScreen("howto");
});
document.getElementById("btn-resume").addEventListener("click", () => {
  state.playing = true;
  showScreen("play");
  startTimer();
});
document.addEventListener("keydown", onKey);

// Expose a tiny handle for automated playtesting (not part of play).
window.__loomwords = { state, submitWord, startRound, isWord, WORDS };

if (!setupShot()) {
  // Normal load: the how-to screen first, so the rules are always seen.
  state.tiles = dealGrid(seed);
  state.chain = newChain();
  refresh();
  showScreen("howto");
}
