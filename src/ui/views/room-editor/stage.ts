// Escape room editor (M50): the stage (spec 4.3). The scene picture in 16:9 with the tap areas (mode "Flächen") or the
// items of a built picture (mode "Raumbild") as focusable HTML overlays in percent, a hint line and a row of chips
// (the accessible way to reach overlapping areas). Pointer Events with capture; less than 4 px movement is a click.

import { html, nothing } from "lit-html";
import { t } from "../../../i18n/t.ts";
import * as compose from "../../../rooms/compose.ts";
import type { Composition } from "../../../rooms/compose.ts";
import * as edit from "../../../rooms/edit.ts";
import { conditionsHold, EMPTY_SHARED, ROOM_LIMITS } from "../../../rooms/logic.ts";
import type { EscapeRoomData, Rect, Scene, Spot } from "../../../rooms/logic.ts";
import { referringSpots } from "../../../rooms/refs.ts";
import type { TargetKind } from "../../../rooms/refs.ts";
import { icon } from "../../icons.ts";
import { lightLayer } from "../../room-images.ts";
import { effectSentence } from "./effect-chain.ts";
import { itemName, named } from "./names.ts";
import * as ops from "./ops.ts";
import { openOutline, spotSummary } from "./outline.ts";
import { picture } from "./picture.ts";
import type { RoomEditorActions, RoomEditorModel } from "./types.ts";

// --- Announcements (aria-live) ---

/** Says something to screen readers through the live region of the editor. */
export function announce(text: string) {
  const live = document.getElementById("ree-live");
  if (!live) return;
  live.textContent = "";
  requestAnimationFrame(() => (live.textContent = text));
}

const pct = (n: number) => `${Math.round(n * 10) / 10} %`;

function announceRect(name: string, r: Rect) {
  announce(t("roomEdAnnounceRect", { name, x: pct(r.x), y: pct(r.y), w: pct(r.w), h: pct(r.h) }));
}

// --- Helpers ---

/** Changes the built picture of a scene, from the current data (dragging sends many changes in a row). */
export function composeScene(d: EscapeRoomData, sceneId: string, f: (c: Composition) => Composition): EscapeRoomData {
  const scene = d.scenes.find((s) => s.id === sceneId);
  if (!scene || !("compose" in scene.image)) return d;
  const next = f(scene.image.compose);
  return next === scene.image.compose ? d : edit.updateScene(d, sceneId, { image: { compose: next } });
}

/** The tap areas (keys "scene/spot") the selection points to, for the pink marking. */
function referring(model: RoomEditorModel): Set<string> {
  const sel = model.sel;
  if (!sel) return new Set();
  const kind: TargetKind | null = sel.kind === "lock" ? "lock" : sel.kind === "view" ? "view" : sel.kind === "puzzle" ? "puzzle" : sel.kind === "flags" && sel.flag ? "flag" : sel.kind === "things" && sel.thing ? "thing" : null;
  const id = sel.kind === "flags" ? sel.flag : sel.kind === "things" ? sel.thing : "id" in sel ? sel.id : null;
  return kind && id ? referringSpots(model.refs, kind, id) : new Set();
}

function spotAria(data: EscapeRoomData, spot: Spot): string {
  const what = spot.action.length > 0 ? spot.action.map((e) => effectSentence(data, e)).join(", ") : t("roomEdNoAction");
  return t("roomEdSpotAria", { name: named(spot.label), action: what });
}

let dragNo = 0;

type Drag =
  | { kind: "draw"; pointer: number; startX: number; startY: number; px: { x: number; y: number }; moved: boolean }
  | { kind: "move" | "resize"; pointer: number; startX: number; startY: number; px: { x: number; y: number }; moved: boolean; spot: Spot; corner: "nw" | "ne" | "sw" | "se"; group: string }
  | { kind: "item"; pointer: number; startX: number; px: { x: number; y: number }; moved: boolean; index: number; x: number; group: string };

let drag: Drag | null = null;

function percent(e: PointerEvent, box: Element) {
  const r = box.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
}

