// Escape room editor (M50): the panel for a tap area, a scene ("Raum", nothing selected) and its picture ("Raumbild":
// template, own photo or built from parts, spec 4.4).

import { html, nothing } from "lit-html";
import { t } from "../../../i18n/t.ts";
import * as compose from "../../../rooms/compose.ts";
import type { ColorId, Composition, ItemPart, SurfaceSlot } from "../../../rooms/compose.ts";
import * as edit from "../../../rooms/edit.ts";
import { BUILTIN_IMAGES, ROOM_LIMITS } from "../../../rooms/logic.ts";
import type { Condition, EscapeRoomData, ImageRef, Rect, Scene, Spot } from "../../../rooms/logic.ts";
import { ROOM_TEMPLATES, templateOf } from "../../../rooms/templates.ts";
import { ROOM_VIEWBOX } from "../../room-images.ts";
import { composedPicture, itemPreview } from "../../room-parts.ts";
import { drawnPicture } from "../../room-images.ts";
import { icon } from "../../icons.ts";
import { effectChain } from "./effect-chain.ts";
import { card, miniSegment, panelHead, tabs, textField } from "./fields.ts";
import { openMenu } from "./menu.ts";
import { COLOR_NAMES, IMAGE_NAMES, SLOT_NAMES, TEMPLATE_NAMES, itemName, lightName, named, partName, stateName } from "./names.ts";
import * as ops from "./ops.ts";
import { picture } from "./picture.ts";
import { announce, composeScene, spotOnItem } from "./stage.ts";
import { stateFields } from "./states.ts";
import { needCard } from "./things.ts";
import type { PictureTab, RoomEditorActions, RoomEditorModel } from "./types.ts";

// --- Tap area ---

export function areaPanel(model: RoomEditorModel, actions: RoomEditorActions, scene: Scene, spot: Spot) {
  const key = `${scene.id}/${spot.id}`;
  const set = (change: Partial<Omit<Spot, "id">>, group?: string) => actions.change((d) => edit.updateSpot(d, scene.id, spot.id, change), group);
  const o = { kind: "spot", scene: scene.id, spot: spot.id } as const;
  // Tablet: the cards in tabs (action, visible, name); elsewhere all of them one below the other.
  return html`<div class="ree-area-panel tab-${model.areaTab}">
    ${panelHead(`${named(scene.name)} › ${t("roomEdKindSpot")}`, named(spot.label), [
      { label: t("roomEdDuplicateSpot"), icon: "copy", onClick: () => ops.duplicate(model, actions, o) },
      { label: t("roomEdRemoveSpot"), icon: "trash", danger: true, onClick: () => ops.remove(model, actions, o) },
    ])}
    <div class="ree-area-tabs">
      ${tabs(
        t("roomEdPanelSections"),
        [
          { value: "action" as const, label: t("roomEdTabAction") },
          { value: "visible" as const, label: t("roomEdVisible") },
          { value: "name" as const, label: t("roomEdName") },
        ],
        model.areaTab,
        actions.setAreaTab,
        "ree-area",
      )}
    </div>
    <div class="ree-area-cards" id="ree-area-panel" role="tabpanel" aria-labelledby="ree-area-tab-${model.areaTab}">
    <div class="ree-tab-name">${card(
      null,
      textField(t("roomEdName"), spot.label, ROOM_LIMITS.label, (label) => set({ label }, `spot:${key}:label`), { hint: t("roomEdLabelHint"), id: "ree-name" }),
    )}</div>
    <div class="ree-tab-action">${effectChain(model, actions, {
      id: `ree-action-${spot.id}`,
      title: t("roomEdWhenTapped"),
      list: spot.action,
      opening: true,
      put: (d, list) => edit.updateSpot(d, scene.id, spot.id, { action: list }),
      note: t("roomEdChainNote"),
    })}${needCard(model, actions, scene, spot)}</div>
    <div class="ree-tab-visible">${visibility(model, actions, scene, spot)}</div>
    <div class="ree-tab-name">${positionFields(spot.rect, (rect) => set({ rect }, `spot:${key}:rect`), named(spot.label))}</div>
    </div>
  </div>`;
}

