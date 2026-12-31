import { html, render, svg } from "lit-html";
import { ref } from "lit-html/directives/ref.js";
import { keyDir } from "../../core/grid.ts";
import { detailOn, mix } from "../../core/puzzle-theme.ts";
import type { PuzzleTheme } from "../../core/puzzle-theme.ts";
import type { PlayContext } from "../../core/types.ts";
import { t, tn } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { CELL } from "../../ui/components/grid-editor.ts";
import { icon, iconSvg } from "../../ui/icons.ts";
import { paletteCss, paletteStyle } from "../../ui/palette.ts";
import type { Palette } from "../../ui/palette.ts";
import { previewSvg } from "../../ui/preview.ts";
import { TOOL_ICONS } from "../../ui/tool-icons.ts";
import { COMMANDS, goalsOf, hasCommand, isSolved, runProgram } from "./logic.ts";
import type { Command, RobotData, RobotMove, RobotState, Run } from "./logic.ts";

type Ctx = PlayContext<RobotData, RobotState, RobotMove>;

const PAD = 10;

// Colors per role (M29): defaults for light and dark, and where a puzzle theme's colors go.
export const PALETTE: Palette = {
  scope: ".rb",
  vars: {
    "--rb-board": { light: "#eef2f5", dark: "#1c242b", theme: "board" },
    "--rb-line": { light: "#cbd6de", dark: "#35424d", theme: "line" },
    "--rb-wall": { light: "#647684", dark: "#71828f", theme: "wall" },
    "--rb-wall-top": { light: "#8a9ba7", dark: "#94a4b0", theme: (c) => mix(c.wall, "#ffffff", 0.2) },
    "--rb-robot": { light: "#1f4e79", dark: "#a9d4ff", theme: "figure" },
    "--rb-face": { light: "#eaf4ff", dark: "#10283d", theme: (c) => detailOn(c.figure) },
    "--rb-trail": { light: "#2f7fd6", dark: "#5fa8f5", theme: "accent" },
    "--rb-goal": { light: "#b85c00", dark: "#ffc24d", theme: "target" },
    "--rb-done": { light: "#1d7a4c", dark: "#6fd6a0", theme: "done" },
  },
};

const BOARD_STYLE = svg`<style>
  ${paletteCss(PALETTE)}
  .rb-back { fill: var(--rb-board); }
  .rb-line { stroke: var(--rb-line); stroke-width: 2; }
  .rb-wall { fill: var(--rb-wall); }
  .rb-wall-top { fill: var(--rb-wall-top); }
  .rb-goal { fill: none; stroke: var(--rb-goal); stroke-width: 8; }
  .rb-goal-dot { fill: var(--rb-goal); }
  .rb-check { fill: var(--rb-done); }
  .rb-check-mark { fill: none; stroke: var(--rb-board); stroke-width: 9; stroke-linecap: round; stroke-linejoin: round; }
  .rb-trail { fill: none; stroke: var(--rb-trail); stroke-width: 9; stroke-linecap: round; stroke-linejoin: round; opacity: 0.55; }
  .rb-robot.moving { transition: transform var(--rb-pace, 0.3s) linear; }
  .rb-body { fill: var(--rb-robot); }
  .rb-face { fill: var(--rb-face); }
  .rb-ray { fill: none; stroke: var(--rb-robot); stroke-width: 7; stroke-linecap: round; stroke-linejoin: round; }
  @media (prefers-reduced-motion: reduce) { .rb-robot.moving { transition: none; } }
</style>`;

/** `frame`: how many steps of the run are shown (0 = the start). */
type Shown = { run?: Run; frame?: number; moving?: boolean };

const TURNS = { N: 0, E: 1, S: 2, W: 3 } as const;

