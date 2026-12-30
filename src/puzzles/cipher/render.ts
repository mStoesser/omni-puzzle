import { html, svg } from "lit-html";
import { live } from "lit-html/directives/live.js";
import { ALPHABET, isLetter, plainLetters } from "../../core/letters.ts";
import { mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import { letterPad, typedLetter } from "../../ui/components/letter-pad.ts";
import { icon } from "../../ui/icons.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { cipherText, frequencies, isGiven, isSolved, readSoFar, shiftOf } from "./logic.ts";
import type { CipherData, CipherKind, CipherMove, CipherState } from "./logic.ts";

type Ctx = PlayContext<CipherData, CipherState, CipherMove>;

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".cf",
  vars: {
    "--cf-board": { light: "#f6f0e2", dark: "#24221d", theme: "board" },
    "--cf-line": { light: "#cbbf9f", dark: "#57503f", theme: "line" },
    "--cf-sign": { light: "#5e5130", dark: "#d8caa4", theme: "piece" },
    "--cf-own": { light: "#1f4fae", dark: "#93bcff", theme: "figure" },
    "--cf-same": { light: "#e4dcc3", dark: "#3a362c", theme: (c) => mix(c.board, c.figure, 0.14) },
    "--cf-chosen": { light: "#c6d6f2", dark: "#3b5180", theme: (c) => mix(c.board, c.figure, 0.32) },
  },
};

const STYLE = html`<style>
  ${paletteCss(PALETTE)}
  .cf-paper { flex: 1 1 100%; min-width: 0; max-height: 46dvh; overflow: auto; padding: var(--kk-space-3); border-radius: 8px; background: var(--cf-board); color: var(--cf-sign); }
  .cf-text { display: flex; flex-wrap: wrap; gap: 8px 12px; }
  .cf-word { display: inline-flex; flex-wrap: wrap; row-gap: 8px; max-width: 100%; }
  .cf-break { flex-basis: 100%; height: 6px; }
  .cf-other { display: grid; place-items: end center; min-width: 9px; padding-bottom: 27px; font: 700 20px/1 var(--kk-font-display, system-ui); }
  .cf .cf-slot.cf-slot.cf-slot { display: grid; grid-template-rows: 26px 24px; gap: 0; place-items: center; width: 28px; min-width: 0; min-height: 52px; padding: 1px 0; border: 0; border-radius: 5px;
                 background: transparent; color: var(--cf-sign); font: 600 16px/1 var(--kk-font-display, system-ui); }
  .cf .cf-slot b { display: grid; place-items: center; width: 21px; height: 25px; border-bottom: 2px solid var(--cf-line); color: var(--cf-own); font-size: 20px; }
  .cf .cf-slot.given b { color: var(--cf-sign); }
  .cf .cf-slot.cf-slot.cf-slot[data-mark="same"] { background: var(--cf-same); }
  .cf .cf-slot.cf-slot.cf-slot[data-mark="chosen"] { background: var(--cf-chosen); }
  .cf .cf-slot:focus-visible { outline: 3px solid var(--focus); outline-offset: -1px; }
  .cf-sign { width: 20px; height: 20px; fill: none; stroke: var(--cf-sign); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .cf-sign circle { fill: var(--cf-sign); stroke: none; }
  .cf-shift { display: flex; align-items: center; justify-content: center; gap: var(--kk-space-3, 12px); width: 100%; }
  .cf-shift output { min-width: 7em; font-weight: 700; text-align: center; font-variant-numeric: tabular-nums; }
  .board .cf-shift button { width: 56px; min-height: 48px; }
  .cf-clear { flex: 1 1 100%; margin: 0; white-space: pre-wrap; } /* solved: the original, with its umlauts */
  .cf-counts { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 14px; width: 100%; margin: 0; font-size: 13px; color: var(--kk-muted); }
  .cf-counts span { display: inline-flex; gap: 4px; align-items: center; }
  .cf-counts .cf-sign { width: 16px; height: 16px; }
  [inert] .cf-shift button { display: none; }
  @media (orientation: landscape) and (max-height: 500px) {
    .cf-paper { flex: 1 1 50%; max-height: calc(100dvh - 100px); }
    .cf-shift { flex: 0 0 240px; }
    .cf-clear { flex: 1 1 100%; margin: 0; white-space: pre-wrap; } /* solved: the original, with its umlauts */
  .cf-counts { display: none; }
  }
</style>`;

// --- Secret signs: the "pigpen" cipher. The first 18 letters are the corners and edges of a 3×3 grid, the last eight
// the angles of a cross; every second set has a dot. ---

const CROSS = ["M3 4 10 16 17 4", "M4 3 16 10 4 17", "M16 3 4 10 16 17", "M3 16 10 4 17 16"];