/** "Sichtbar": always, or only while all conditions hold; each condition as a sentence of chips. */
function visibility(model: RoomEditorModel, actions: RoomEditorActions, scene: Scene, spot: Spot) {
  const { data } = model.doc;
  const conditional = spot.when.length > 0;
  const set = (when: Condition[]) => actions.change((d) => edit.updateSpot(d, scene.id, spot.id, { when }));
  const flagMenu = (e: Event, i: number) =>
    openMenu(
      e.currentTarget as HTMLElement,
      t("roomEdFlag"),
      data.flags.map((f) => ({ text: named(f.name), dot: "var(--kk-fx-switch)", checked: f.id === spot.when[i]!.flag, onClick: () => set(spot.when.map((c, j) => (j === i ? { ...c, flag: f.id } : c))) })),
    );
  const stateMenu = (e: Event, i: number) =>
    openMenu(e.currentTarget as HTMLElement, t("roomEdFlagState"), [
      { text: t("roomEdIsOn"), checked: spot.when[i]!.on, onClick: () => set(spot.when.map((c, j) => (j === i ? { ...c, on: true } : c))) },
      { text: t("roomEdIsOff"), checked: !spot.when[i]!.on, onClick: () => set(spot.when.map((c, j) => (j === i ? { ...c, on: false } : c))) },
    ]);
  const makeConditional = () => {
    if (data.flags.length > 0) return set([{ flag: data.flags[0]!.id, on: false }]);
    // No switch yet: create one with the condition, as one step.
    const group = `new:cond:${Date.now()}`;
    const id = ops.addFlag(actions, false, group);
    if (id) actions.change((d) => edit.updateSpot(d, scene.id, spot.id, { when: [{ flag: id, on: false }] }), group);
  };
  const counterpart = () => {
    let id = "";
    actions.change((d) => {
      const added = edit.counterpartSpot(d, scene.id, spot.id, t("roomEdCounterpartName", { name: named(spot.label) }).slice(0, ROOM_LIMITS.label));
      id = added.id;
      return added.data;
    });
    if (id) {
      actions.select({ kind: "spot", scene: scene.id, spot: id });
      announce(t("roomEdAnnounceCounterpart"));
    }
  };
  const allOff = spot.when.every((c) => !c.on);
  return html`<section class="ree-card" aria-labelledby="ree-vis-title">
    <h3 class="ree-card-title" id="ree-vis-title">${t("roomEdVisible")}</h3>
    ${miniSegment(
      t("roomEdVisibility"),
      [
        { value: "always", label: t("roomEdAlwaysShort") },
        { value: "when", label: t("roomEdOnlyWhen") },
      ],
      conditional ? "when" : "always",
      (v) => (v === "always" ? set([]) : !conditional && makeConditional()),
    )}
    ${spot.when.map(
      (c, i) => html`<div class="ree-sentence">
        <span class="ree-muted">${i === 0 ? t("roomEdFlag") : t("roomEdAndFlag")}</span>
        <button type="button" class="ree-pick" aria-haspopup="menu" aria-label=${t("roomEdPickFlag", { name: named(data.flags.find((f) => f.id === c.flag)?.name ?? "") })} @click=${(e: Event) => flagMenu(e, i)}>
          <span class="ree-dot fx-switch" aria-hidden="true"></span>${named(data.flags.find((f) => f.id === c.flag)?.name ?? "")}${icon("chevronDown", 14)}
        </button>
        <button type="button" class="ree-pick" aria-haspopup="menu" aria-label=${t("roomEdPickState", { state: t(c.on ? "roomEdIsOn" : "roomEdIsOff") })} @click=${(e: Event) => stateMenu(e, i)}>
          ${t(c.on ? "roomEdIsOn" : "roomEdIsOff")}${icon("chevronDown", 14)}
        </button>
        <button type="button" class="ree-icon quiet small" aria-label=${t("roomEdRemoveCondition")} @click=${() => set(spot.when.filter((_, j) => j !== i))}>${icon("close", 16)}</button>
      </div>`,
    )}
    ${conditional
      ? html`<div class="ree-row-actions">
          ${spot.when.length < ROOM_LIMITS.conditions && data.flags.length > 0
            ? html`<button type="button" class="ree-small-button" @click=${() => set([...spot.when, { flag: data.flags[0]!.id, on: true }])}>${icon("plus", 14)}${t("roomEdAddCondition")}</button>`
            : nothing}
          <button type="button" class="ree-small-button" @click=${counterpart}>${icon("copy", 14)}${t(allOff ? "roomEdCounterpartOn" : "roomEdCounterpart")}</button>
        </div>`
      : nothing}
  </section>`;
}