export function boardLayers(data: RobotData, { run, frame = 0, moving = false }: Shown, theme: PuzzleTheme | undefined) {
  const { width, height, start } = data;
  const steps = run?.steps.slice(0, frame) ?? [];
  const path = start ? [start, ...steps] : [];
  const robot = path.at(-1);
  // Turned further and further, so a turn from west to north does not spin back three quarters.
  let turns = start ? TURNS[start.dir] : 0;
  for (const step of steps) turns += ((((TURNS[step.dir] - turns) % 4) + 5) % 4) - 1;
  const center = (p: { x: number; y: number }) => `${(p.x + 0.5) * CELL} ${(p.y + 0.5) * CELL}`;
  return svg`<g class="rb" style=${paletteStyle(PALETTE, theme)}>${BOARD_STYLE}
    <rect class="rb-back" width=${width * CELL} height=${height * CELL} rx="12"></rect>
    ${Array.from({ length: width - 1 }, (_, i) => svg`<line class="rb-line" x1=${(i + 1) * CELL} y1="0" x2=${(i + 1) * CELL} y2=${height * CELL}></line>`)}
    ${Array.from({ length: height - 1 }, (_, i) => svg`<line class="rb-line" x1="0" y1=${(i + 1) * CELL} x2=${width * CELL} y2=${(i + 1) * CELL}></line>`)}
    ${[...data.cells].map((c, i) => {
      if (c !== "#") return null;
      const [x, y] = [(i % width) * CELL, Math.floor(i / width) * CELL];
      return svg`<rect class="rb-wall" x=${x + 4} y=${y + 4} width="92" height="92" rx="12"></rect><rect class="rb-wall-top" x=${x + 12} y=${y + 12} width="76" height="16" rx="8"></rect>`;
    })}
    ${steps.length === 0 ? null : svg`<path class="rb-trail" d=${`M${path.map(center).join("L")}`}></path>`}
    ${goalsOf(data).map((g) => {
      const [cx, cy] = [(g.x + 0.5) * CELL, (g.y + 0.5) * CELL];
      return steps.some((s) => s.x === g.x && s.y === g.y)
        ? svg`<circle class="rb-check" cx=${cx} cy=${cy} r="38"></circle><path class="rb-check-mark" d="M${cx - 17} ${cy + 1}l12 13 22 -26"></path>`
        : svg`<circle class="rb-goal" cx=${cx} cy=${cy} r="33"></circle><circle class="rb-goal-dot" cx=${cx} cy=${cy} r="11"></circle>`;
    })}
    ${robot
      ? svg`<g class="rb-robot ${moving ? "moving" : ""}" style="transform: translate(${(robot.x + 0.5) * CELL}px, ${(robot.y + 0.5) * CELL}px) rotate(${turns * 90}deg)">
          <path class="rb-ray" d="M-13 -34L0 -45 13 -34"></path>
          <rect class="rb-body" x="-31" y="-25" width="62" height="56" rx="15"></rect>
          <rect class="rb-body" x="-40" y="-12" width="13" height="32" rx="6"></rect><rect class="rb-body" x="27" y="-12" width="13" height="32" rx="6"></rect>
          <circle class="rb-face" cx="-13" cy="-8" r="7"></circle><circle class="rb-face" cx="13" cy="-8" r="7"></circle>
        </g>`
      : null}
  </g>`;
}

const viewBoxOf = (data: RobotData) => [-PAD, -PAD, data.width * CELL + 2 * PAD, data.height * CELL + 2 * PAD] as const;

const STYLE = html`<style>
  .rb-play > svg { width: min(100%, 520px, 42dvh); }
  .rb-side { display: grid; gap: var(--kk-space-3); flex: 1 1 100%; min-width: 0; max-width: 460px; }
  .rb-part { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 6px; align-items: start; }
  .rb-slots { display: grid; grid-template-columns: repeat(auto-fill, minmax(44px, 1fr)); gap: 4px; }
  .board .rb-side button { min-width: 0; min-height: 44px; padding: 0; }
  .board .rb-part .rb-name.rb-name { padding: 0 4px; border: 0; background: transparent; color: var(--kk-text); font-size: 0.8125rem; font-weight: 700; text-align: left; white-space: nowrap; }
  .board .rb-slots .rb-slot.rb-slot { padding: 0; position: relative; display: grid; place-items: center; border: 1px solid var(--kk-line); border-radius: var(--kk-radius-md); background: var(--kk-surface-2); color: var(--kk-text); font: 700 1rem/1 var(--kk-font-display, system-ui); opacity: 1; }
  .board .rb-slots .rb-slot.rb-slot.empty { border-style: dashed; background: transparent; }
  .board .rb-slots .rb-slot.rb-slot.empty.caret { border: 2px solid var(--kk-brand); }
  .rb-slot.caret:not(.empty)::before { content: ""; position: absolute; left: -5px; top: 2px; bottom: 2px; width: 4px; border-radius: 2px; background: var(--kk-brand); }
  .board .rb-slots .rb-slot.rb-slot.active { background: var(--kk-brand); color: #1d1a10; }
  .board .rb-slots .rb-slot.rb-slot.failed { border: 2px solid var(--danger, #c6362f); }
  .rb-pad { display: flex; gap: 6px; }
  .board .rb-pad .rb-command.rb-command { padding: 0; flex: 1 1 0; display: grid; place-items: center; min-height: 52px; border: 1px solid var(--kk-line); border-radius: var(--kk-radius-md); background: var(--kk-surface-2); color: var(--kk-text); font: 700 1.125rem/1 var(--kk-font-display, system-ui); }
  .board .rb-side .rb-run { display: flex; gap: var(--kk-space-2); align-items: center; justify-content: center; min-height: 48px; }
  .rb-status { min-height: 1.4em; margin: 0; font-size: 0.9375rem; text-align: center; }
  .rb-status.failed { color: var(--danger, #c6362f); font-weight: 600; }
  [inert] .rb-pad, [inert] .board .rb-side .rb-run, .board[inert] .rb-side .rb-run, .board [inert] .rb-side .rb-run { display: none; }
  @media (orientation: landscape) and (max-height: 500px) {
    .rb-play > svg { flex: 0 1 auto; width: min(45%, calc(100dvh - 90px)); }
    .rb-side { flex: 1 1 0; gap: 6px; }
  }
</style>`;