function resized(r: Rect, corner: "nw" | "ne" | "sw" | "se", dx: number, dy: number): Rect {
  let { x, y, w, h } = r;
  if (corner === "nw" || corner === "sw") {
    x += dx;
    w -= dx;
  } else w += dx;
  if (corner === "nw" || corner === "ne") {
    y += dy;
    h -= dy;
  } else h += dy;
  // Dragging past the opposite edge flips the rectangle instead of making it negative.
  if (w < 0) [x, w] = [x + w, -w];
  if (h < 0) [y, h] = [y + h, -h];
  return { x, y, w, h };
}

function previewEl(box: HTMLElement): HTMLElement {
  let el = box.querySelector<HTMLElement>(".ree-area.preview");
  if (!el) {
    el = document.createElement("div");
    el.className = "ree-area preview";
    el.setAttribute("aria-hidden", "true");
    box.append(el);
  }
  return el;
}

// --- The stage ---

export function stage(model: RoomEditorModel, actions: RoomEditorActions) {
  const { data } = model.doc;
  const scene = model.scene;
  const built = "compose" in scene.image ? scene.image.compose : null;
  const mode = built ? model.mode : "areas";
  return html`<section class="ree-stage" aria-labelledby="ree-stage-title">
    <div class="ree-stage-head">
      <button type="button" class="ree-scene-button" aria-haspopup="dialog" aria-label=${t("roomEdOpenStructureAt", { name: named(scene.name) })} @click=${() => openOutline(actions)}>${icon("grid", 16)}<span>${named(scene.name)}</span></button>
      <div class="ree-stage-name">
        <h2 id="ree-stage-title">${named(scene.name)}</h2>
        ${scene.id === data.start ? html`<span class="ree-start">${icon("flag", 13)}${t("roomEdStartBadge")}</span>` : nothing}
      </div>
      <div class="ree-seg ree-mode-switch" role="radiogroup" aria-label=${t("roomEdDragEdits")}>
        ${(["areas", "picture"] as const).map((m) => {
          const disabled = m === "picture" && !built;
          return html`<button
            type="button"
            role="radio"
            aria-checked=${mode === m ? "true" : "false"}
            tabindex=${mode === m ? "0" : "-1"}
            ?disabled=${disabled}
            title=${disabled ? t("roomEdOnlyBuilt") : nothing}
            @click=${() => actions.setMode(m)}
            @keydown=${(e: KeyboardEvent) => {
              if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && built) {
                e.preventDefault();
                actions.setMode(mode === "areas" ? "picture" : "areas");
                const group = (e.currentTarget as Element).parentElement;
                queueMicrotask(() => group?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
              }
            }}
          >
            ${icon(m === "areas" ? "grid" : "home", 15)}${t(m === "areas" ? "roomEdModeAreas" : "roomEdModePicture")}
          </button>`;
        })}
      </div>
      <button type="button" class="ree-test-here secondary" ?disabled=${model.problems.length > 0} @click=${() => actions.testPlay(scene.id)}>${icon("play", 13)}${t("roomEdTestHere")}</button>
      ${model.panelHidden ? html`<button type="button" class="ree-show-panel ree-icon" aria-label=${t("roomEdShowPanel")} title=${t("roomEdShowPanel")} @click=${() => actions.setPanelHidden(false)}>${icon("sliders", 18)}</button>` : nothing}
    </div>
    ${mode === "areas" ? areasBox(model, actions, scene) : itemsBox(model, actions, scene, built!)}
    <p class="ree-stage-hint" id="ree-stage-hint">${t(mode === "areas" ? "roomEdAreasHint" : "roomEdItemsHint")}</p>
    <p class="ree-stage-hint short" aria-hidden="true">${t(mode === "areas" ? "roomEdAreasHintShort" : "roomEdItemsHintShort")}</p>
    ${mode === "areas" ? areaChips(model, actions, scene) : itemChips(model, actions, scene, built!)}
  </section>`;
}