/** "Position & Größe": four fields in percent, the alternative for keyboard and screen reader. */
function positionFields(rect: Rect, set: (rect: Rect) => void, name: string) {
  const field = (label: string, key: keyof Rect) => html`<label class="ree-num">
    <span>${label}</span>
    <span class="ree-num-input">
      <input
        type="number"
        inputmode="decimal"
        step="0.5"
        min="0"
        max="100"
        .value=${String(rect[key])}
        @change=${(e: Event) => {
          const value = Number((e.target as HTMLInputElement).value);
          if (!Number.isFinite(value)) return;
          const next = edit.clampRect({ ...rect, [key]: value });
          set(next);
          (e.target as HTMLInputElement).value = String(next[key]);
          announce(t("roomEdAnnounceRect", { name, x: `${next.x} %`, y: `${next.y} %`, w: `${next.w} %`, h: `${next.h} %` }));
        }}
      />
      <span aria-hidden="true">%</span>
    </span>
  </label>`;
  return html`<details class="ree-card ree-details">
    <summary>${t("roomEdPositionSize")}</summary>
    <div class="ree-num-grid">${field("X", "x")}${field("Y", "y")}${field(t("roomEdWidth"), "w")}${field(t("roomEdHeight"), "h")}</div>
    <p class="ree-hint">${t("roomEdPositionHint")}</p>
  </details>`;
}

// --- Scene ("Raum") ---

function imageKindText(image: ImageRef): string {
  if ("builtin" in image) return `${t("roomEdSourceTemplate")} · ${t(IMAGE_NAMES[image.builtin])}`;
  if ("key" in image) return t("roomEdSourcePhoto");
  return t("roomEdSourceBuilt");
}