const COMMAND_ICON: Partial<Record<Command, ReturnType<typeof svg>>> = {
  F: svg`<path d="M12 20V4M5 11l7-7 7 7"/>`,
  L: svg`<path d="M9 14L4 9l5-5"/><path d="M4 9h9a7 7 0 0 1 7 7v4"/>`,
  R: svg`<path d="M15 14l5-5-5-5"/><path d="M20 9h-9a7 7 0 0 0-7 7v4"/>`,
};
const COMMAND_NAME: Record<Command, MessageKey> = { F: "rbForward", L: "rbLeft", R: "rbRight", "1": "rbCallP1", "2": "rbCallP2" };
const PART_NAME: readonly MessageKey[] = ["rbMain", "rbP1", "rbP2"];

const picture = (command: Command) => (COMMAND_ICON[command] ? iconSvg(COMMAND_ICON[command], 24) : `P${command}`);

// --- Playing: the caret in the program and a running robot are not part of the state, so the board draws itself again.
// The run is only entered as a move when the robot has stopped: until then nobody knows how it ends. ---

let caret: { data: RobotData; part: number; at: number } | null = null;
let running: { state: RobotState; run: Run; frame: number; timer: number; ctx: Ctx } | null = null;

function stop() {
  if (running) clearTimeout(running.timer);
  running = null;
}

export function renderPlay(ctx: Ctx) {
  return html`<div class="rb-host" style="width: 100%" ${ref((host) => host && draw(host as HTMLElement, ctx))}></div>`;
}

/** Long runs go faster, so none takes much longer than ten seconds. */
const paceOf = (run: Run) => Math.max(30, Math.min(320, 10_000 / (run.steps.length + 1)));

