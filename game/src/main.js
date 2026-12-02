// main.js — ROTWORDS: the state machine and the game loop.
// Phases: title -> playing -> over. Everything time-based (decay, mould
// spread, the 90-second timer) lives in the loop below; grid.js owns the
// board rules, input.js the selection, render.js the painting, audio.js
// the bleeps. A ?shot=start|play|end URL freezes time for screenshots.
import { CONFIG } from './config.js';
import { isWord, wordCount } from './words.js';
import {
  createGrid,
  makeRng,
  mouldCount,
  tickDecay,
  tickMouldSpread,
  wordOf,
  scoreWord,
  refreshTiles,
  clearMouldBeside,
} from './grid.js';
import { Selection, attachPointerInput } from './input.js';
import { SoundBank } from './audio.js';
import * as render from './render.js';
import { applyShot } from './shots.js';

const rng = makeRng((Date.now() % 2147483647) || 1);
const sounds = new SoundBank();

const state = {
  phase: 'title',
  grid: createGrid(rng),
  selection: new Selection(),
  score: 0,
  found: [],
  timeLeft: CONFIG.ROUND_SECONDS,
  word: '',
  mould: 0,
  frozen: false,
  feedback: '',
  feedbackKind: 'info',
  lastWholeSecond: CONFIG.ROUND_SECONDS,
};

const gridEl = document.getElementById('grid');
render.buildGrid(gridEl, state.grid);

function syncWord() {
  state.word = wordOf(state.grid, state.selection.path);
  render.paintWordBar(state);
}

function say(message, kind = 'info') {
  state.feedback = message;
  state.feedbackKind = kind;
  render.showFeedback(message, kind);
}

/** Start (or restart) a 90-second round. */
function startRound() {
  sounds.ensure();
  state.grid = createGrid(rng);
  state.selection.clear();
  state.score = 0;
  state.found = [];
  state.timeLeft = CONFIG.ROUND_SECONDS;
  state.lastWholeSecond = CONFIG.ROUND_SECONDS;
  state.mould = 0;
  state.phase = 'playing';
  render.buildGrid(gridEl, state.grid);
  render.hideOverlays();
  syncWord();
  render.paintBestList(state);
  say('Spell a word — fresh letters pay double!');
}

/** Submit the selected word, if it is a word. */
function submitWord() {
  if (state.phase !== 'playing') return;
  const word = state.word;
  if (word.length < CONFIG.MIN_WORD_LEN) {
    say(`Too short — words need ${CONFIG.MIN_WORD_LEN}+ letters.`, 'bad');
    sounds.bad();
    return;
  }
  if (!isWord(word)) {
    say(`"${word}" is not in the wordlist — try another path.`, 'bad');
    sounds.bad();
    return;
  }
  const path = [...state.selection.path];
  const points = scoreWord(state.grid, path);
  const cleared = clearMouldBeside(state.grid, path, rng);
  refreshTiles(state.grid, path, rng);
  state.score += points + cleared * CONFIG.MOULD_CLEAR_BONUS;
  state.found.push({ word, points: points + cleared * CONFIG.MOULD_CLEAR_BONUS });
  state.selection.clear();
  syncWord();
  render.paintBestList(state);
  sounds.good();
  if (cleared > 0) sounds.clear();
  say(
    cleared > 0
      ? `${word} +${points} — and you scrubbed ${cleared} mould! (+${cleared * CONFIG.MOULD_CLEAR_BONUS})`
      : `${word} +${points} — fresh letters pay double!`,
    'good',
  );
}

/** The timer hit zero: show the game-over screen. */
function endRound() {
  state.phase = 'over';
  state.timeLeft = 0;
  state.selection.clear();
  syncWord();
  sounds.over();
  render.showEnd(state);
  say(`Time! You scored ${state.score}.`, 'info');
}

attachPointerInput(gridEl, state.grid, state.selection, () => {
  sounds.ensure();
  sounds.pick(state.selection.length);
  syncWord();
});

document.getElementById('submit-btn').addEventListener('click', () => {
  sounds.ensure();
  submitWord();
});
document.getElementById('undo-btn').addEventListener('click', () => {
  state.selection.undo();
  syncWord();
});
document.getElementById('restart-btn').addEventListener('click', startRound);
document.getElementById('start-btn').addEventListener('click', startRound);
document.getElementById('play-again-btn').addEventListener('click', startRound);

const muteBtn = document.getElementById('mute-btn');
muteBtn.addEventListener('click', () => {
  sounds.ensure();
  const muted = sounds.toggleMute();
  muteBtn.textContent = muted ? '🔇 Muted' : '🔊 Sound';
  muteBtn.setAttribute('aria-pressed', String(muted));
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    sounds.ensure();
    submitWord();
  } else if (event.key === 'Backspace') {
    state.selection.undo();
    syncWord();
    event.preventDefault();
  } else if (event.key === 'Escape') {
    state.selection.clear();
    syncWord();
  } else if (event.key === 'r' || event.key === 'R') {
    if (state.phase !== 'title') startRound();
  } else if (event.key === 'm' || event.key === 'M') {
    muteBtn.click();
  }
});

// ---- screenshot shots: ?shot=start|play|end freezes time ----
// The title card names the wordlist size even when a shot hides the card.
document.getElementById('wordlist-size').textContent = String(wordCount());
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot && applyShot(state, shot)) {
  state.frozen = true;
  state.mould = mouldCount(state.grid);
  render.hideOverlays();
  syncWord();
  render.paintBestList(state);
  if (state.feedback) render.showFeedback(state.feedback, state.feedbackKind);
  if (state.phase === 'title') render.showTitle(wordCount());
  if (state.phase === 'over') render.showEnd(state);
  render.paintTiles(gridEl, state.grid, state.selection);
  render.paintHud(state);
} else {
  render.showTitle(wordCount());
  render.paintTiles(gridEl, state.grid, state.selection);
  render.paintHud(state);
  say('Letters rot. Spell fast or they turn to mould.');
}

// ---- the loop: decay, mould spread, timer, repaint ----
let last = performance.now();
let paintAccumulator = 0;
function loop(now) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (state.phase === 'playing' && !state.frozen) {
    state.timeLeft -= dt;
    const before = mouldCount(state.grid);
    tickDecay(state.grid, dt);
    tickMouldSpread(state.grid, dt, rng);
    const after = mouldCount(state.grid);
    if (after > before) sounds.mould();
    state.mould = after;
    const whole = Math.max(0, Math.ceil(state.timeLeft));
    if (whole !== state.lastWholeSecond) {
      state.lastWholeSecond = whole;
      if (whole <= CONFIG.LOW_TIME_SECONDS && whole > 0) sounds.tick();
    }
    if (state.timeLeft <= 0) endRound();
  }
  paintAccumulator += dt;
  if (paintAccumulator >= 0.1) {
    paintAccumulator = 0;
    render.paintTiles(gridEl, state.grid, state.selection);
    render.paintHud(state);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