export function scenePanel(model: RoomEditorModel, actions: RoomEditorActions, scene: Scene) {
  const { data } = model.doc;
  const set = (change: Partial<Omit<Scene, "id" | "spots">>, group?: string) => actions.change((d) => edit.updateScene(d, scene.id, change), group);
  const o = { kind: "scene", id: scene.id } as const;
  return html`
    ${panelHead(t("roomEdKindScene"), named(scene.name), [
      { label: t("roomEdDuplicateScene"), icon: "copy", onClick: () => ops.duplicate(model, actions, o) },
      { label: t("roomEdRemoveScene"), icon: "trash", danger: true, disabled: data.scenes.length <= 1, onClick: () => ops.remove(model, actions, o) },
    ])}
    ${card(null, html`${textField(t("roomEdName"), scene.name, ROOM_LIMITS.name, (name) => set({ name }, `scene:${scene.id}:name`), { id: "ree-name" })}
      <div class="ree-source">
        <span class="ree-source-thumb" aria-hidden="true">${picture(scene.image, model.images)}</span>
        <div class="ree-source-text"><p class="ree-field-label">${t("roomEdPictureSource")}</p><p class="ree-muted">${imageKindText(scene.image)}</p></div>
        <button type="button" class="ree-link" @click=${() => actions.select({ kind: "picture", scene: scene.id, item: null })}>${t("roomEdEditPicture")}</button>
      </div>`)}
    ${card(null, textField(t("roomEdSceneText"), scene.text ?? "", ROOM_LIMITS.text, (text) => set({ text: text || undefined }, `scene:${scene.id}:text`), { rows: 3, hint: t("roomEdSceneTextHint") }))}
    ${card(
      t("roomEdLight"),
      stateFields(model, actions, {
        value: scene.light ?? {},
        states: compose.LIGHTS,
        name: lightName,
        put: (d, next) => edit.setLight(d, scene.id, next),
        hint: t("roomEdLightHint"),
      }),
    )}
    ${card(
      t("roomHints"),
      html`<p class="ree-hint">${t("roomEdHintsHint")}</p>
        <ol class="ree-hints">
          ${scene.hints.map(
            (hint, i) => html`<li>
              <input type="text" maxlength=${ROOM_LIMITS.hint} aria-label=${t("roomEdHintN", { n: i + 1 })} .value=${hint}
                @input=${(e: Event) => set({ hints: scene.hints.map((h, j) => (j === i ? (e.target as HTMLInputElement).value : h)) }, `scene:${scene.id}:hint:${i}`)} />
              <button type="button" class="ree-icon quiet small" aria-label=${t("roomEdRemoveHintN", { n: i + 1 })} @click=${() => set({ hints: scene.hints.filter((_, j) => j !== i) })}>${icon("close", 16)}</button>
            </li>`,
          )}
        </ol>
        ${scene.hints.length < ROOM_LIMITS.hints
          ? html`<button type="button" class="ree-small-button" @click=${() => set({ hints: [...scene.hints, ""] })}>${icon("plus", 14)}${t("roomEdAddHint")}</button>`
          : nothing}`,
    )}
    ${card(
      null,
      html`<div class="ree-row-actions">
        ${scene.id === data.start
          ? html`<span class="ree-start">${icon("flag", 13)}${t("roomEdIsStart")}</span>`
          : html`<button type="button" class="ree-small-button" @click=${() => actions.change((d) => ({ ...d, start: scene.id }))}>${icon("flag", 14)}${t("roomEdMakeStart")}</button>`}
        <button type="button" class="ree-small-button" ?disabled=${model.problems.length > 0} @click=${() => actions.testPlay(scene.id)}>${icon("play", 13)}${t("roomEdTestHere")}</button>
      </div>`,
    )}
  `;
}

// --- Picture ("Raumbild") ---

type Source = "template" | "photo" | "built";

const sourceOf = (image: ImageRef): Source => ("builtin" in image ? "template" : "key" in image ? "photo" : "built");

export function picturePanel(model: RoomEditorModel, actions: RoomEditorActions, scene: Scene) {
  const image = scene.image;
  const source = sourceOf(image);
  const setImage = (next: ImageRef) => actions.change((d) => edit.updateScene(d, scene.id, { image: next }));
  const choose = (s: Source) => {
    if (s === source) return;
    if (s === "template") setImage({ builtin: "study" });
    else if (s === "built") {
      // From a drawn picture: its version made of parts, so tap areas still fit (M59).
      setImage({ compose: ("builtin" in image ? templateOf(image.builtin) : null) ?? compose.newComposition() });
      actions.setMode("picture");
    } else document.getElementById("ree-upload")?.click();
  };
  return html`
    ${panelHead(`${named(scene.name)}`, t("roomEdPicture"), [], html`<button type="button" class="ree-icon quiet" aria-label=${t("roomEdBackToScene")} @click=${() => actions.select(null)}>${icon("chevronLeft", 18)}</button>`)}
    ${card(
      null,
      html`${miniSegment(
          t("roomEdPictureSource"),
          [
            { value: "template", label: t("roomEdSourceTemplate") },
            { value: "photo", label: t("roomEdSourcePhoto") },
            { value: "built", label: t("roomEdSourceBuilt") },
          ],
          source,
          choose,
        )}
        ${uploadInput(actions, true, (key) => setImage({ key }))}`,
    )}
    ${source === "template" ? templateTiles(image as { builtin: string }, setImage) : nothing}
    ${source === "photo" ? photoCard(model, image) : nothing}
    ${source === "built" ? furnishedRooms((image as { compose: Composition }).compose, (next) => {
          setImage({ compose: next });
          actions.select({ kind: "picture", scene: scene.id, item: null });
          actions.setMode("picture");
        }) : nothing}
    ${source === "built" ? composer(model, actions, `scene:${scene.id}`, (image as { compose: Composition }).compose, (d, f) => composeScene(d, scene.id, f), scene) : nothing}
  `;
}