function draw(host: HTMLElement, ctx: Ctx) {
  const { data, state } = ctx;
  if (running && running.state !== state) stop(); // undone, restarted, a hint or another puzzle
  if (running) running.ctx = ctx;
  const solved = isSolved(data, state);
  const busy = running !== null;
  const run = running?.run ?? (state.ran ? runProgram(data, state.program) : undefined);
  const frame = running?.frame ?? run?.steps.length ?? 0;
  const locked = solved || busy;

  const part = caret?.data === data ? caret.part : 0;
  const length = state.program[part]!.length;
  const at = caret?.data === data ? Math.min(caret.at, length) : length;
  const place = (nextPart: number, nextAt: number) => {
    caret = { data, part: nextPart, at: nextAt };
    draw(host, ctx);
  };
  const full = length >= data.slots[part]!;
  const insert = (command: Command) => {
    if (locked || full || !hasCommand(data, command)) return;
    caret = { data, part, at: at + 1 };
    ctx.dispatch({ part, at, command });
  };
  const erase = () => {
    if (locked || at === 0) return;
    caret = { data, part, at: at - 1 };
    ctx.dispatch({ part, at: at - 1, command: "" });
  };

  const tick = () => {
    if (!running) return;
    if (!host.isConnected) return stop();
    if (running.frame < running.run.steps.length) {
      running.frame++;
      running.timer = window.setTimeout(tick, paceOf(running.run));
      draw(host, running.ctx);
      return;
    }
    const { ctx: latest } = running;
    stop();
    if (latest.state.ran) draw(host, latest); // watched once more
    else latest.dispatch({ run: true });
  };
  const start = () => {
    if (locked || state.program[0] === "") return;
    const next = runProgram(data, state.program);
    running = { state, run: next, frame: 0, ctx, timer: window.setTimeout(tick, 150) };
    draw(host, ctx);
  };
  const cancel = () => {
    stop();
    draw(host, ctx);
  };
  const toggle = () => (busy ? cancel() : start());

  const key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const dir = e.key.startsWith("Arrow") ? keyDir(e.key) : null;
    const onButton = (e.target as Element).closest("button") !== null;
    if (dir === "N") insert("F");
    else if (dir === "W") insert("L");
    else if (dir === "E") insert("R");
    else if (e.key === "1" || e.key === "2") insert(e.key);
    else if (e.key === "Backspace" || e.key === "Delete") erase();
    else if (e.key === "Enter" && !onButton) toggle();
    else return;
    e.preventDefault();
  };

  const active = running && frame > 0 ? run!.steps[frame - 1] : undefined;
  const failed = !busy && run?.outcome === "crashed" ? run.failed : undefined;
  const partRow = (index: number) => {
    const commands = state.program[index]!;
    return html`<div class="rb-part" role="group" aria-label=${t(PART_NAME[index]!)}>
      <button type="button" class="rb-name" title=${t("rbToBeginning")} aria-label=${`${t(PART_NAME[index]!)}: ${t("rbToBeginning")}`} ?disabled=${locked} @click=${() => place(index, 0)}>${t(PART_NAME[index]!)}</button>
      <div class="rb-slots">${Array.from({ length: data.slots[index]! }, (_, i) => {
        const command = commands[i] as Command | undefined;
        const marks = [command ? "" : "empty", !locked && part === index && at === i ? "caret" : "", active?.part === index && active.at === i ? "active" : "", failed?.part === index && failed.at === i ? "failed" : ""];
        return html`<button type="button" class="rb-slot ${marks.join(" ")}" aria-label=${t("rbSlot", { number: i + 1, command: command ? t(COMMAND_NAME[command]) : t("rbEmpty") })} ?disabled=${locked}
          @click=${() => place(index, Math.min(i + 1, commands.length))}>${command ? picture(command) : null}</button>`;
      })}</div>
    </div>`;
  };

  render(
    html`<div class="rb-play wrap-board" @keydown=${key}>
      ${STYLE}
      <svg viewBox=${viewBoxOf(data).join(" ")} role="group" tabindex="0" aria-label=${t("robotBoard")} style="--rb-pace: ${busy ? paceOf(run!) : 0}ms">
        ${boardLayers(data, { ...(run && { run }), frame, moving: busy && frame > 0 }, ctx.theme)}
      </svg>
      <div class="rb-side">
        <p class="rb-status ${!busy && run && !solved ? "failed" : ""}" role="status">${status()}</p>
        ${[0, 1, 2].filter((i) => data.slots[i]! > 0).map(partRow)}
        <div class="rb-pad" role="group" aria-label=${t("rbCommands")}>
          ${COMMANDS.filter((c) => hasCommand(data, c)).map((c) => html`<button type="button" class="rb-command" title=${t(COMMAND_NAME[c])} aria-label=${t(COMMAND_NAME[c])} ?disabled=${locked || full} @click=${() => insert(c)}>${picture(c)}</button>`)}
          <button type="button" class="rb-command" title=${t("rbErase")} aria-label=${t("rbErase")} ?disabled=${locked || at === 0} @click=${erase}>${iconSvg(TOOL_ICONS.erase, 24)}</button>
        </div>
        <button type="button" class="rb-run" ?disabled=${solved || (!busy && state.program[0] === "")} @click=${toggle}>${icon(busy ? "close" : "play", 20)} ${t(busy ? "rbStop" : "rbRun")}</button>
      </div>
    </div>`,
    host,
  );

  function status(): string {
    if (busy) return t("rbRunning");
    if (!run) return full && !solved ? t("rbFull", { part: t(PART_NAME[part]!) }) : "";
    if (run.outcome === "done") return t("rbDone");
    if (run.outcome === "crashed") return t("rbCrashed");
    if (run.outcome === "endless") return t("rbEndless");
    return tn("rbMissing", goalsOf(data).filter((g) => !run.steps.some((s) => s.x === g.x && s.y === g.y)).length);
  }
}

/** Card preview (M32): the robot at the start. */
export function renderPreview(data: RobotData, theme: PuzzleTheme | undefined) {
  return previewSvg(viewBoxOf(data), boardLayers(data, {}, theme));
}
