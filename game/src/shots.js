// shots.js — deterministic states for the three screenshots.
// ?shot=start shows the title + how-to, ?shot=play a mid-game board with
// a word half-spelled, ?shot=end the game-over screen. A shot freezes
// decay and the timer (main.js sets state.frozen) so the render is stable.
// The letters are fixed, never random, so a re-take looks the same.
import { wordOf } from './grid.js';

/** The letters of the play shot's board, row by row (R O T S spells across). */
const PLAY_LETTERS = [
  ['S', 'T', 'A', 'L', 'E', 'M'],
  ['P', 'R', 'I', 'N', 'G', 'O'],
  ['L', 'U', 'R', 'O', 'D', 'E'],
  ['A', 'Y', 'F', 'T', 'S', 'K'],
  ['C', 'H', 'A', 'I', 'N', 'B'],
  ['M', 'O', 'S', 'S', 'Y', 'W'],
];

/** Freshness per tile in the play shot: some tiles nearly rotted, some fresh. */
const PLAY_FRESH = [
  [0.9, 0.8, 0.4, 0.7, 0.95, 0.2],
  [0.6, 0.85, 0.3, 0.9, 0.5, 0.75],
  [0.35, 0.6, 1.0, 0.95, 0.8, 0.45],
  [0.7, 0.25, 0.55, 0.9, 1.0, 0.65],
  [0.8, 0.9, 0.4, 0.7, 0.3, 0.85],
  [0.5, 0.6, 0.75, 0.85, 0.9, 0.4],
];

/**
 * Put `state` (the object main.js builds) into a screenshot state.
 * Returns true when a shot was applied, false for an unknown name.
 */
export function applyShot(state, name) {
  const grid = state.grid;
  const selection = state.selection;
  if (name === 'start') {
    state.phase = 'title';
    state.score = 0;
    state.found = [];
    state.timeLeft = 90;
    state.word = '';
    selection.clear();
    return true;
  }
  if (name === 'play') {
    state.phase = 'playing';
    state.score = 320;
    state.timeLeft = 47;
    state.found = [
      { word: 'GARDEN', points: 72 },
      { word: 'SPRING', points: 66 },
      { word: 'CHAIN', points: 48 },
      { word: 'MOSS', points: 29 },
    ];
    for (let r = 0; r < grid.size; r++) {
      for (let c = 0; c < grid.size; c++) {
        const tile = grid.tiles[r][c];
        tile.letter = PLAY_LETTERS[r][c];
        tile.freshness = PLAY_FRESH[r][c];
        tile.mould = false;
      }
    }
    // One tile already rotted to mould, top-right corner, spreading rot.
    grid.tiles[0][5].mould = true;
    grid.tiles[0][5].letter = '✚';
    grid.tiles[0][5].freshness = 0;
    // R-O-T half-spelled: the player is one letter from ROTS.
    selection.clear();
    selection.path = [[2, 2], [2, 3], [3, 3]];
    state.word = wordOf(grid, selection.path);
    state.feedback = 'GARDEN +72 — fresh letters pay double!';
    state.feedbackKind = 'good';
    return true;
  }
  if (name === 'end') {
    state.phase = 'over';
    state.score = 486;
    state.timeLeft = 0;
    state.found = [
      { word: 'GARDEN', points: 72 },
      { word: 'SPRING', points: 66 },
      { word: 'MOULDY', points: 61 },
      { word: 'CHAIN', points: 48 },
      { word: 'FRESH', points: 44 },
    ];
    for (let r = 0; r < grid.size; r++) {
      for (let c = 0; c < grid.size; c++) {
        const tile = grid.tiles[r][c];
        tile.freshness = 0.15 + ((r * 7 + c * 3) % 10) / 20;
        tile.mould = false;
      }
    }
    grid.tiles[0][5].mould = true;
    grid.tiles[0][5].letter = '✚';
    grid.tiles[0][5].freshness = 0;
    grid.tiles[5][0].mould = true;
    grid.tiles[5][0].letter = '✚';
    grid.tiles[5][0].freshness = 0;
    selection.clear();
    state.word = '';
    return true;
  }
  return false;
}
