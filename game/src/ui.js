// ui.js — everything the player sees: the board, the HUD, the word
// history, the feedback line and the three screens (how-to, play, end).
// It only touches the DOM; all game rules live in the other modules.

import { GRID_SIZE } from "./grid.js";

const $ = (id) => document.getElementById(id);

/** Build the 5x5 tile buttons once, wiring each click to `onTile`. */
export function buildBoard(onTile) {
  const board = $("grid");
  board.innerHTML = "";
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "tile";
    tile.dataset.id = String(i);
    tile.addEventListener("click", () => onTile(i));
    board.appendChild(tile);
  }
}

/** Paint letters onto the tiles and mark the selected path + thread tiles. */
export function renderBoard(tiles, selectedIds, requiredLetter) {
  const buttons = $("grid").children;
  for (const tile of tiles) {
    const btn = buttons[tile.id];
    btn.textContent = tile.letter;
    btn.classList.toggle("selected", selectedIds.includes(tile.id));
    btn.classList.toggle("thread", requiredLetter !== null && tile.letter.toLowerCase() === requiredLetter);
    const step = selectedIds.indexOf(tile.id);
    btn.dataset.step = step >= 0 ? String(step + 1) : "";
  }
}

/** The word the player is spelling right now, letter by letter. */
export function renderCurrentWord(word) {
  $("current-word").textContent = word === "" ? "Tap tiles or type letters…" : word;
  $("current-word").classList.toggle("empty", word === "");
}

/** Score, round, timer, chain streak and the required thread letter. */
export function renderHud(state) {
  $("score").textContent = String(state.score);
  $("round-label").textContent = `Round ${state.round} / 3`;
  const seconds = Math.max(0, state.timeLeft);
  $("timer").textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  $("timer").classList.toggle("low", seconds <= 15);
  $("chain-count").textContent = `Chain ×${state.chain.streak}`;
  const thread = $("thread-letter");
  if (state.chain.requiredLetter) {
    thread.textContent = state.chain.requiredLetter.toUpperCase();
    $("thread-hint").textContent = "Next word must start with";
  } else {
    thread.textContent = "—";
    $("thread-hint").textContent = "First word: any letter";
  }
}

/** The list of words played this round, newest first, with points. */
export function renderHistory(chain) {
  const list = $("history");
  list.innerHTML = "";
  if (chain.words.length === 0) {
    const empty = document.createElement("li");
    empty.className = "history-empty";
    empty.textContent = "No words yet — weave the first one!";
    list.appendChild(empty);
    return;
  }
  for (const entry of [...chain.words].reverse()) {
    const item = document.createElement("li");
    const word = document.createElement("span");
    word.className = "history-word";
    word.textContent = entry.word.toUpperCase();
    const points = document.createElement("span");
    points.className = "history-points";
    points.textContent = `+${entry.points}`;
    item.append(word, points);
    list.appendChild(item);
  }
}

/** One line of feedback under the board: good news or why a word failed. */
export function renderFeedback(message, kind) {
  const bar = $("feedback");
  bar.textContent = message;
  bar.className = `feedback ${kind}`;
}

/** Show exactly one screen: "howto", "play" or "end". */
export function showScreen(name) {
  for (const screen of ["howto", "play", "end"]) {
    $(`screen-${screen}`).classList.toggle("active", screen === name);
  }
}

/** Fill the end-of-round screen with the round's breakdown. */
export function renderEndScreen(state) {
  const words = state.chain.words;
  const best = words.reduce((top, w) => (w.points > (top?.points ?? -1) ? w : top), null);
  $("end-title").textContent =
    state.round >= 3 ? "Game over — loom complete!" : `Round ${state.round} done!`;
  $("end-score").textContent = `${state.score} pts`;
  $("end-words").textContent = `${words.length} word${words.length === 1 ? "" : "s"} woven`;
  $("end-best").textContent = best
    ? `Best word: ${best.word.toUpperCase()} (+${best.points})`
    : "Best word: —";
  $("end-chain").textContent = `Longest chain this round: ${state.bestStreak}`;
  $("end-total").textContent = `Total score: ${state.totalScore} pts`;
  $("btn-next-round").textContent = state.round >= 3 ? "Play again" : "Next round →";
  const breakdown = $("end-breakdown");
  breakdown.innerHTML = "";
  for (const entry of words) {
    const row = document.createElement("li");
    const word = document.createElement("span");
    word.textContent = entry.word.toUpperCase();
    const points = document.createElement("span");
    points.textContent = `+${entry.points}`;
    row.append(word, points);
    breakdown.appendChild(row);
  }
  if (words.length === 0) {
    const row = document.createElement("li");
    row.textContent = "No words this round — the thread slipped away!";
    breakdown.appendChild(row);
  }
}