export function uploadInput(actions: RoomEditorActions, crop: boolean, set: (key: string) => void, id = "ree-upload") {
  return html`<input
    id=${id}
    type="file"
    accept="image/*"
    class="visually-hidden"
    tabindex="-1"
    aria-hidden="true"
    @change=${async (e: Event) => {
      const input = e.target as HTMLInputElement;
      const file = input.files?.[0];
      input.value = "";
      if (!file) return;
      try {
        set(await actions.uploadImage(file, crop));
      } catch {
        // the notice is shown by the app
      }
    }}
  />`;
}

function templateTiles(image: { builtin: string }, set: (image: ImageRef) => void) {
  return card(
    t("roomEdTemplates"),
    html`<div class="ree-tiles" role="radiogroup" aria-label=${t("roomEdTemplates")}>
      ${BUILTIN_IMAGES.map(
        (id) => html`<button type="button" class="ree-tile" role="radio" aria-checked=${image.builtin === id ? "true" : "false"} @click=${() => set({ builtin: id })}>
          <svg viewBox=${ROOM_VIEWBOX} aria-hidden="true">${drawnPicture({ builtin: id })}</svg>
          <span>${t(IMAGE_NAMES[id])}</span>
        </button>`,
      )}
    </div>`,
  );
}

/** "Fertige Räume" (M59): furnished rooms to go on from, open as long as the room is empty. */
function furnishedRooms(current: Composition, set: (c: Composition) => void) {
  const pick = (c: Composition, name: string) => {
    set(c);
    announce(t("roomEdAnnounceFurnished", { name }));
  };
  const tile = (c: Composition, name: string) => html`<button type="button" class="ree-tile" @click=${() => pick(c, name)}>
    <svg viewBox=${ROOM_VIEWBOX} aria-hidden="true">${composedPicture(c)}</svg>
    <span>${name}</span>
  </button>`;
  return html`<details class="ree-card ree-details" ?open=${current.items.length === 0}>
    <summary>${t("roomEdFurnished")}</summary>
    <p class="ree-hint">${t("roomEdFurnishedHint")}</p>
    <div class="ree-tiles">
      ${ROOM_TEMPLATES.map((x) => tile(x.composition, t(TEMPLATE_NAMES[x.id])))} ${tile(compose.newComposition(), t("roomTemplateEmpty"))}
    </div>
  </details>`;
}

function photoCard(model: RoomEditorModel, image: ImageRef) {
  return card(
    t("roomEdSourcePhoto"),
    html`<div class="ree-photo">${picture(image, model.images)}<span class="ree-crop" aria-hidden="true"></span></div>
      <p class="ree-hint">${t("roomEdImageHint")}</p>
      <label class="ree-small-button" for="ree-upload" tabindex="0" role="button" @keydown=${(e: KeyboardEvent) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), document.getElementById("ree-upload")?.click())}>
        ${icon("plus", 14)}${t("roomEdUploadOther")}
      </label>`,
  );
}

// --- Built pictures (M49): walls, floor and ceiling, items ---

const WALL_SLOTS: readonly SurfaceSlot[] = ["wall", "left", "right"];
const SURFACE_SLOTS: readonly SurfaceSlot[] = ["floor", "ceiling"];

function swatches(label: string, value: string, pick: (color: ColorId) => void) {
  return html`<div class="ree-swatches" role="radiogroup" aria-label=${label}>
    ${compose.COLOR_IDS.map(
      (id) => html`<button
        type="button"
        role="radio"
        class="ree-swatch"
        style="--swatch:${compose.COLORS[id]}"
        aria-label=${t(COLOR_NAMES[id])}
        title=${t(COLOR_NAMES[id])}
        aria-checked=${id === value ? "true" : "false"}
        @click=${() => pick(id)}
      ></button>`,
    )}
  </div>`;
}

