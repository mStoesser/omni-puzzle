import { pick, shuffled } from "../../core/random.ts";
import type { Random } from "../../core/random.ts";
import { LIMITS, maxSigns, minSigns, rate, signsOf } from "./logic.ts";
import type { Kind, MastermindData } from "./logic.ts";
import { analyze, candidates } from "./solver.ts";

// Pure changes for the editor. Each returns the same object if nothing changes.

/** The code: from the draft, or worked out when remixing. */
export const codeOf = (data: MastermindData): string => data.code ?? analyze(data)[0] ?? signsOf(data).slice(0, data.length).padEnd(data.length, signsOf(data)[0]);

/** With this code, and the tries rated by it. */
const withCode = (data: MastermindData, code: string, tries: readonly string[] = data.tries.map((t) => t.code)): MastermindData => ({
  ...data,
  code,
  tries: tries.map((t) => ({ code: t, ...rate(code, t) })),
});

/** A code where no sign stands twice: later ones give way to the first free sign. */
function distinct(code: string, signs: string): string {
  let out = "";
  for (const [i, c] of [...code].entries()) out += out.includes(c) ? [...signs].find((s) => !out.includes(s) && !code.slice(i).includes(s)) ?? [...signs].find((s) => !out.includes(s))! : c;
  return out;
}

/** Another setting; code and tries are carried over as far as possible. */
function change(data: MastermindData, next: Pick<MastermindData, "kind" | "signs" | "length" | "repeats">): MastermindData {
  const signs = Math.min(maxSigns(next.kind), Math.max(minSigns(next), next.signs));
  const settings = { kind: next.kind, signs, length: next.length, repeats: next.repeats };
  const [from, to] = [signsOf(data), signsOf(settings)];
  const same = data.kind === next.kind;
  const move = (code: string) =>
    [...code.slice(0, next.length)].map((c) => (same && to.includes(c) ? c : to[from.indexOf(c) % to.length]!)).join("").padEnd(next.length, to[0]);
  const code = move(codeOf(data));
  return withCode({ ...settings, tries: [] }, next.repeats ? code : distinct(code, to), data.tries.map((t) => move(t.code)));
}

export const setKind = (data: MastermindData, kind: Kind) => (kind === data.kind ? data : change(data, { ...data, kind }));
export const setSigns = (data: MastermindData, signs: number) => (signs === data.signs ? data : change(data, { ...data, signs }));
export const setLength = (data: MastermindData, length: number) => (length === data.length ? data : change(data, { ...data, length }));
export const setRepeats = (data: MastermindData, repeats: boolean) => (repeats === data.repeats ? data : change(data, { ...data, repeats }));

const put = (text: string, i: number, c: string) => text.slice(0, i) + c + text.slice(i + 1);

/** Another sign in the code; where none may repeat, the two places swap. */
export function setCodeSign(data: MastermindData, at: number, sign: string): MastermindData {
  const code = codeOf(data);
  if (code[at] === sign) return data;
  const other = data.repeats ? -1 : code.indexOf(sign);
  return withCode(data, put(other >= 0 ? put(code, other, code[at]!) : code, at, sign));
}

export const setTrySign = (data: MastermindData, index: number, at: number, sign: string): MastermindData =>
  data.tries[index]!.code[at] === sign ? data : withCode(data, codeOf(data), data.tries.map((t, i) => (i === index ? put(t.code, at, sign) : t.code)));

export const addTry = (data: MastermindData): MastermindData =>
  data.tries.length >= LIMITS.maxTries ? data : withCode(data, codeOf(data), [...data.tries.map((t) => t.code), data.tries.at(-1)?.code ?? signsOf(data).slice(0, data.length).padEnd(data.length, signsOf(data)[0])]);

export const removeTry = (data: MastermindData, index: number): MastermindData => withCode(data, codeOf(data), data.tries.filter((_, i) => i !== index).map((t) => t.code));

function randomCode(data: MastermindData, random: Random): string {
  const signs = [...signsOf(data)];
  return data.repeats ? Array.from({ length: data.length }, () => pick(signs, random)).join("") : shuffled(signs, random).slice(0, data.length).join("");
}

export const otherCode = (data: MastermindData, random: Random): MastermindData => withCode(data, randomCode(data, random));

const unique = (data: MastermindData, tries: readonly string[]) => candidates(data, withCode(data, codeOf(data), tries).tries, 2).length === 1;

/** Leaves out every try that is not needed. */
export function dropNeedless(data: MastermindData): MastermindData {
  let tries = data.tries.map((t) => t.code);
  if (!unique(data, tries)) return data;
  for (let i = tries.length - 1; i >= 0; i--) {
    const less = tries.filter((_, j) => j !== i);
    if (unique(data, less)) tries = less;
  }
  return tries.length === data.tries.length ? data : withCode(data, codeOf(data), tries);
}

const SAMPLE = 12;
/** How much of the possible codes a drawn try should leave. The sharpest tries would make short but dreary puzzles. */
const LEAVE = 0.35;

/** Adds tries until only the code fits. Same object if it is unique already or there is no room for more. */
export function makeUnique(data: MastermindData, random: Random): MastermindData {
  const code = codeOf(data);
  const old = data.tries.map((t) => t.code);
  let left = candidates(data, withCode(data, code).tries);
  if (left.length === 1) return data;
  let added: string[] = [];
  while (left.length > 1 && old.length + added.length < LIMITS.maxTries) {
    // Of a few random tries the one that leaves about a third; towards the end, or without room, the one that says most.
    // Some that fit so far are among them, so the last codes fall too.
    const room = LIMITS.maxTries - old.length - added.length;
    const wanted = left.length * LEAVE ** room < 0.2 && left.length > 6 ? left.length * LEAVE : 1;
    const tests = Array.from({ length: SAMPLE }, (_, i) => (i % 3 === 0 ? pick(left, random) : randomCode(data, random))).filter((t) => t !== code && rate(code, t).right < data.length);
    let best = left;
    let bestTry = "";
    for (const test of tests) {
      const { right, near } = rate(code, test);
      const rest = left.filter((c) => {
        const r = rate(c, test);
        return r.right === right && r.near === near;
      });
      if (rest.length < left.length && (bestTry === "" || Math.abs(rest.length - wanted) < Math.abs(best.length - wanted))) [best, bestTry] = [rest, test];
    }
    if (bestTry === "") continue; // all of them said nothing new; draw again
    left = best;
    added.push(bestTry);
  }
  if (left.length > 1) return data;
  for (const t of [...added].reverse()) {
    const less = added.filter((a) => a !== t);
    if (unique(data, [...old, ...less])) added = less;
  }
  return withCode(data, code, [...old, ...added]);
}

/** New tries for this code. */
export const drawTries = (data: MastermindData, random: Random): MastermindData => makeUnique({ ...data, code: codeOf(data), tries: [] }, random);
