import { ALPHABET, isLetter, plainLetters } from "../../core/letters.ts";

// Cipher: a text whose letters were replaced, to be read again. Either the alphabet is shifted (Caesar) or every letter
// has any other one or a secret sign. The key is part of the data: hints, checking and rebuilding need it. So a cipher is
// a puzzle, not a safe place for a secret.

export type CipherKind = "shift" | "letters" | "signs";
export const KINDS: readonly CipherKind[] = ["shift", "letters", "signs"];

export type CipherData = {
  /** The text as its author wrote it; `plainLetters` makes the letters to decipher from it. */
  text: string;
  kind: CipherKind;
  /** The cipher letter of every plain letter A–Z. For "shift" the alphabet, moved on. */
  key: string;
  /** Plain letters known from the start, in alphabetical order; always empty for "shift". */
  given: string;
};

/** The plain letter the player gives every cipher letter A–Z; "." = none. */
export type CipherState = { guess: string };

/** What a cipher letter stands for ("" = clear), or by how much the alphabet is shifted. */
export type CipherMove = { cipher: string; plain: string } | { shift: number };

export const MAX_TEXT = 400;
export const MIN_LETTERS = 3;

export type ProblemCode = "too-short" | "not-encrypted" | "all-given";

/** The alphabet moved on by `by`: with 1, A becomes B. */
export function shiftedKey(by: number): string {
  return ALPHABET.slice(by) + ALPHABET.slice(0, by);
}

/** The plain letters that occur, in alphabetical order. */
export function usedLetters(data: Pick<CipherData, "text">): string {
  const plain = plainLetters(data.text);
  return [...ALPHABET].filter((c) => plain.includes(c)).join("");
}

export const encode = (key: string, plain: string) => key[ALPHABET.indexOf(plain)]!;
export const decode = (key: string, cipher: string) => ALPHABET[key.indexOf(cipher)]!;

/** The text as it is shown: cipher letters and everything that is no letter. */
export function cipherText(data: CipherData): string {
  return [...plainLetters(data.text)].map((c) => (isLetter(c) ? encode(data.key, c) : c)).join("");
}

/** How often a cipher letter occurs, the most frequent first. */
export function frequencies(data: CipherData): [letter: string, count: number][] {
  const counts = new Map<string, number>();
  for (const c of cipherText(data)) if (isLetter(c)) counts.set(c, (counts.get(c) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}

export function createDefault(): CipherData {
  return { text: "", kind: "shift", key: shiftedKey(3), given: "" };
}

export function findProblems(data: CipherData): ProblemCode[] {
  const used = usedLetters(data);
  if ([...plainLetters(data.text)].filter(isLetter).length < MIN_LETTERS) return ["too-short"];
  if (data.kind !== "signs" && [...used].every((c) => encode(data.key, c) === c)) return ["not-encrypted"];
  if ([...used].every((c) => data.given.includes(c))) return ["all-given"];
  return [];
}

export function validate(raw: unknown): CipherData {
  const data = parseDraft(raw);
  const problems = findProblems(data);
  if (problems.length > 0) throw new Error(`invalid puzzle: ${problems.join(", ")}`);
  return data;
}

/** Checks only the structure and returns a clean copy; editor drafts may still have problems. */
export function parseDraft(raw: unknown): CipherData {
  const { text, kind, key, given } = (raw ?? {}) as Partial<Record<keyof CipherData, unknown>>;
  if (typeof text !== "string" || text.length > MAX_TEXT) throw new Error("text");
  if (!KINDS.includes(kind as CipherKind)) throw new Error("kind");
  if (typeof key !== "string" || [...key].sort().join("") !== ALPHABET) throw new Error("key");
  if (kind === "shift" && key !== shiftedKey(ALPHABET.indexOf(key[0]!))) throw new Error("shift");
  if (typeof given !== "string" || [...ALPHABET].filter((c) => given.includes(c)).join("") !== given) throw new Error("given");
  if (kind === "shift" && given !== "") throw new Error("given");
  return { text, kind: kind as CipherKind, key, given };
}

export function initState(data: CipherData): CipherState {
  if (data.kind === "shift") return { guess: ALPHABET };
  return { guess: [...ALPHABET].map((c) => (isGiven(data, c) ? decode(data.key, c) : ".")).join("") };
}

/** Whether the meaning of this cipher letter is known from the start. */
export function isGiven(data: CipherData, cipher: string): boolean {
  return data.given.includes(decode(data.key, cipher));
}

/** By how much the player shifted the alphabet (only for "shift"). */
export const shiftOf = (state: CipherState) => state.guess.indexOf("A");

export function applyMove(data: CipherData, state: CipherState, move: CipherMove): CipherState | null {
  // Moves also come from links and the server, so nothing about them is certain.
  const { shift, cipher, plain } = (move ?? {}) as { shift?: unknown; cipher?: unknown; plain?: unknown };
  if (data.kind === "shift") {
    if (typeof shift !== "number" || !Number.isInteger(shift) || shift < 0 || shift > 25 || shift === shiftOf(state)) return null;
    return { guess: shiftedKey((26 - shift) % 26) };
  }
  if (typeof cipher !== "string" || !isLetter(cipher) || typeof plain !== "string" || (plain !== "" && !isLetter(plain))) return null;
  const at = ALPHABET.indexOf(cipher);
  const next = plain || ".";
  if (isGiven(data, cipher) || data.given.includes(plain || "?") || state.guess[at] === next) return null;
  // A plain letter belongs to one cipher letter only, so it leaves the one that had it.
  return { guess: [...state.guess].map((c, i) => (i === at ? next : c === next ? "." : c)).join("") };
}

export function isSolved(data: CipherData, state: CipherState): boolean {
  return [...usedLetters(data)].every((c) => state.guess[ALPHABET.indexOf(encode(data.key, c))] === c);
}

/** The text as far as the player has read it; "_" for letters still missing. */
export function readSoFar(data: CipherData, state: CipherState): string {
  return [...cipherText(data)].map((c) => (isLetter(c) ? state.guess[ALPHABET.indexOf(c)]!.replace(".", "_") : c)).join("");
}
