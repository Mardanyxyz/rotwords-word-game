// grid.js — the letter grid: its tiles, their decay, and the mould.
// A tile is { letter, freshness (1 = fresh, 0 = rotted), mould (bool) }.
// Pure logic: no DOM here. render.js draws what this module holds.
import { CONFIG, LETTER_BAG } from './config.js';

/** Small seeded RNG (mulberry32) so screenshot shots are reproducible. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random letter, weighted toward common English letters. */
export function randomLetter(rng) {
  return LETTER_BAG[Math.floor(rng() * LETTER_BAG.length)];
}

/** Build a fresh GRID_SIZE x GRID_SIZE board of tiles. */
export function createGrid(rng) {
  const size = CONFIG.GRID_SIZE;
  const tiles = [];
  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) {
      row.push({ letter: randomLetter(rng), freshness: 1, mould: false });
    }
    tiles.push(row);
  }
  return { size, tiles, mouldTimer: 0 };
}

/** All 8 neighbours of (r, c) inside the board. */
export function neighbours(grid, r, c) {
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < grid.size && nc >= 0 && nc < grid.size) out.push([nr, nc]);
    }
  }
  return out;
}

/** Advance decay by `dt` seconds: freshness drains, spent tiles turn to mould. */
export function tickDecay(grid, dt) {
  const drain = dt / CONFIG.ROT_SECONDS;
  for (let r = 0; r < grid.size; r++) {
    for (let c = 0; c < grid.size; c++) {
      const tile = grid.tiles[r][c];
      if (tile.mould) continue;
      tile.freshness = Math.max(0, tile.freshness - drain);
      if (tile.freshness === 0) {
        tile.mould = true;
        tile.letter = '✚';
      }
    }
  }
}

/**
 * Mould spread: every MOULD_SPREAD_SECONDS each mould tile drains one random
 * fresh neighbour. Returns how many neighbours were drained (for feedback).
 */
export function tickMouldSpread(grid, dt, rng) {
  grid.mouldTimer += dt;
  if (grid.mouldTimer < CONFIG.MOULD_SPREAD_SECONDS) return 0;
  grid.mouldTimer = 0;
  let drained = 0;
  for (let r = 0; r < grid.size; r++) {
    for (let c = 0; c < grid.size; c++) {
      if (!grid.tiles[r][c].mould) continue;
      const fresh = neighbours(grid, r, c).filter(
        ([nr, nc]) => !grid.tiles[nr][nc].mould,
      );
      if (fresh.length === 0) continue;
      const [nr, nc] = fresh[Math.floor(rng() * fresh.length)];
      const victim = grid.tiles[nr][nc];
      victim.freshness = Math.max(0, victim.freshness - CONFIG.MOULD_SPREAD_DRAIN);
      if (victim.freshness === 0) {
        victim.mould = true;
        victim.letter = '✚';
      }
      drained++;
    }
  }
  return drained;
}

/** The word spelled by a path of [r, c] cells, as one string. */
export function wordOf(grid, path) {
  return path.map(([r, c]) => grid.tiles[r][c].letter).join('');
}

/** Average freshness of the tiles on a path (0..1). */
export function avgFreshness(grid, path) {
  if (path.length === 0) return 0;
  let sum = 0;
  for (const [r, c] of path) sum += grid.tiles[r][c].freshness;
  return sum / path.length;
}

/**
 * Score a word: length squared, times a freshness bonus (1 + average
 * freshness, so fresh letters pay up to double). Length 3 = 9..18 points,
 * length 6 = 36..72. Returns the points.
 */
export function scoreWord(grid, path) {
  const n = path.length;
  const bonus = 1 + avgFreshness(grid, path);
  return Math.round(n * n * bonus);
}

/** Replace the tiles on a path with fresh letters at full freshness. */
export function refreshTiles(grid, path, rng) {
  for (const [r, c] of path) {
    const tile = grid.tiles[r][c];
    tile.letter = randomLetter(rng);
    tile.freshness = 1;
    tile.mould = false;
  }
}

/**
 * Clear mould next to a submitted word: every mould tile adjacent to any
 * tile on the path becomes a fresh letter again. Returns how many cleared.
 */
export function clearMouldBeside(grid, path, rng) {
  const cleared = new Set();
  for (const [r, c] of path) {
    for (const [nr, nc] of neighbours(grid, r, c)) {
      const tile = grid.tiles[nr][nc];
      if (!tile.mould) continue;
      const key = `${nr},${nc}`;
      if (cleared.has(key)) continue;
      cleared.add(key);
      tile.mould = false;
      tile.letter = randomLetter(rng);
      tile.freshness = 1;
    }
  }
  return cleared.size;
}

/** How many mould tiles are on the board right now. */
export function mouldCount(grid) {
  let n = 0;
  for (let r = 0; r < grid.size; r++) {
    for (let c = 0; c < grid.size; c++) if (grid.tiles[r][c].mould) n++;
  }
  return n;
}