/** The sign of a letter on a 20×20 field. */
export function sign(letter: string) {
  const i = ALPHABET.indexOf(letter);
  if (i >= 18) {
    const [cx, cy] = [[10, 6], [7, 10], [13, 10], [10, 14]][(i - 18) % 4]!;
    return svg`<path d=${CROSS[(i - 18) % 4]!}></path>${i >= 22 ? svg`<circle cx=${cx} cy=${cy} r="2"></circle>` : null}`;
  }
  const col = i % 3;
  const row = Math.floor((i % 9) / 3);
  const d = [col > 0 && "M3 3V17", col < 2 && "M17 3V17", row > 0 && "M3 3H17", row < 2 && "M3 17H17"].filter(Boolean).join("");
  return svg`<path d=${d}></path>${i >= 9 ? svg`<circle cx="10" cy="10" r="2.2"></circle>` : null}`;
}

const shown = (kind: CipherKind, letter: string) => (kind === "signs" ? html`<svg class="cf-sign" viewBox="0 0 20 20" aria-hidden="true">${sign(letter)}</svg>` : letter);

// --- Playing: choose a cipher letter, then what it stands for. The chosen one is not part of the state. ---

let chosen: { data: CipherData; at: number } | null = null;

const chosenIn = (data: CipherData) => (chosen?.data === data ? chosen.at : null);

/** The slot itself, or another one with the same cipher letter. */
function markOf(text: string, at: number, now: number | null): string {
  if (now === null || text[at] !== text[now]) return "none";
  return at === now ? "chosen" : "same";
}

function choose(root: Element, ctx: Ctx, at: number, focus: boolean) {
  chosen = { data: ctx.data, at };
  const text = cipherText(ctx.data);
  for (const element of root.querySelectorAll<HTMLElement>(".cf-slot")) {
    const i = Number(element.dataset.i);
    element.dataset.mark = markOf(text, i, at);
    element.tabIndex = i === at ? 0 : -1;
    if (focus && i === at) element.focus();
  }
}

export function renderPlay(ctx: Ctx) {
  const { data, state } = ctx;
  const text = cipherText(data);
  const now = chosenIn(data);
  const first = [...text].findIndex(isLetter);
  const guessOf = (c: string) => state.guess[ALPHABET.indexOf(c)]!.replace(".", "");
  const shift = data.kind === "shift";
  const done = isSolved(data, state);
  const open = frequencies(data).filter(([c]) => guessOf(c) === "").length;

  const enter = (root: Element, plain: string) => {
    const at = chosenIn(data);
    if (at === null || shift) return;
    const letter = text[at]!;
    if (plain !== "" && guessOf(letter) === plain) return;
    ctx.dispatch({ cipher: letter, plain });
    if (plain === "") return;
    // On to the next letter without a meaning, so a word can be typed at one go.
    const missing = (i: number) => isLetter(text[i]!) && text[i] !== letter && (guessOf(text[i]!) === "" || guessOf(text[i]!) === plain);
    const all = [...text].map((_, i) => i);
    const next = [...all.slice(at + 1), ...all.slice(0, at)].find(missing);
    if (next !== undefined) choose(root, ctx, next, root.contains(document.activeElement) && document.activeElement !== document.body);
  };

  const slot = (c: string, i: number) => {
    const guess = guessOf(c);
    const given = !shift && isGiven(data, c);
    const name = data.kind === "signs" ? t("cfSign", { number: ALPHABET.indexOf(c) + 1 }) : c;
    return html`<button type="button" class="cf-slot ${given ? "given" : ""}" data-i=${i} data-mark=${live(shift ? "none" : markOf(text, i, now))} tabindex=${live(i === (now ?? first) ? "0" : "-1")}
      aria-label=${given ? t("cfSlotGiven", { sign: name, letter: guess }) : t("cfSlot", { sign: name, letter: guess || t("cfOpenLetter") })}
      @pointerdown=${(e: Event) => shift || choose(rootOf(e), ctx, i, false)}
      @focus=${(e: Event) => shift || chosenIn(data) === i || choose(rootOf(e), ctx, i, false)}
    ><b>${guess}</b>${shown(data.kind, c)}</button>`;
  };

  return html`
    <div class="cf wrap-board" style=${paletteStyle(PALETTE, ctx.theme)} @keydown=${(e: KeyboardEvent) => keydown(e, ctx, enter)}>
      ${STYLE}
      <div class="cf-paper">
        <div class="cf-text" role="group" aria-label=${t(shift ? "cfBoardShift" : "cipherBoard")}>${words(text).map((word) =>
          word === null ? html`<span class="cf-break"></span>` : html`<span class="cf-word">${word.map(({ c, i }) => (isLetter(c) ? slot(c, i) : html`<span class="cf-other">${c}</span>`))}</span>`)}</div>
      </div>
      ${done && plainLetters(data.text) !== data.text.toUpperCase() ? html`<p class="cf-clear">${data.text}</p>` : null}
      ${shift
        ? shifter(ctx)
        : letterPad({
            used: state.guess,
            current: now === null ? "" : guessOf(text[now]!),
            onLetter: (c) => enter(document.querySelector(".cf")!, c),
            onErase: () => enter(document.querySelector(".cf")!, ""),
          })}
      ${shift ? null : html`<p class="cf-counts">${t("cfOften")} ${frequencies(data).slice(0, 5).map(([c, n]) => html`<span>${shown(data.kind, c)} ${n}×</span>`)}</p>`}
      <p class="visually-hidden" aria-live="polite">${done ? data.text : shift ? t("cfReads", { text: readSoFar(data, state) }) : tn("cfOpen", open)}</p>
    </div>
  `;
}

