// Entering digits and notes into a grid, as Sudoku, KenKen and Kakuro do (moved out of Sudoku in M73).

/** `cells`: one character per cell, "." = empty; `notes`: small digits per cell as bits (1 << digit). */
export type DigitState = { cells: string; notes: readonly number[] };

/** Enter a digit (0 = clear the cell), or with `note` switch a small digit on or off. */
export type DigitMove = { cell: number; digit: number; note?: true };

export type DigitRules = {
  /** The largest digit, at most 9. */
  max: number;
  /** Cells that cannot be changed. */
  fixed(cell: number): boolean;
  /** Cells that cannot hold the same digit; their notes follow. */
  peers(cell: number): readonly number[];
};

/** Null for a move that is not possible or changes nothing. Moves also come from links, so nothing about them is certain. */
export function applyDigit({ cells, notes }: DigitState, move: DigitMove, { max, fixed, peers }: DigitRules): DigitState | null {
  const { cell, digit, note } = (move ?? {}) as Partial<DigitMove>;
  if (!Number.isInteger(cell) || cell! < 0 || cell! >= cells.length || !Number.isInteger(digit) || digit! < 0 || digit! > max) return null;
  if (fixed(cell!)) return null;
  const old = cells[cell!]!;
  const setAt = (c: string) => cells.slice(0, cell) + c + cells.slice(cell! + 1);
  if (note) {
    if (old !== "." || digit === 0) return null;
    return { cells, notes: notes.map((bits, c) => (c === cell ? bits ^ (1 << digit!) : bits)) };
  }
  if (digit === 0) {
    if (old !== ".") return { cells: setAt("."), notes };
    return notes[cell!] === 0 ? null : { cells, notes: notes.map((bits, c) => (c === cell ? 0 : bits)) };
  }
  if (old === String(digit)) return null;
  const near = new Set(peers(cell!));
  return { cells: setAt(String(digit)), notes: notes.map((bits, c) => (c === cell ? 0 : near.has(c) ? bits & ~(1 << digit!) : bits)) };
}
