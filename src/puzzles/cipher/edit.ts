import { ALPHABET } from "../../core/letters.ts";
import { MAX_TEXT, shiftedKey, usedLetters } from "./logic.ts";
import type { CipherData, CipherKind } from "./logic.ts";

const keepUsed = (data: CipherData): CipherData => {
  const used = usedLetters(data);
  return { ...data, given: [...data.given].filter((c) => used.includes(c)).join("") };
};

export function setText(data: CipherData, text: string): CipherData {
  const next = text.slice(0, MAX_TEXT);
  return next === data.text ? data : keepUsed({ ...data, text: next });
}

/** Every letter gets a different one, never itself. */
export function randomKey(random: () => number): string {
  const key = [...ALPHABET];
  // Sattolo's shuffle: one single cycle, so no letter stays in its place.
  for (let i = key.length - 1; i > 0; i--) {
    const j = Math.floor(random() * i);
    [key[i], key[j]] = [key[j]!, key[i]!];
  }
  return key.join("");
}

/** Another kind of cipher, with a key that fits it. Between letters and signs the key stays. */
export function setKind(data: CipherData, kind: CipherKind, random: () => number): CipherData {
  if (kind === data.kind) return data;
  if (kind === "shift") return { ...data, kind, key: shiftedKey(1 + Math.floor(random() * 25)), given: "" };
  return { ...data, kind, key: data.kind === "shift" ? randomKey(random) : data.key };
}

export function setShift(data: CipherData, by: number): CipherData {
  return data.kind === "shift" && Number.isInteger(by) && by >= 1 && by <= 25 ? { ...data, key: shiftedKey(by) } : data;
}

export function newKey(data: CipherData, random: () => number): CipherData {
  return data.kind === "shift" ? data : { ...data, key: randomKey(random) };
}

/** Reveals a plain letter from the start, or hides it again. */
export function toggleGiven(data: CipherData, letter: string): CipherData {
  if (data.kind === "shift" || !usedLetters(data).includes(letter)) return data;
  const given = data.given.includes(letter) ? data.given.replace(letter, "") : [...ALPHABET].filter((c) => c === letter || data.given.includes(c)).join("");
  return { ...data, given };
}
