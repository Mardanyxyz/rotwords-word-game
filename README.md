[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Mardanyxyz/rotwords-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Mardanyxyz/rotwords-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# ROTWORDS — the word game where letters rot

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)
[![Playable](https://img.shields.io/badge/Playable-in%20your%20browser-brightgreen.svg)](#how-to-run)
[![No dependencies](https://img.shields.io/badge/Dependencies-none-blue.svg)](#how-to-run)

**Letters rot. Spell fast or they turn to mould.**

ROTWORDS is a 90-second word race on a 6×6 grid of letter tiles. Every tile decays in real time — its colour drains from fresh green to grey over about 25 seconds, and a tile left too long rots into **mould**: a blocked, dark square that slowly spreads rot to its neighbours. Spell words to score, regrow the letters you use, and scrub mould away before it eats your board.

Built for the make.fun bounty [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## The twist

Most word games give you a still board. ROTWORDS gives you a **perishable** one. Freshness is a resource: a word scored from fresh letters pays up to double (length² × freshness bonus), so the best play is fast and greedy — but every second you spend hunting, the board rots under you. Mould turns the race into a rescue: spell beside a mould tile to clear it, or watch it spread.

## How to play

1. **Click or drag** touching letters (any of the 8 neighbours) to spell a word of 3+ letters.
2. Press **Enter** or **Submit** to score it: points = word length² × (1 + average freshness).
3. Used letters **regrow fresh** with new letters. Unused letters keep rotting.
4. A tile at zero freshness becomes **mould ✚**: blocked, and every few seconds it drains a neighbour. Spell a word beside mould to scrub it clean (+25 each).
5. **90 seconds.** Highest score wins. Your best words are listed at the end.

### Controls

| Input | Action |
| --- | --- |
| Click / drag letters | Spell a word (drag back to undo a letter) |
| Enter | Submit the word |
| Backspace | Undo last letter |
| Esc | Clear the word |
| R | Restart the round |
| M | Mute / unmute sound |

Sound is tiny WebAudio bleeps made in code — no sound files, and a mute button sits in the header.

## How to run

No build step, no dependencies, no network. Serve `game/` with any static server and open `index.html`:

```bash
cd game
python3 -m http.server 8080
# open http://localhost:8080
```

Or with Node 22:

```bash
node serve.ts   # serves game/ on http://localhost:8080
```

Screenshot states are reproducible with `?shot=start`, `?shot=play`, or `?shot=end`.

## Files

```
game/
  index.html        the page: header, board, panels, overlays
  style.css         the whole look: forest board, fresh tiles, mould
  src/
    config.js       grid size, timers, scoring numbers
    words.js        the wordlist (~2,500 words) + validity check
    grid.js         tiles, decay, mould spread, scoring
    input.js        click / drag / keyboard selection
    render.js       DOM painting: tiles, rings, HUD, screens
    audio.js        WebAudio bleeps (no sound files)
    shots.js        deterministic ?shot= states for screenshots
    main.js         state machine: title -> playing -> game over
main.ts             hand-in program: copies game/ + screenshots/, writes dossier.json
screenshots/       1-start.jpg, 2-play.jpg, 3-end.jpg (real renders, 1280x480)
```

## License

MIT — see [LICENSE](LICENSE).