const rootOf = (e: Event) => (e.currentTarget as Element).closest(".cf")!;

/** The text in words with the place of every character; null = a new line. */
function words(text: string): ({ c: string; i: number }[] | null)[] {
  const out: ({ c: string; i: number }[] | null)[] = [];
  let word: { c: string; i: number }[] = [];
  const end = () => {
    if (word.length > 0) out.push(word);
    word = [];
  };
  for (const [i, c] of [...text].entries()) {
    if (c === "\n") {
      end();
      out.push(null);
    } else if (/\s/.test(c)) end();
    else word.push({ c, i });
  }
  end();
  return out;
}

function shifter(ctx: Ctx) {
  const by = shiftOf(ctx.state);
  const set = (d: number) => ctx.dispatch({ shift: (by + d + 26) % 26 });
  return html`<div class="cf-shift" role="group" aria-label=${t("cfShift")}>
    <button type="button" class="secondary" aria-label=${t("cfShiftLess")} @click=${() => set(-1)}>${icon("chevronLeft", 22)}</button>
    <output>${by === 0 ? t("cfShiftNone") : `${ALPHABET[by]} → A`}</output>
    <button type="button" class="secondary" aria-label=${t("cfShiftMore")} @click=${() => set(1)}>${icon("chevronRight", 22)}</button>
  </div>`;
}

/** Arrow keys choose a letter, or shift the alphabet; letters fill in, Backspace and Delete clear. */
function keydown(e: KeyboardEvent, ctx: Ctx, enter: (root: Element, plain: string) => void) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const root = e.currentTarget as Element;
  const letter = typedLetter(e);
  const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
  if (ctx.data.kind === "shift") {
    if (step === undefined) return;
    ctx.dispatch({ shift: (shiftOf(ctx.state) + step + 26) % 26 });
  } else if (step !== undefined) {
    const slots = [...root.querySelectorAll<HTMLElement>(".cf-slot")];
    const at = slots.findIndex((s) => Number(s.dataset.i) === chosenIn(ctx.data));
    // Up and down: the nearest letter in the line above or below.
    const vertical = e.key === "ArrowUp" || e.key === "ArrowDown";
    const next = at < 0 ? slots[0] : vertical ? lineStep(slots, slots[at]!, step) : slots[at + step];
    if (next) choose(root, ctx, Number(next.dataset.i), true);
  } else if (letter) enter(root, letter);
  else if (e.key === "Backspace" || e.key === "Delete") enter(root, "");
  else return;
  e.preventDefault();
}

function lineStep(slots: readonly HTMLElement[], from: HTMLElement, step: number): HTMLElement | undefined {
  const here = from.getBoundingClientRect();
  const beyond = slots.map((s) => ({ s, r: s.getBoundingClientRect() })).filter(({ r }) => (r.top - here.top) * step > 10);
  const top = Math.min(...beyond.map(({ r }) => Math.abs(r.top - here.top)));
  return beyond.filter(({ r }) => Math.abs(r.top - here.top) < top + 10).sort((a, b) => Math.abs(a.r.left - here.left) - Math.abs(b.r.left - here.left))[0]?.s;
}

// Card preview (M32): the first letters or signs of the text.
export function renderPreview(data: CipherData, theme: PuzzleTheme | undefined) {
  const letters = [...cipherText(data)].filter(isLetter).slice(0, 12);
  return previewSvg(
    [0, 0, 128, 98],
    svg`<g class="cf" style=${paletteStyle(PALETTE, theme)}><style>${paletteCss(PALETTE)}
      .cfp-back { fill: var(--cf-board); } .cfp-line { stroke: var(--cf-line); stroke-width: 2; }
      .cfp-sign { fill: none; stroke: var(--cf-sign); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; } .cfp-sign circle { fill: var(--cf-sign); stroke: none; }
      .cfp-letter { fill: var(--cf-sign); font: 700 21px/1 var(--kk-font-display, system-ui), system-ui; text-anchor: middle; }</style>
      <rect class="cfp-back" width="128" height="98" rx="4"></rect>
      ${letters.map((c, i) => {
        const [x, y] = [8 + (i % 4) * 30, 8 + Math.floor(i / 4) * 29];
        return svg`${data.kind === "signs" ? svg`<g class="cfp-sign" transform="translate(${x + 1} ${y})">${sign(c)}</g>` : svg`<text class="cfp-letter" x=${x + 11} y=${y + 17}>${c}</text>`}
          <line class="cfp-line" x1=${x} y1=${y + 24} x2=${x + 22} y2=${y + 24}></line>`;
      })}</g>`,
  );
}
