// Escape room editor (M56): the things to carry – the overview with one card per thing, and the card of a tap area that
// says which thing it needs.

import { html, nothing } from "lit-html";
import { t } from "../../../i18n/t.ts";
import * as edit from "../../../rooms/edit.ts";
import { ROOM_LIMITS, THING_ICONS } from "../../../rooms/logic.ts";
import type { EscapeRoomData, Scene, Spot, Thing } from "../../../rooms/logic.ts";
import { effectRefs, needRefs } from "../../../rooms/refs.ts";
import { icon } from "../../icons.ts";
import { thingIcon } from "../../thing-icons.ts";
import { card, textField } from "./fields.ts";
import { sourceChip, whereMenu } from "./inspector-objects.ts";
import { named, spotName, thingIconName } from "./names.ts";
import * as ops from "./ops.ts";
import { select } from "./states.ts";
import type { RoomEditorActions, RoomEditorModel } from "./types.ts";

/** Renames a thing, and its switch too while that still carries the name it was created with. */
function rename(d: EscapeRoomData, x: Thing, name: string): EscapeRoomData {
  const flagName = (of: string) => t("roomEdThingFlag", { name: of }).slice(0, ROOM_LIMITS.name);
  const flag = d.flags.find((f) => f.id === x.have);
  const next = edit.updateThing(d, x.id, { name });
  return flag?.name === flagName(x.name) ? edit.renameFlag(next, x.have, flagName(name)) : next;
}

function thingCard(model: RoomEditorModel, actions: RoomEditorActions, x: Thing, index: number, highlight: boolean) {
  const { data } = model.doc;
  const set = (change: Partial<Omit<Thing, "id">>, group?: string) => actions.change((d) => edit.updateThing(d, x.id, change), group);
  const flags = data.flags.map((f) => ({ value: f.id, text: named(f.name) }));
  const foundBy = effectRefs(model.refs, "flag", x.have);
  const needed = needRefs(model.refs, x.id);
  const icons = (THING_ICONS as readonly string[]).includes(x.icon) ? THING_ICONS : [...THING_ICONS, x.icon];
  return html`<section class="ree-card ree-flag ${foundBy.length === 0 ? "warn" : ""} ${highlight ? "highlight" : ""}" aria-label=${named(x.name)}>
    <div class="ree-flag-head">
      <label class="ree-field grow">
        <span class="ree-field-label">${t("roomEdName")}</span>
        <input type="text" id=${highlight ? "ree-name" : `ree-thing-name-${index}`} maxlength=${ROOM_LIMITS.name} .value=${x.name}
          @input=${(e: Event) => actions.change((d) => rename(d, x, (e.target as HTMLInputElement).value), `thing:${x.id}:name`)} />
      </label>
      <button type="button" class="ree-icon danger" aria-label=${t("roomEdRemoveThingNamed", { name: named(x.name) })} @click=${() => ops.remove(model, actions, { kind: "thing", id: x.id })}>${icon("trash", 18)}</button>
    </div>
    <div class="ree-thing-icons" role="group" aria-label=${t("roomEdThingIcon")}>
      ${icons.map(
        (id) => html`<button type="button" class="ree-thing-icon" aria-pressed=${id === x.icon ? "true" : "false"} aria-label=${thingIconName(id)} title=${thingIconName(id)} @click=${() => set({ icon: id })}>${thingIcon(id, 22)}</button>`,
      )}
    </div>
    <label class="ree-field">
      <span class="ree-field-label">${t("roomEdThingHave")}</span>
      ${select(t("roomEdThingHave"), x.have, flags, (have) => set({ have }))}
    </label>
    <dl class="ree-flag-refs">
      <dt>${t("roomEdThingFoundBy")}</dt>
      <dd>${foundBy.length === 0 ? html`<span class="ree-warn-text">${t("roomEdThingNeverFound")}</span>` : foundBy.map((s) => sourceChip(model, actions, s))}</dd>
    </dl>
    ${foundBy.length === 0 ? html`<button type="button" class="ree-small-button warn" aria-haspopup="menu" @click=${(e: Event) => whereMenu(model, actions, e, x.have)}>${t("roomEdThingWhere")}</button>` : nothing}
    <label class="ree-field">
      <span class="ree-field-label">${t("roomEdThingUsed")}</span>
      ${select(t("roomEdThingUsed"), x.used ?? "", [{ value: "", text: t("roomEdThingUsedNever") }, ...flags], (used) => set({ used: used || undefined }))}
    </label>
    ${textField(t("roomEdText"), x.text ?? "", ROOM_LIMITS.text, (text) => set({ text: text || undefined }, `thing:${x.id}:text`), { rows: 2, optional: true, hint: t("roomEdThingTextHint") })}
    <dl class="ree-flag-refs">
      <dt>${t("roomEdThingNeededIn")}</dt>
      <dd>
        ${needed.length === 0
          ? html`<span class="ree-muted">${t("roomEdThingNeededNowhere")}</span>`
          : needed.map((s) => html`<button type="button" class="ree-ref-chip" @click=${() => actions.select({ kind: "spot", ...s })}>${t("roomEdKindSpot")} · ${spotName(data, s.scene, s.spot)}</button>`)}
      </dd>
    </dl>
  </section>`;
}

