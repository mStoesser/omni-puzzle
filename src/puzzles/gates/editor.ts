import { html } from "lit-html";
import { live } from "lit-html/directives/live.js";
import type { EditorContext } from "../../core/types.ts";
import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import { icon } from "../../ui/icons.ts";
import { stepper } from "../../ui/components/grid-editor.ts";
import { addGate, addLamp, randomize, removeGate, removeLamp, setDark, setGate, setLamp, setSwitches } from "./edit.ts";
import { GATE_TYPES, LIMITS, depths, findProblems, initState, nameOf } from "./logic.ts";
import type { GateType, GatesData, Problem, Source } from "./logic.ts";
import { GATE_NAMES, boardBox, boardLayers } from "./render.ts";

const PROBLEM_TEXT: Record<Problem["code"], MessageKey> = {
  "too-deep": "gtProblemDeep",
  "unused-switch": "gtProblemSwitch",
  "unused-gate": "gtProblemGate",
  "already-solved": "gtProblemSolved",
  unsolvable: "gtProblemUnsolvable",
};

export function problems(data: GatesData): string[] {
  return findProblems(data).map((p) => t(PROBLEM_TEXT[p.code], { name: p.name ?? "", max: LIMITS.maxDepth }));
}

export function renderEditor(ctx: EditorContext<GatesData>) {
  const { data } = ctx;
  const update = (next: GatesData) => {
    if (next !== data) ctx.update(next);
  };
  const value = (e: Event) => (e.currentTarget as HTMLSelectElement).value;
  const options = (from: number, to: number, chosen: Source) => Array.from({ length: to - from }, (_, i) => html`<option value=${from + i} ?selected=${from + i === chosen}>${nameOf(data, from + i)}</option>`);
  /** Everything before this gate; a wire may only come from there. */
  const sources = (before: number, chosen: Source, label: string, set: (s: Source) => void) => html`<select aria-label=${label} .value=${live(String(chosen))} @change=${(e: Event) => set(Number(value(e)))}>
    <optgroup label=${t("gtSwitches")}>${options(0, data.switches, chosen)}</optgroup>
    ${before > data.switches ? html`<optgroup label=${t("gtGates")}>${options(data.switches, before, chosen)}</optgroup>` : null}
  </select>`;
  const all = data.switches + data.gates.length;
  const tooDeep = Math.max(...depths(data)) > 20;
  return html`
    <div class="form-editor gt-edit">
      <style>
        .gt-edit .gt-rows { display: grid; gap: var(--kk-space-2); margin: 0; padding: 0; list-style: none; }
        .gt-edit .gt-rows li { display: flex; flex-wrap: wrap; gap: var(--kk-space-2); align-items: center; padding: var(--kk-space-2) var(--kk-space-3); border: 1px solid var(--kk-line); border-radius: var(--kk-radius-md); }
        .gt-edit .gt-rows b { min-width: 1.4em; }
        .gt-edit select { flex: 1 1 56px; min-width: 0; min-height: 44px; padding: 0 var(--kk-space-2); border: 1px solid var(--kk-line); border-radius: var(--kk-radius-md); background: var(--kk-surface-2); color: var(--kk-text); font: inherit; }
        .gt-edit .gt-kind { flex-grow: 2; flex-basis: 88px; }
        .gt-edit h3 { margin: 0; font-size: 1rem; }
        .gt-edit .form-board { max-height: 60dvh; }
      </style>
      <p class="hint">${t("gtEditorHint")}</p>
      ${tooDeep ? null : html`<svg class="form-board" viewBox=${boardBox(data)} role="img" aria-label=${t("gtEditorBoard")}>${boardLayers(data, initState(data).on, ctx.theme, undefined, true)}</svg>`}
      <div class="size-controls">${stepper(t("gtSwitches"), data.switches, { min: LIMITS.minSwitches, max: LIMITS.maxSwitches }, (n) => update(setSwitches(data, n)))}</div>
      <h3>${t("gtGates")}</h3>
      <ol class="gt-rows">
        ${data.gates.map((gate, i) => {
          const name = nameOf(data, data.switches + i);
          return html`<li>
            <b>${name}</b>
            <select class="gt-kind" aria-label=${t("gtType", { name })} .value=${live(gate.type)} @change=${(e: Event) => update(setGate(data, i, { type: value(e) as GateType }))}>
              ${GATE_TYPES.map((type) => html`<option value=${type} ?selected=${type === gate.type}>${t(GATE_NAMES[type])}</option>`)}
            </select>
            ${gate.from.map((from, slot) => sources(data.switches + i, from, t("gtInput", { name, n: slot + 1 }), (source) => update(setGate(data, i, { input: { slot, source } }))))}
            <button type="button" class="secondary icon-button" aria-label=${t("gtRemoveGate", { name })} ?disabled=${data.gates.length === 1} @click=${() => update(removeGate(data, i))}>${icon("trash", 18)}</button>
          </li>`;
        })}
      </ol>
      <div class="form-actions"><button type="button" class="secondary" ?disabled=${data.gates.length >= LIMITS.maxGates} @click=${() => update(addGate(data))}>${t("gtAddGate")}</button></div>
      <h3>${t("gtLamps")}</h3>
      <ol class="gt-rows">
        ${data.lamps.map(
          (lamp, i) => html`<li>
            <b>${i + 1}</b>
            ${sources(all, lamp.from, t("gtLampFrom", { n: i + 1 }), (from) => update(setLamp(data, i, { from })))}
            <select class="gt-kind" aria-label=${t("gtLampGoal", { n: i + 1 })} .value=${live(lamp.on ? "on" : "off")} @change=${(e: Event) => update(setLamp(data, i, { on: value(e) === "on" }))}>
              <option value="on" ?selected=${lamp.on}>${t("gtGoalOn")}</option>
              <option value="off" ?selected=${!lamp.on}>${t("gtGoalOff")}</option>
            </select>
            <button type="button" class="secondary icon-button" aria-label=${t("gtRemoveLamp", { n: i + 1 })} ?disabled=${data.lamps.length === 1} @click=${() => update(removeLamp(data, i))}>${icon("trash", 18)}</button>
          </li>`,
        )}
      </ol>
      <div class="form-actions"><button type="button" class="secondary" ?disabled=${data.lamps.length >= LIMITS.maxLamps} @click=${() => update(addLamp(data))}>${t("gtAddLamp")}</button></div>
      <div class="form-choice">
        <label><input type="checkbox" .checked=${data.dark === true} @change=${(e: Event) => update(setDark(data, (e.currentTarget as HTMLInputElement).checked))} />${t("gtDark")}</label>
      </div>
      <div class="form-actions"><button type="button" class="secondary" @click=${() => update(randomize(data, Math.random))}>${t("gtRandom")}</button></div>
    </div>
  `;
}
