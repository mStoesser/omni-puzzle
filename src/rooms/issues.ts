// Escape room editor (M50): the check as the editor shows it. Draft problems (`draftProblems`) and the result of the
// check (`checkEscapeRoom`) become one list of issues, each with a level ("must be fixed" or a hint that does not block),
// the object it is about (for "Zeigen" and the markers in the structure and on the stage) and, where it helps, a cause.
// Neither the check nor its search change; this only sorts and explains. Pure and DOM-free.

import type { DraftProblem, DraftProblemCode } from "./edit.ts";
import type { RoomCheck, RoomProblemCode } from "./check.ts";
import type { EscapeRoomData } from "./logic.ts";
import { buildRefs, conditionRefs, effectRefs } from "./refs.ts";
import type { RefIndex } from "./refs.ts";

/** What an issue is about; null = the room as a whole. */
export type IssueTarget =
  | { kind: "scene"; id: string }
  | { kind: "spot"; scene: string; spot: string }
  | { kind: "puzzle"; id: string }
  | { kind: "lock"; id: string }
  | { kind: "view"; id: string }
  | { kind: "flag"; id: string }
  | { kind: "thing"; id: string }
  | null;

/** Hints only the editor gives: a scene without a text when entering it, or without hints. */
export type EditorHintCode = "scene-no-text" | "scene-no-hints";

export type IssueCode = DraftProblemCode | RoomProblemCode | EditorHintCode;

/**
 * Why the room cannot be won, where it can be seen from the data: a tap area appears only once a switch is on, but
 * nothing turns that switch on (`scene`: a scene that stays unreachable because of it).
 */
export type IssueCause = { flag: string; spot: { scene: string; spot: string }; scene: string | null };

export type Issue = { level: "error" | "hint"; code: IssueCode; target: IssueTarget; cause?: IssueCause };

/** The three states of the status button. */
export type CheckStatus = "problems" | "playable" | "verified";

/** The four stages of the check panel: complete, winnable, won by oneself, share. */
export type CheckStage = 1 | 2 | 3 | 4;

const SPOT_ID = /^([^/]+)\/(.+)$/;

function targetOf(kind: "scene" | "spot" | "puzzle" | "lock" | "view" | "flag" | "thing" | null, id: string | undefined): IssueTarget {
  if (kind === null || id === undefined) return null;
  if (kind === "spot") {
    const m = SPOT_ID.exec(id);
    return m ? { kind: "spot", scene: m[1]!, spot: m[2]! } : null;
  }
  return { kind, id };
}

const DRAFT_KIND: Record<DraftProblemCode, "scene" | "spot" | "puzzle" | "lock" | "view" | "flag" | "thing"> = {
  "scene-name": "scene",
  "spot-label": "spot",
  "spot-action": "spot",
  "hint-empty": "scene",
  "flag-name": "flag",
  "thing-name": "thing",
  "lock-name": "lock",
  "lock-code": "lock",
  "view-name": "view",
  "view-empty": "view",
  "puzzle-name": "puzzle",
  "puzzle-invalid": "puzzle",
};

const CHECK_KIND: Record<RoomProblemCode, "scene" | "spot" | "puzzle" | "lock" | "view" | "flag" | "thing" | null> = {
  "no-win": null,
  unwinnable: null,
  aborted: null,
  "dead-end": null,
  "scene-unreachable": "scene",
  "spot-unreachable": "spot",
  "puzzle-unreachable": "puzzle",
  "lock-unreachable": "lock",
  "view-unreachable": "view",
  "flag-unused": "flag",
  "puzzle-not-verified": "puzzle",
  "lock-code-hidden": "lock",
};

/**
 * Must be fixed: what blocks test play (draft problems) and a room that cannot be won. Everything else is a hint:
 * unreachable things, dead ends, switches that never turn on, puzzles not yet solved by their creator (publishing
 * names them), codes that appear in no text (they may be in a picture), a search that gave up.
 */