export function thingsPanel(model: RoomEditorModel, actions: RoomEditorActions, highlight: string | null) {
  const things = model.doc.data.things ?? [];
  return html`
    <div class="ree-panel-head">
      <div class="ree-panel-heading">
        <p class="ree-crumb">${t("roomEdThingsRule")}</p>
        <h2 class="ree-panel-title" id="ree-panel-title">${t("roomEdThings")}</h2>
      </div>
      <button type="button" class="ree-primary-small" ?disabled=${!ops.canAddThing(model.doc.data)} @click=${() => ops.addThing(actions)}>${icon("plus", 16)}${t("roomEdAddThing")}</button>
    </div>
    ${things.length === 0 ? card(null, html`<p class="ree-hint">${t("roomEdThingsHint")}</p>`) : things.map((x, i) => thingCard(model, actions, x, i, highlight === x.id))}
  `;
}

/** "Braucht": the thing a tap area only works with, and what players read without it. */
export function needCard(model: RoomEditorModel, actions: RoomEditorActions, scene: Scene, spot: Spot) {
  const { data } = model.doc;
  const things = data.things ?? [];
  const { needs } = spot;
  const create = () => {
    // The new thing and the need for it are one step.
    const group = `new:need:${Date.now()}`;
    const id = ops.addThing(actions, false, group);
    if (!id) return;
    actions.change((d) => edit.setNeed(d, scene.id, spot.id, { thing: id }), group);
    actions.select({ kind: "things", thing: id });
  };
  return card(
    t("roomEdNeed"),
    things.length === 0
      ? html`<p class="ree-hint">${t("roomEdNeedHint")}</p>
          <button type="button" class="ree-small-button" ?disabled=${!ops.canAddThing(data)} @click=${create}>${icon("plus", 14)}${t("roomEdNeedCreate")}</button>`
      : html`<label class="ree-field">
            <span class="ree-field-label">${t("roomEdKindThing")}</span>
            ${select(t("roomEdNeed"), needs?.thing ?? "", [{ value: "", text: t("roomEdNeedNone") }, ...things.map((x) => ({ value: x.id, text: named(x.name) }))], (thing) =>
              actions.change((d) => edit.setNeed(d, scene.id, spot.id, thing ? { ...needs, thing } : null)),
            )}
          </label>
          ${needs
            ? textField(
                t("roomEdNeedText"),
                needs.text ?? "",
                ROOM_LIMITS.hint,
                (text) => actions.change((d) => edit.setNeed(d, scene.id, spot.id, { thing: needs.thing, text }), `spot:${scene.id}/${spot.id}:need`),
                { optional: true, placeholder: t("roomNeedMissing") },
              )
            : html`<p class="ree-hint">${t("roomEdNeedHint")}</p>`}`,
  );
}
