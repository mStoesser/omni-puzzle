// The input of a lock that is opened with symbols instead of text (M57): directions or colors. The code is a string
// with one letter per symbol (LOCK_SYMBOLS), so it travels like any other code. Used by the player and the editor.

import { html, nothing } from "lit-html";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { DIRECTION_ARROWS, LOCK_SYMBOLS, SYMBOL_CODE_MAX } from "../../rooms/logic.ts";
import type { LockKind } from "../../rooms/logic.ts";
import { icon } from "../icons.ts";

const NAMES: Record<LockKind, Record<string, MessageKey>> = {
  directions: { U: "roomDirUp", R: "roomDirRight", D: "roomDirDown", L: "roomDirLeft" },
  colors: { R: "roomColorRed", B: "roomColorBlue", G: "roomColorGreen", Y: "roomLockYellow", O: "roomLockOrange", P: "roomLockPurple" },
};

const HEX: Record<string, string> = { R: "#d92d20", B: "#2563eb", G: "#15803d", Y: "#f2c94c", O: "#ea7a17", P: "#8b5cf6" };

/** The name of a symbol, e.g. "Rot". */
export function symbolName(kind: LockKind, symbol: string): string {
  const key = NAMES[kind][symbol];
  return key ? t(key) : symbol;
}

/** A symbol code as readable text: "↑ → ↓" or "Rot, Blau". */
export function symbolText(kind: LockKind, code: string): string {
  return kind === "directions" ? [...code].map((s) => DIRECTION_ARROWS[s] ?? s).join(" ") : [...code].map((s) => symbolName(kind, s)).join(", ");
}

const mark = (kind: LockKind, symbol: string) =>
  kind === "directions"
    ? html`<span class="sym-arrow" aria-hidden="true">${DIRECTION_ARROWS[symbol]}</span>`
    : html`<span class="sym-dot" style="--sym:${HEX[symbol] ?? "transparent"}" aria-hidden="true"></span>`;

const ARROW_KEYS: Record<string, string> = { ArrowUp: "U", ArrowRight: "R", ArrowDown: "D", ArrowLeft: "L" };

/**
 * One button per symbol, the sequence entered so far and a button that takes the last one back. Arrow keys and
 * Backspace work while the focus is inside. `fresh`: the next symbol starts a new sequence (after a wrong code).
 */
export function symbolCode(kind: LockKind, value: string, set: (value: string) => void, fresh = false) {
  const add = (symbol: string) => {
    const base = fresh ? "" : value;
    if (base.length < SYMBOL_CODE_MAX) set(base + symbol);
  };
  const back = () => set(fresh ? "" : value.slice(0, -1));
  const key = (e: KeyboardEvent) => {
    const symbol = kind === "directions" ? ARROW_KEYS[e.key] : undefined;
    if (!symbol && e.key !== "Backspace") return;
    e.preventDefault();
    if (symbol) add(symbol);
    else back();
  };
  return html`<div class="sym-code" role="group" aria-label=${t("roomLockCode")} @keydown=${key}>
    <div class="sym-entered">
      <p class="sym-sequence" role="status">
        ${value === ""
          ? html`<span class="hint">${t("roomLockEmpty")}</span>`
          : html`<span class="visually-hidden">${symbolText(kind, value).replace(/[↑→↓←]/g, (a) => symbolName(kind, Object.keys(DIRECTION_ARROWS).find((s) => DIRECTION_ARROWS[s] === a)!))}</span>
              ${[...value].map((s) => mark(kind, s))}`}
      </p>
      <button type="button" class="icon-button" aria-label=${t("roomLockBack")} title=${t("roomLockBack")} ?disabled=${value === ""} @click=${back}>${icon("undo", 20)}</button>
    </div>
    <div class="sym-keys ${kind}">
      ${[...LOCK_SYMBOLS[kind]].map(
        (s) => html`<button type="button" class="sym-key secondary" data-symbol=${s} aria-label=${symbolName(kind, s)} ?disabled=${!fresh && value.length >= SYMBOL_CODE_MAX} @click=${() => add(s)}>
          ${mark(kind, s)}${kind === "colors" ? html`<span aria-hidden="true">${symbolName(kind, s)}</span>` : nothing}
        </button>`,
      )}
    </div>
  </div>`;
}