function slotField(slot: SurfaceSlot, c: Composition, set: (f: (c: Composition) => Composition) => void) {
  const current = c[slot];
  const optional = slot === "left" || slot === "right";
  const bare: Composition = { ...c, items: [] };
  return html`<fieldset class="ree-slot">
    <legend>${t(SLOT_NAMES[slot])}</legend>
    <div class="ree-parts">
      ${optional
        ? html`<button type="button" class="ree-part none" aria-pressed=${current ? "false" : "true"} @click=${() => set((x) => compose.setPart(x, slot, null))}>${t("roomEdNoSide")}</button>`
        : nothing}
      ${compose.slotParts(slot).map(
        (part) => html`<button type="button" class="ree-part" aria-pressed=${current?.part === part ? "true" : "false"} aria-label=${partName(slot, part)} title=${partName(slot, part)} @click=${() => set((x) => compose.setPart(x, slot, part))}>
          <svg viewBox=${ROOM_VIEWBOX} aria-hidden="true">${composedPicture(compose.setPart(bare, slot, part))}</svg>
        </button>`,
      )}
    </div>
    ${current ? swatches(t("roomEdColorOf", { name: t(SLOT_NAMES[slot]) }), current.color, (color) => set((x) => compose.setColor(x, slot, color))) : nothing}
  </fieldset>`;
}

/**
 * The parts of a built picture in tabs: walls, floor & ceiling, items (the selected one's card and the catalog).
 * `owner` is "scene:<id>" or "view:<id>"; `scene` is set for scenes (items there are also dragged on the stage).
 */