/** Keys on the whole stage: N, Ctrl+D, Delete, Escape. Arrow keys are handled by the focused overlay. */
function stageKey(e: KeyboardEvent, model: RoomEditorModel, actions: RoomEditorActions) {
  if (e.defaultPrevented || e.altKey) return;
  const sel = model.sel;
  const mod = e.ctrlKey || e.metaKey;
  if (!mod && !e.shiftKey && e.key.toLowerCase() === "n") {
    e.preventDefault();
    ops.addSpotInMiddle(model, actions);
    focusSelectedSoon();
  } else if (mod && e.key.toLowerCase() === "d" && sel?.kind === "spot") {
    e.preventDefault();
    ops.duplicate(model, actions, { kind: "spot", scene: sel.scene, spot: sel.spot });
    focusSelectedSoon();
  } else if ((e.key === "Delete" || e.key === "Backspace") && sel?.kind === "spot") {
    e.preventDefault();
    ops.remove(model, actions, { kind: "spot", scene: sel.scene, spot: sel.spot });
    announce(t("roomEdAnnounceRemoved"));
    focusStageSoon();
  } else if (e.key === "Escape" && sel !== null) {
    e.preventDefault();
    actions.select(null);
    focusStageSoon();
  }
}

function focusSelectedSoon() {
  requestAnimationFrame(() => document.querySelector<HTMLElement>(".ree-box [data-selected]")?.focus());
}

function focusStageSoon() {
  requestAnimationFrame(() => document.querySelector<HTMLElement>(".ree-box")?.focus());
}

