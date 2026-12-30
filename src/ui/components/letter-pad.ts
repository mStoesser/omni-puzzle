import { html } from "lit-html";
import type { TemplateResult } from "lit-html";
import { ALPHABET } from "../../core/letters.ts";
import { t } from "../../i18n/t.ts";
import { iconSvg } from "../icons.ts";
import { TOOL_ICONS } from "../tool-icons.ts";

export type LetterPadOptions = {
  /** Letters shown dimmed, e.g. those already used; they can still be pressed. */
  used?: string;
  /** The letter that is entered at the moment. */
  current?: string;
  onLetter(letter: string): void;
  onErase(): void;
};

/** Buttons A–Z and an eraser below a board, so no phone keyboard covers it. Styles: `.letter-pad` in styles.css. */
export function letterPad({ used = "", current = "", onLetter, onErase }: LetterPadOptions): TemplateResult {
  // Keeps the focus on the board, so the keyboard goes on working after a click on a letter.
  const keepFocus = (e: Event) => e.preventDefault();
  return html`<div class="letter-pad" role="group" aria-label=${t("letterPad")} @pointerdown=${keepFocus} @mousedown=${keepFocus}>
    ${[...ALPHABET].map(
      (c) => html`<button type="button" class="${used.includes(c) ? "used" : ""} ${c === current ? "current" : ""}"
        aria-label=${used.includes(c) ? t("letterPadUsed", { letter: c }) : c} @click=${() => onLetter(c)}>${c}</button>`,
    )}
    <button type="button" class="wide" aria-label=${t("letterPadErase")} @click=${onErase}>${iconSvg(TOOL_ICONS.erase, 22)}</button>
  </div>`;
}

/** The letter of a key press without Ctrl, Cmd or Alt; null for other keys. */
export function typedLetter(e: KeyboardEvent): string | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  const c = e.key.toUpperCase();
  return c.length === 1 && ALPHABET.includes(c) ? c : null;
}
