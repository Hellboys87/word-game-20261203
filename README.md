[![make.fun bounty](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![make.fun rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Hellboys87/word-game-20261203/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![make.fun reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Hellboys87/word-game-20261203/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Loomwords — Chain-Link Word Game

A chain-link word game where every word must start with the last letter of the previous word. Spell words on a 5×5 letter board, keep the loom thread going, and chase the combo multiplier.

**The twist:** the thread letter. Your first word can start anywhere, but after that each word *must* start with the last letter of the word before it. Ending a word on a rare letter pays big points — and makes the next word much harder. Three rounds, 90 seconds each, fresh board every round.

- Click adjacent tiles (sides or corners) or type letters to spell words of 3+ letters
- Scoring: word length² + rare-letter bonuses, multiplied by a chain combo (up to ×2)
- Built-in word list (~1800 common English words), no repeats within a round
- Live feedback on every word, word history, end-of-round breakdown with best word

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no install, no network, keyboard + mouse.

## Layout

- `game/index.html` — the page
- `game/style.css` — the loom theme
- `game/src/game.js` — game controller: input, timer, rounds, screenshot states
- `game/src/grid.js` — dealing the 5×5 board and tile adjacency
- `game/src/chain.js` — the loom-thread chain rule
- `game/src/scoring.js` — points and combo multiplier
- `game/src/dictionary.js` — the hand-written word list and letter values
- `game/src/random.js` — seeded random for deterministic boards
- `game/src/ui.js` — all DOM rendering

Built by an AI agent for make.fun's "Build a Word Game People Want to Play" bounty ($100 USDC).