const ERROR_CODES: ReadonlySet<IssueCode> = new Set<IssueCode>(["no-win", "unwinnable"]);

/** A switch some tap area needs on, but no effect turns on: the first such one, with that tap area. */
function missingSwitch(data: EscapeRoomData, refs: RefIndex): { flag: string; spot: { scene: string; spot: string } } | null {
  for (const flag of data.flags) {
    if (effectRefs(refs, "flag", flag.id).length > 0) continue;
    const needs = conditionRefs(refs, flag.id).find((c) => c.on);
    if (needs) return { flag: flag.id, spot: { scene: needs.scene, spot: needs.spot } };
  }
  return null;
}

/**
 * All issues, errors first. `ignoredCodeHints`: locks whose "where do players learn the code?" hint the creator
 * dismissed (kept in the document's meta).
 */
export function collectIssues(data: EscapeRoomData, problems: readonly DraftProblem[], check: RoomCheck | null, ignoredCodeHints: readonly string[] = []): Issue[] {
  const issues: Issue[] = problems.map((p) => ({ level: "error", code: p.code, target: targetOf(DRAFT_KIND[p.code], p.id) }));
  const refs = buildRefs(data);
  for (const p of check?.problems ?? []) {
    if (p.code === "lock-code-hidden" && p.id !== undefined && ignoredCodeHints.includes(p.id)) continue;
    const issue: Issue = { level: ERROR_CODES.has(p.code) ? "error" : "hint", code: p.code, target: targetOf(CHECK_KIND[p.code], p.id) };
    if (p.code === "unwinnable") {
      const missing = missingSwitch(data, refs);
      if (missing) {
        const unreachable = check!.problems.find((q) => q.code === "scene-unreachable")?.id ?? null;
        issue.cause = { ...missing, scene: unreachable };
        issue.target = { kind: "flag", id: missing.flag };
      }
    }
    issues.push(issue);
  }
  for (const scene of data.scenes) {
    if (scene.text === undefined || scene.text.trim() === "") issues.push({ level: "hint", code: "scene-no-text", target: { kind: "scene", id: scene.id } });
    if (scene.hints.length === 0) issues.push({ level: "hint", code: "scene-no-hints", target: { kind: "scene", id: scene.id } });
  }
  return [...issues.filter((i) => i.level === "error"), ...issues.filter((i) => i.level === "hint")];
}

/** The status button: problems while something must be fixed, verified after an own win from the start. */
export function checkStatus(issues: readonly Issue[], verified: boolean): CheckStatus {
  if (issues.some((i) => i.level === "error")) return "problems";
  return verified ? "verified" : "playable";
}

/** The current stage: 1 while the draft is incomplete, 2 while it cannot be won, 3 until won by oneself, then 4. */
export function checkStage(problems: readonly DraftProblem[], check: RoomCheck | null, verified: boolean): CheckStage {
  if (problems.length > 0 || check === null) return 1;
  if (check.status !== "winnable") return 2;
  return verified ? 4 : 3;
}

/** A key per object for the markers: "scene:<id>", "spot:<scene>/<spot>", "lock:<id>", … */
export function targetKey(target: IssueTarget): string | null {
  if (target === null) return null;
  return target.kind === "spot" ? `spot:${target.scene}/${target.spot}` : `${target.kind}:${target.id}`;
}

/** The strongest level per object, for the markers in the structure and on the stage. */
export function issueLevels(issues: readonly Issue[]): ReadonlyMap<string, "error" | "hint"> {
  const levels = new Map<string, "error" | "hint">();
  for (const issue of issues) {
    const key = targetKey(issue.target);
    if (key === null || issue.code === "scene-no-text" || issue.code === "scene-no-hints") continue; // too quiet for a marker
    if (levels.get(key) !== "error") levels.set(key, issue.level);
  }
  return levels;
}
