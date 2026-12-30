// Escape room editor (M55): how an item or the light of a scene looks at the start, and which switches change it.

import { html, nothing } from "lit-html";
import { t } from "../../../i18n/t.ts";
import { NORMAL, STATE_LIMITS } from "../../../rooms/compose.ts";
import type { StateChange, Stateful } from "../../../rooms/compose.ts";
import * as edit from "../../../rooms/edit.ts";
import type { EscapeRoomData } from "../../../rooms/logic.ts";
import { icon } from "../../icons.ts";
import { named } from "./names.ts";
import type { RoomEditorActions, RoomEditorModel } from "./types.ts";

type Options = {
  value: Stateful;
  states: readonly string[];
  name(state: string): string;
  /** Writes the new states into the data. */
  put(d: EscapeRoomData, next: Stateful): EscapeRoomData;
  hint: string;
};

/** A select; unknown values (from a newer app) are kept as an option of their own. */
export function select(label: string, value: string, options: readonly { value: string; text: string }[], pick: (value: string) => void) {
  const all = options.some((o) => o.value === value) ? options : [...options, { value, text: value }];
  return html`<select aria-label=${label} @change=${(e: Event) => pick((e.target as HTMLSelectElement).value)}>
    ${all.map((o) => html`<option value=${o.value} .selected=${o.value === value}>${o.text}</option>`)}
  </select>`;
}

export function stateFields(model: RoomEditorModel, actions: RoomEditorActions, options: Options) {
  const { value, put } = options;
  const { flags } = model.doc.data;
  const changes = value.changes ?? [];
  const states = options.states.map((s) => ({ value: s, text: options.name(s) }));
  const set = (next: Stateful) => actions.change((d) => put(d, next));
  const setChanges = (list: readonly StateChange[]) => set({ ...value, changes: list });
  const start = value.state ?? NORMAL;
  const add = () => {
    // The first state that differs from the current one, e.g. "open" for a closed safe.
    const last = changes.at(-1)?.state ?? start;
    const state = options.states.find((s) => s !== last && s !== NORMAL) ?? NORMAL;
    actions.change((d) => {
      // Without a switch, one is created in the same step.
      const flag = d.flags.find((f) => !changes.some((c) => c.flag === f.id)) ?? d.flags[0];
      const made = flag ? { data: d, id: flag.id } : edit.addFlag(d, t("roomEdNewFlag", { n: 1 }));
      return put(made.data, { ...value, changes: [...changes, { flag: made.id, state }] });
    });
  };
  return html`<div class="ree-states">
    <label class="ree-field">
      <span class="ree-field-label">${t("roomEdStateStart")}</span>
      ${select(t("roomEdStateStart"), start, states, (state) => set({ ...value, state }))}
    </label>
    ${changes.map(
      (c, i) => html`<div class="ree-state-row" role="group" aria-label=${t("roomEdStateChangeN", { n: i + 1 })}>
        <span class="ree-muted">${t("roomEdStateWhen")}</span>
        ${select(t("roomEdFlag"), c.flag, flags.map((f) => ({ value: f.id, text: named(f.name) })), (flag) => setChanges(changes.map((x, j) => (j === i ? { ...x, flag } : x))))}
        <span class="ree-muted">${t("roomEdStateThen")}</span>
        ${select(t("roomEdState"), c.state, states, (state) => setChanges(changes.map((x, j) => (j === i ? { ...x, state } : x))))}
        <button type="button" class="ree-icon quiet small" aria-label=${t("roomEdStateRemove", { n: i + 1 })} @click=${() => setChanges(changes.filter((_, j) => j !== i))}>${icon("close", 16)}</button>
      </div>`,
    )}
    ${changes.length < STATE_LIMITS.changes ? html`<button type="button" class="ree-small-button" @click=${add}>${icon("plus", 14)}${t("roomEdStateAdd")}</button>` : nothing}
    <p class="ree-hint">${changes.length > 1 ? t("roomEdStateOrder") : options.hint}</p>
  </div>`;
}