function areasBox(model: RoomEditorModel, actions: RoomEditorActions, scene: Scene) {
  const { data } = model.doc;
  const sel = model.sel;
  const selected = sel?.kind === "spot" && sel.scene === scene.id ? sel.spot : null;
  const refs = referring(model);

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || drag) return;
    const box = e.currentTarget as HTMLElement;
    const target = e.target as HTMLElement;
    const p = percent(e, box);
    const px = { x: e.clientX, y: e.clientY };
    const handle = target.closest<HTMLElement>("[data-corner]");
    const areaEl = target.closest<HTMLElement>("[data-spot]");
    const spot = areaEl ? scene.spots.find((s) => s.id === areaEl.dataset.spot) : undefined;
    if (spot) {
      const corner = (handle?.dataset.corner ?? "se") as "nw" | "ne" | "sw" | "se";
      drag = { kind: handle ? "resize" : "move", pointer: e.pointerId, startX: p.x, startY: p.y, px, moved: false, spot, corner, group: `drag:${++dragNo}` };
      if (spot.id !== selected) actions.select({ kind: "spot", scene: scene.id, spot: spot.id });
    } else {
      drag = { kind: "draw", pointer: e.pointerId, startX: p.x, startY: p.y, px, moved: false };
    }
    box.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointer || drag.kind === "item") return;
    const box = e.currentTarget as HTMLElement;
    if (!drag.moved && Math.hypot(e.clientX - drag.px.x, e.clientY - drag.px.y) < 4) return;
    drag.moved = true;
    const p = percent(e, box);
    const dx = p.x - drag.startX;
    const dy = p.y - drag.startY;
    if (drag.kind === "draw") {
      const r = edit.rectBetween(drag.startX, drag.startY, p.x, p.y);
      Object.assign(previewEl(box).style, { left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` });
      return;
    }
    const r = drag.spot.rect;
    const rect = drag.kind === "move" ? { ...r, x: r.x + dx, y: r.y + dy } : resized(r, drag.corner, dx, dy);
    const spotId = drag.spot.id;
    actions.change((d) => edit.updateSpot(d, scene.id, spotId, { rect }), drag.group);
  };
  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointer || drag.kind === "item") return;
    const done = drag;
    drag = null;
    const box = e.currentTarget as HTMLElement;
    box.querySelector(".ree-area.preview")?.remove();
    if (done.kind !== "draw") {
      if (done.moved) {
        const now = model.scene.spots.find((s) => s.id === done.spot.id);
        const latest = document.querySelector<HTMLElement>(`[data-spot="${done.spot.id}"]`);
        if (now) announceRect(named(now.label), rectOf(latest) ?? now.rect);
      }
      return;
    }
    if (!done.moved) return actions.select(null); // a click on empty space: the scene's properties
    const p = percent(e, box);
    let id = "";
    actions.change((d) => {
      const added = edit.addSpot(d, scene.id, edit.rectBetween(done.startX, done.startY, p.x, p.y), t("roomEdNewSpot", { n: scene.spots.length + 1 }));
      id = added.id;
      return added.data;
    });
    if (id) actions.select({ kind: "spot", scene: scene.id, spot: id });
  };
  const cancel = (e: PointerEvent) => {
    drag = null;
    (e.currentTarget as HTMLElement).querySelector(".ree-area.preview")?.remove();
  };
  const key = (e: KeyboardEvent, spot: Spot) => {
    const step = e.altKey ? 0.25 : 1;
    const delta: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const d = delta[e.key];
    if (!d || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const r = spot.rect;
    const rect = edit.clampRect(e.shiftKey ? { ...r, w: r.w + d[0], h: r.h + d[1] } : { ...r, x: r.x + d[0], y: r.y + d[1] });
    actions.change((data) => edit.updateSpot(data, scene.id, spot.id, { rect }), `keys:${scene.id}/${spot.id}`);
    announceRect(named(spot.label), rect);
  };

  return html`<div
    class="ree-box"
    tabindex="0"
    role="group"
    aria-label=${t("roomEdStageLabel", { name: named(scene.name) })}
    aria-describedby="ree-stage-hint"
    @pointerdown=${down}
    @pointermove=${move}
    @pointerup=${up}
    @pointercancel=${cancel}
    @keydown=${(e: KeyboardEvent) => stageKey(e, model, actions)}
  >
    ${picture(scene.image, model.images)}${lightLayer(scene, [])}
    ${scene.spots.map((s) => {
      const ref = `${scene.id}/${s.id}`;
      const isSel = s.id === selected;
      const level = model.levels.get(`spot:${ref}`);
      const hidden = !isSel && !conditionsHold(s.when, EMPTY_SHARED);
      const cls = [isSel ? "selected" : "", refs.has(ref) && !isSel ? "refers" : "", level ? "problem" : "", hidden ? "hidden" : "", model.flash === `spot:${ref}` ? "flash" : ""].join(" ");
      return html`<button
        type="button"
        class="ree-area ${cls}"
        data-spot=${s.id}
        ?data-selected=${isSel}
        style="left:${s.rect.x}%;top:${s.rect.y}%;width:${s.rect.w}%;height:${s.rect.h}%"
        aria-label=${spotAria(data, s)}
        aria-pressed=${isSel ? "true" : "false"}
        aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown"
        @keydown=${(e: KeyboardEvent) => key(e, s)}
        @focus=${() => !isSel && actions.select({ kind: "spot", scene: scene.id, spot: s.id })}
      >
        <span class="ree-pill" aria-hidden="true">${named(s.label)}</span>
        ${level ? html`<span class="ree-badge" aria-hidden="true">!</span>` : nothing}
        ${isSel ? (["nw", "ne", "sw", "se"] as const).map((c) => html`<span class="ree-handle ${c}" data-corner=${c} aria-hidden="true"></span>`) : nothing}
      </button>`;
    })}
  </div>`;
}

function rectOf(el: HTMLElement | null): Rect | null {
  if (!el) return null;
  const n = (v: string) => Number.parseFloat(v);
  return { x: n(el.style.left), y: n(el.style.top), w: n(el.style.width), h: n(el.style.height) };
}

function areaChips(model: RoomEditorModel, actions: RoomEditorActions, scene: Scene) {
  const { data } = model.doc;
  const sel = model.sel;
  const refs = referring(model);
  return html`<div class="ree-chips" role="group" aria-labelledby="ree-chips-label">
    <span class="ree-chips-label" id="ree-chips-label">${t("roomEdAreasCount", { n: scene.spots.length })}</span>
    ${scene.spots.map((s) => {
      const isSel = sel?.kind === "spot" && sel.scene === scene.id && sel.spot === s.id;
      const summary = spotSummary(data, s);
      const level = model.levels.get(`spot:${scene.id}/${s.id}`);
      const warn = summary.warn || level === "error";
      return html`<button
        type="button"
        class="ree-chip ${isSel ? "selected" : ""} ${refs.has(`${scene.id}/${s.id}`) && !isSel ? "refers" : ""} ${warn ? "warn" : ""}"
        aria-pressed=${isSel ? "true" : "false"}
        @click=${() => actions.select({ kind: "spot", scene: scene.id, spot: s.id })}
      >
        ${named(s.label)}<span class="ree-chip-meta">${summary.text}</span>${level && !summary.warn ? html`<span class="ree-chip-mark" aria-label=${t("roomEdMarkError")}>!</span>` : nothing}
      </button>`;
    })}
    <button type="button" class="ree-chip add" ?disabled=${scene.spots.length >= ROOM_LIMITS.spots} aria-keyshortcuts="N" @click=${() => ops.addSpotInMiddle(model, actions)}>
      ${icon("plus", 14)}${t("roomEdAddSpot")}
    </button>
  </div>`;
}

// --- Mode "Raumbild": items of a built picture ---

function itemsBox(model: RoomEditorModel, actions: RoomEditorActions, scene: Scene, c: Composition) {
  const sel = model.sel;
  const selected = sel?.kind === "picture" && sel.scene === scene.id ? sel.item : null;
  const selectItem = (index: number | null) => actions.select({ kind: "picture", scene: scene.id, item: index });
  const setX = (index: number, x: number, group: string) => actions.change((d) => composeScene(d, scene.id, (k) => compose.updateItem(k, index, { x })), group);

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || drag) return;
    const box = e.currentTarget as HTMLElement;
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-item]");
    if ((e.target as HTMLElement).closest(".ree-toolbar")) return;
    if (!target) {
      if (selected !== null) selectItem(null);
      return;
    }
    const index = Number(target.dataset.item);
    const item = c.items[index];
    if (!item) return;
    drag = { kind: "item", pointer: e.pointerId, startX: percent(e, box).x, px: { x: e.clientX, y: e.clientY }, moved: false, index, x: item.x, group: `drag:${++dragNo}` };
    box.setPointerCapture(e.pointerId);
    if (index !== selected) selectItem(index);
  };
  const move = (e: PointerEvent) => {
    if (!drag || drag.kind !== "item" || e.pointerId !== drag.pointer) return;
    if (!drag.moved && Math.abs(e.clientX - drag.px.x) < 4) return;
    drag.moved = true;
    setX(drag.index, drag.x + percent(e, e.currentTarget as Element).x - drag.startX, drag.group);
  };
  const up = (e: PointerEvent) => {
    if (!drag || drag.kind !== "item" || e.pointerId !== drag.pointer) return;
    const done = drag;
    drag = null;
    if (done.moved) {
      const item = model.scene.image && "compose" in model.scene.image ? model.scene.image.compose.items[done.index] : undefined;
      if (item) announce(t("roomEdAnnounceItem", { name: itemName(item.part), x: pct(item.x) }));
    }
  };
  const key = (e: KeyboardEvent, index: number, x: number, part: string) => {
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      actions.change((d) => composeScene(d, scene.id, (k) => compose.removeItem(k, index)));
      selectItem(null);
      announce(t("roomEdAnnounceRemoved"));
      focusStageSoon();
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      selectItem(null);
      focusStageSoon();
      return;
    }
    const step = e.altKey ? 0.25 : 1;
    const d = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
    if (!d) return;
    e.preventDefault();
    const to = compose.clampItemX(part, x + d);
    setX(index, to, `keys:item:${scene.id}/${index}`);
    announce(t("roomEdAnnounceItem", { name: itemName(part), x: pct(to) }));
  };

  return html`<div
    class="ree-box items"
    tabindex="0"
    role="group"
    aria-label=${t("roomEdPictureLabel", { name: named(scene.name) })}
    aria-describedby="ree-stage-hint"
    @pointerdown=${down}
    @pointermove=${move}
    @pointerup=${up}
    @pointercancel=${() => (drag = null)}
    @keydown=${(e: KeyboardEvent) => {
      if (e.key === "Escape" && selected !== null && !e.defaultPrevented) {
        e.preventDefault();
        selectItem(null);
      }
    }}
  >
    ${picture(scene.image, model.images)}${lightLayer(scene, [])}
    ${c.items.map((it, i) => {
      const r = compose.itemRect(it);
      if (!r) return nothing;
      const isSel = i === selected;
      return html`<div class="ree-item-wrap ${isSel ? "selected" : ""}" style="left:${r.x}%;top:${r.y}%;width:${r.w}%;height:${r.h}%">
        <button
          type="button"
          class="ree-item"
          data-item=${i}
          ?data-selected=${isSel}
          aria-label=${t("roomEdItemAria", { name: itemName(it.part), n: i + 1, count: c.items.length })}
          aria-pressed=${isSel ? "true" : "false"}
          aria-keyshortcuts="ArrowLeft ArrowRight Delete"
          @keydown=${(e: KeyboardEvent) => key(e, i, it.x, it.part)}
          @focus=${() => !isSel && selectItem(i)}
        ></button>
        ${isSel
          ? html`<span class="ree-side left" data-item=${i} aria-hidden="true">${icon("chevronLeft", 16)}</span>
              <span class="ree-side right" data-item=${i} aria-hidden="true">${icon("chevronRight", 16)}</span>
              ${itemToolbar(actions, scene, c, i, r.y < 18)}`
          : nothing}
      </div>`;
    })}
  </div>`;
}

/** The floating toolbar of the selected item: mirror, back, front | tap area on it, remove. */
function itemToolbar(actions: RoomEditorActions, scene: Scene, c: Composition, index: number, below: boolean) {
  const item = c.items[index]!;
  const name = itemName(item.part);
  const set = (f: (k: Composition) => Composition) => actions.change((d) => composeScene(d, scene.id, f));
  const reorder = (step: 1 | -1) => {
    const moved = compose.reorderItem(c, index, step);
    set(() => moved.composition);
    actions.select({ kind: "picture", scene: scene.id, item: moved.index });
  };
  return html`<div class="ree-toolbar ${below ? "below" : ""}" role="toolbar" aria-label=${t("roomEdItemToolbar", { name })}>
    <button type="button" aria-label=${t("roomEdFlip")} title=${t("roomEdFlip")} aria-pressed=${item.flip ? "true" : "false"} @click=${() => set((k) => compose.updateItem(k, index, { flip: !item.flip }))}>${icon("rotate", 18)}</button>
    <button type="button" aria-label=${t("roomEdToBack")} title=${t("roomEdToBack")} ?disabled=${index === 0} @click=${() => reorder(-1)}>${icon("chevronDown", 18)}</button>
    <button type="button" aria-label=${t("roomEdToFront")} title=${t("roomEdToFront")} ?disabled=${index === c.items.length - 1} @click=${() => reorder(1)}>${icon("chevronUp", 18)}</button>
    <span class="ree-toolbar-sep" aria-hidden="true"></span>
    <button type="button" class="ree-toolbar-text" @click=${() => spotOnItem(actions, scene, index)}>${icon("plus", 16)}${t("roomEdSpotOnItem")}</button>
    <button
      type="button"
      class="danger"
      aria-label=${t("roomEdRemoveItem")}
      title=${t("roomEdRemoveItem")}
      @click=${() => {
        set((k) => compose.removeItem(k, index));
        actions.select({ kind: "picture", scene: scene.id, item: null });
      }}
    >
      ${icon("trash", 18)}
    </button>
  </div>`;
}

/** "Tippfläche darauf": a tap area over the item, named like it; switches to "Flächen" and selects it. */
export function spotOnItem(actions: RoomEditorActions, scene: Scene, index: number) {
  const c = "compose" in scene.image ? scene.image.compose : null;
  const item = c?.items[index];
  if (!item) return;
  let id = "";
  actions.change((d) => {
    const added = edit.spotOverItem(d, scene.id, index, itemName(item.part).slice(0, ROOM_LIMITS.label));
    id = added.id;
    return added.data;
  });
  if (!id) return;
  actions.setMode("areas");
  actions.select({ kind: "spot", scene: scene.id, spot: id });
  announce(t("roomEdAnnounceSpotOnItem", { name: itemName(item.part) }));
}

function itemChips(model: RoomEditorModel, actions: RoomEditorActions, scene: Scene, c: Composition) {
  const sel = model.sel;
  const selected = sel?.kind === "picture" && sel.scene === scene.id ? sel.item : null;
  return html`<div class="ree-chips" role="group" aria-labelledby="ree-chips-label">
    <span class="ree-chips-label" id="ree-chips-label">${t("roomEdItemsCount", { n: c.items.length, max: compose.COMPOSE_LIMITS.items })}</span>
    ${c.items.map(
      (it, i) => html`<button type="button" class="ree-chip ${i === selected ? "selected" : ""}" aria-pressed=${i === selected ? "true" : "false"} @click=${() => actions.select({ kind: "picture", scene: scene.id, item: i === selected ? null : i })}>
        ${itemName(it.part)}
      </button>`,
    )}
    ${c.items.length > 1 ? html`<span class="ree-chips-note">${t("roomEdBackToFront")}</span>` : nothing}
  </div>`;
}
