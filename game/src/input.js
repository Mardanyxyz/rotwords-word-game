// input.js — picking letters: click, drag, and keyboard.
// A selection is an ordered path of [row, col] cells. Rules:
//   - the first tile can be any fresh (non-mould) tile;
//   - every later tile must touch the previous one (8 directions);
//   - a tile cannot be picked twice in one word;
//   - dragging back over the previous tile undoes the last pick.
// This module owns the path; main.js owns what a submitted word does.
import { neighbours } from './grid.js';

export class Selection {
  constructor() {
    this.path = [];
  }

  get length() {
    return this.path.length;
  }

  get last() {
    return this.path.length === 0 ? null : this.path[this.path.length - 1];
  }

  has(r, c) {
    return this.path.some(([pr, pc]) => pr === r && pc === c);
  }

  /** Can (r, c) be added next? Adjacent to the last pick, not used yet. */
  canAdd(grid, r, c) {
    if (grid.tiles[r][c].mould) return false;
    if (this.has(r, c)) return false;
    if (this.path.length === 0) return true;
    const [lr, lc] = this.last;
    return neighbours(grid, lr, lc).some(([nr, nc]) => nr === r && nc === c);
  }

  /**
   * Try to extend the selection to (r, c). Dragging back onto the
   * second-to-last tile pops the last one (undo by drag). Returns true
   * when the path changed.
   */
  add(grid, r, c) {
    if (this.path.length >= 2) {
      const [pr, pc] = this.path[this.path.length - 2];
      if (pr === r && pc === c) {
        this.path.pop();
        return true;
      }
    }
    if (!this.canAdd(grid, r, c)) return false;
    this.path.push([r, c]);
    return true;
  }

  /** Drop the last picked tile (Backspace). */
  undo() {
    this.path.pop();
  }

  /** Clear the whole word. */
  clear() {
    this.path = [];
  }
}

/**
 * Wire pointer input on the grid element: pointerdown starts a word,
 * pointerover while dragging extends it, pointerup ends the drag.
 * `onChange` fires after every path change so render.js can repaint.
 * Returns a detach function.
 */
export function attachPointerInput(gridEl, grid, selection, onChange) {
  let dragging = false;

  const cellFromEvent = (event) => {
    const tile = event.target.closest('[data-row]');
    if (!tile || !gridEl.contains(tile)) return null;
    return [Number(tile.dataset.row), Number(tile.dataset.col)];
  };

  const onDown = (event) => {
    const cell = cellFromEvent(event);
    if (!cell) return;
    event.preventDefault();
    dragging = true;
    selection.clear();
    if (selection.add(grid, cell[0], cell[1])) onChange();
  };

  const onOver = (event) => {
    if (!dragging) return;
    const cell = cellFromEvent(event);
    if (!cell) return;
    if (selection.add(grid, cell[0], cell[1])) onChange();
  };

  const onUp = () => {
    dragging = false;
  };

  gridEl.addEventListener('pointerdown', onDown);
  gridEl.addEventListener('pointerover', onOver);
  window.addEventListener('pointerup', onUp);
  return () => {
    gridEl.removeEventListener('pointerdown', onDown);
    gridEl.removeEventListener('pointerover', onOver);
    window.removeEventListener('pointerup', onUp);
  };
}