export function composer(model: RoomEditorModel, actions: RoomEditorActions, owner: string, c: Composition, put: (d: EscapeRoomData, f: (c: Composition) => Composition) => EscapeRoomData, scene: Scene | null) {
  const set = (f: (c: Composition) => Composition) => actions.change((d) => put(d, f));
  const sel = model.sel;
  const index = scene ? (sel?.kind === "picture" && sel.scene === scene.id ? sel.item : null) : sel?.kind === "view" && `view:${sel.id}` === owner ? sel.item : null;
  const selectItem = (i: number | null) => {
    if (scene) actions.select({ kind: "picture", scene: scene.id, item: i });
    else if (sel?.kind === "view") actions.select({ ...sel, item: i });
  };
  const item = index === null ? undefined : c.items[index];
  const full = c.items.length >= compose.COMPOSE_LIMITS.items;
  const tab: PictureTab = model.pictureTab;
  const id = `ree-compose-${owner.replace(":", "-")}`;
  const add = (part: ItemPart) => {
    const added = compose.addItem(c, part);
    if (added.index < 0) return;
    set(() => added.composition);
    selectItem(added.index);
    if (scene) actions.setMode("picture");
    announce(t("roomEdAnnounceAdded", { name: itemName(part) }));
  };
  const reorder = (step: 1 | -1) => {
    const moved = compose.reorderItem(c, index!, step);
    set(() => moved.composition);
    selectItem(moved.index);
  };
  const itemCard = item
    ? html`<section class="ree-card ree-item-card" aria-labelledby="${id}-item">
        <div class="ree-item-card-head">
          <h3 class="ree-card-title" id="${id}-item">${itemName(item.part)}</h3>
          <span class="ree-muted">${t("roomEdLayerOf", { n: index! + 1, count: c.items.length })}</span>
        </div>
        <p class="ree-field-label">${t("roomEdColor")}</p>
        ${swatches(t("roomEdColorOf", { name: itemName(item.part) }), item.color, (color) => set((x) => compose.updateItem(x, index!, { color })))}
        <label class="ree-range">
          <span class="ree-field-label">${t("roomEdItemPositionWall")}<span class="ree-muted">${Math.round(item.x)} %</span></span>
          <input type="range" min="0" max="100" step="0.5" .value=${String(item.x)}
            @input=${(e: Event) => set((x) => compose.updateItem(x, index!, { x: Number((e.target as HTMLInputElement).value) }))} />
        </label>
        ${stateFields(model, actions, {
          value: item,
          states: compose.itemStates(item.part),
          name: (state) => stateName(item.part, state),
          put: (d, states) => put(d, (x) => compose.updateItem(x, index!, { states })),
          hint: t("roomEdStateHint"),
        })}
        <div class="ree-item-actions">
          <button type="button" aria-pressed=${item.flip ? "true" : "false"} @click=${() => set((x) => compose.updateItem(x, index!, { flip: !item.flip }))}>${icon("rotate", 16)}${t("roomEdFlip")}</button>
          <button type="button" ?disabled=${index === 0} @click=${() => reorder(-1)}>${icon("chevronDown", 16)}${t("roomEdToBack")}</button>
          <button type="button" ?disabled=${index === c.items.length - 1} @click=${() => reorder(1)}>${icon("chevronUp", 16)}${t("roomEdToFront")}</button>
        </div>
        <div class="ree-item-actions two">
          ${scene ? html`<button type="button" class="brandish" @click=${() => spotOnItem(actions, scene, index!)}>${icon("plus", 16)}${t("roomEdSpotOnItem")}</button>` : nothing}
          <button type="button" class="danger" @click=${() => {
            set((x) => compose.removeItem(x, index!));
            selectItem(null);
          }}>${t("roomEdRemove")}</button>
        </div>
      </section>`
    : nothing;
  const catalog = html`<section class="ree-card" aria-labelledby="${id}-catalog">
    <div class="ree-item-card-head">
      <h3 class="ree-card-title" id="${id}-catalog">${t("roomEdAddItem")}</h3>
      <span class="ree-muted">${t("roomEdItemsFree", { n: compose.COMPOSE_LIMITS.items - c.items.length })}</span>
    </div>
    <div class="ree-catalog">
      ${compose.ITEMS.map((part) => {
        const preview = itemPreview(part);
        return html`<button type="button" class="ree-catalog-item" ?disabled=${full} aria-label=${t("roomEdAddNamed", { name: itemName(part) })} @click=${() => add(part)}>
          <svg viewBox=${preview.viewBox} aria-hidden="true">${preview.drawing}</svg>
          <span aria-hidden="true">${itemName(part)}</span>
        </button>`;
      })}
    </div>
    ${full ? html`<p class="ree-hint">${t("roomEdItemsFull", { n: compose.COMPOSE_LIMITS.items })}</p>` : nothing}
  </section>`;
  return html`<div class="ree-composer">
    ${tabs(
      t("roomEdPictureParts"),
      [
        { value: "walls" as const, label: t("roomEdTabWalls") },
        { value: "surfaces" as const, label: t("roomEdTabSurfaces") },
        { value: "items" as const, label: html`${t("roomEdTabItems")}<span class="ree-tab-count">${c.items.length}/${compose.COMPOSE_LIMITS.items}</span>` },
      ],
      tab,
      actions.setPictureTab,
      id,
    )}
    <div id="${id}-panel" role="tabpanel" aria-labelledby="${id}-tab-${tab}" class="ree-tabpanel">
      ${tab === "walls" ? card(null, html`${WALL_SLOTS.map((slot) => slotField(slot, c, set))}`) : nothing}
      ${tab === "surfaces" ? card(null, html`${SURFACE_SLOTS.map((slot) => slotField(slot, c, set))}`) : nothing}
      ${tab === "items"
        ? html`${itemCard}
            ${!item && c.items.length > 0
              ? card(
                  null,
                  html`<p class="ree-hint">${t("roomEdPickItemHint")}</p>
                    <div class="ree-chips wrap" role="group" aria-label=${t("roomEdItems")}>
                      ${c.items.map((it, i) => html`<button type="button" class="ree-chip" aria-pressed="false" @click=${() => selectItem(i)}>${itemName(it.part)}</button>`)}
                    </div>`,
                )
              : nothing}
            ${catalog}`
        : nothing}
    </div>
  </div>`;
}
