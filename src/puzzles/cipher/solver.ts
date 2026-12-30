import type { Level } from "../../core/difficulty.ts";
import { ALPHABET, isLetter } from "../../core/letters.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { cipherText, decode, frequencies, initState, usedLetters } from "./logic.ts";
import type { CipherData, CipherMove, CipherState } from "./logic.ts";

/** The letters still missing or wrong, wrong ones first, then the most frequent: the first is what a hint shows. */
export function solve(data: CipherData, _limits: SolveLimits, from: CipherState = initState(data)): SolveResult<CipherMove> {
  const right = (cipher: string) => from.guess[ALPHABET.indexOf(cipher)] === decode(data.key, cipher);
  const open = frequencies(data).map(([c]) => c).filter((c) => !right(c));
  if (data.kind === "shift") {
    return { status: "solved", moves: open.length === 0 ? [] : [{ shift: data.key.charCodeAt(0) - 65 }] };
  }
  const wrong = open.filter((c) => from.guess[ALPHABET.indexOf(c)] !== ".");
  const order = [...wrong, ...open.filter((c) => !wrong.includes(c))];
  return { status: "solved", moves: order.map((cipher) => ({ cipher, plain: decode(data.key, cipher) })) };
}

/**
 * Easy: a shifted alphabet, or few letters to find. Medium: enough text per letter to go by how often it occurs and by
 * short words. Hard: short texts with many letters.
 */
export function measure(data: CipherData): Level {
  if (data.kind === "shift") return 1;
  const open = usedLetters(data).length - data.given.length;
  if (open <= 8) return 1;
  const letters = [...cipherText(data)].filter(isLetter).length;
  return letters / open >= 5 || open <= 12 ? 2 : 3;
}
