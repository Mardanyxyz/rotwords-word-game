// config.js — every tunable number of ROTWORDS in one place.
// Nothing here touches the DOM; main.js, grid.js and render.js read these.
export const CONFIG = {
  GRID_SIZE: 6, // 6 x 6 letter tiles
  ROT_SECONDS: 25, // a fresh tile rots to mould in ~25 seconds
  ROUND_SECONDS: 90, // one round lasts 90 seconds
  MIN_WORD_LEN: 3, // words must be at least 3 letters
  MAX_WORD_LEN: 8, // wordlist tops out at 8 letters
  MOULD_SPREAD_SECONDS: 6, // every 6 s each mould tile drains a neighbour
  MOULD_SPREAD_DRAIN: 0.3, // how much freshness a spread steals
  MOULD_CLEAR_BONUS: 25, // points for clearing a mould tile
  LOW_TIME_SECONDS: 10, // timer turns red and beeps under this
};

// Weighted letter bag: common letters appear more often, so the grid
// usually holds spellable words. Rare letters (J, Q, X, Z) stay rare.
export const LETTER_BAG =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';
