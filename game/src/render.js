// render.js — everything the player sees, drawn as DOM.
// main.js owns the game state; this module only paints it:
// the tile grid (with freshness rings), the HUD, the word bar,
// feedback line, best-words list, and the title / game-over screens.
import { CONFIG } from './config.js';

// Fresh green -> tired grey, the colour a tile fades through as it rots.
const FRESH_RGB = [125, 195, 131];
const ROTTEN_RGB = [128, 128, 120];

function mix(a, b, t) {
  return a.map((v, i) => Math.round(v + (b[i] - v[i]) * t));
}

function css(rgb) {
  return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
}

/** Build the 6x6 tile divs once; paintTiles updates them every frame. */
export function buildGrid(gridEl, grid) {
  gridEl.innerHTML = '';
  for (let r = 0; r < grid.size; r++) {
    for (let c = 0; c < grid.size; c++) {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.dataset.row = String(r);
      tile.dataset.col = String(c);
      const ring = document.createElement('div');
      ring.className = 'ring';
      const letter = document.createElement('span');
      letter.className = 'letter';
      tile.append(ring, letter);
      gridEl.append(tile);
    }
  }
}

/** Repaint every tile: letter, freshness colour + ring, mould, selection. */
export function paintTiles(gridEl, grid, selection) {
  const tiles = gridEl.children;
  for (let r = 0; r < grid.size; r++) {
    for (let c = 0; c < grid.size; c++) {
      const el = tiles[r * grid.size + c];
      const tile = grid.tiles[r][c];
      const letterEl = el.children[1];
      const ringEl = el.children[0];
      if (letterEl.textContent !== tile.letter) letterEl.textContent = tile.letter;
      el.classList.toggle('mould', tile.mould);
      el.classList.toggle('selected', selection.has(r, c));
      if (tile.mould) {
        el.style.background = '#262b26';
        ringEl.style.background = 'none';
        continue;
      }
      const f = tile.freshness;
      el.style.background = css(mix(ROTTEN_RGB, FRESH_RGB, f));
      const deg = Math.round(f * 360);
      const ringColour = f > 0.5 ? '#2f7d3a' : f > 0.25 ? '#b07d2a' : '#a33d2a';
      ringEl.style.background =
        `conic-gradient(${ringColour} ${deg}deg, rgba(0,0,0,0.18) ${deg}deg)`;
      el.classList.toggle('urgent', f < 0.25);
    }
  }
}

/** Header numbers: time left, score, words found, mould count. */
export function paintHud(state) {
  const timeEl = document.getElementById('timer');
  const secs = Math.max(0, Math.ceil(state.timeLeft));
  const mm = Math.floor(secs / 60);
  const ss = String(secs % 60).padStart(2, '0');
  timeEl.textContent = `${mm}:${ss}`;
  timeEl.classList.toggle('low', secs <= CONFIG.LOW_TIME_SECONDS && state.phase === 'playing');
  document.getElementById('score').textContent = String(state.score);
  document.getElementById('words-count').textContent = String(state.found.length);
  document.getElementById('mould-count').textContent = String(state.mould);
}

/** The word being spelled right now, plus its length. */
export function paintWordBar(state) {
  const bar = document.getElementById('word-bar');
  const word = state.word;
  bar.textContent = word === '' ? 'Pick letters…' : word;
  bar.classList.toggle('empty', word === '');
  bar.classList.toggle('short', word.length > 0 && word.length < CONFIG.MIN_WORD_LEN);
  document.getElementById('word-len').textContent =
    word === '' ? '' : `${word.length} letters`;
}

/** One-line feedback under the word bar: kind is 'good' | 'bad' | 'info'. */
export function showFeedback(message, kind = 'info') {
  const el = document.getElementById('feedback');
  el.textContent = message;
  el.dataset.kind = kind;
}

/** The ranked list of words found this round, best first. */
export function paintBestList(state) {
  const list = document.getElementById('best-list');
  list.innerHTML = '';
  const best = [...state.found].sort((a, b) => b.points - a.points).slice(0, 8);
  if (best.length === 0) {
    const li = document.createElement('li');
    li.className = 'best-empty';
    li.textContent = 'No words yet — spell your first!';
    list.append(li);
    return;
  }
  for (const entry of best) {
    const li = document.createElement('li');
    const w = document.createElement('span');
    w.className = 'best-word';
    w.textContent = entry.word;
    const p = document.createElement('span');
    p.className = 'best-points';
    p.textContent = `+${entry.points}`;
    li.append(w, p);
    list.append(li);
  }
}

/** Show the title overlay (with the how-to panel) and hide the end screen. */
export function showTitle(wordCount) {
  document.getElementById('title-screen').classList.remove('hidden');
  document.getElementById('end-screen').classList.add('hidden');
  document.getElementById('wordlist-size').textContent = String(wordCount);
}

/** Fill and show the game-over screen. */
export function showEnd(state) {
  document.getElementById('title-screen').classList.add('hidden');
  const end = document.getElementById('end-screen');
  end.classList.remove('hidden');
  document.getElementById('final-score').textContent = String(state.score);
  document.getElementById('final-words').textContent = String(state.found.length);
  const best = [...state.found].sort((a, b) => b.points - a.points);
  document.getElementById('final-best-word').textContent =
    best.length > 0 ? `${best[0].word} (+${best[0].points})` : '—';
  const list = document.getElementById('end-best-list');
  list.innerHTML = '';
  if (best.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'No words this round — the mould wins this time.';
    list.append(li);
  } else {
    for (const entry of best.slice(0, 5)) {
      const li = document.createElement('li');
      const w = document.createElement('span');
      w.className = 'best-word';
      w.textContent = entry.word;
      const p = document.createElement('span');
      p.className = 'best-points';
      p.textContent = `+${entry.points}`;
      li.append(w, p);
      list.append(li);
    }
  }
}

/** Hide both overlays (the game board is showing). */
export function hideOverlays() {
  document.getElementById('title-screen').classList.add('hidden');
  document.getElementById('end-screen').classList.add('hidden');
}
