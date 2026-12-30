// Escape room editor (M50): names of built-in pictures, parts, items, colors and effects in the UI language, and the
// look of each effect type (icon and color, spec section 6).

import { t } from "../../../i18n/t.ts";
import type { MessageKey } from "../../../i18n/t.ts";
import type { IconName } from "../../icons.ts";
import type { BUILTIN_IMAGES, Effect, EscapeRoomData, THING_ICONS } from "../../../rooms/logic.ts";
import type { ColorId, ItemPart, SurfaceSlot } from "../../../rooms/compose.ts";
import type { RoomTemplateId } from "../../../rooms/templates.ts";
import type { RefSource, TargetKind } from "../../../rooms/refs.ts";

export const IMAGE_NAMES: Record<(typeof BUILTIN_IMAGES)[number], MessageKey> = {
  study: "roomImageStudy",
  hall: "roomImageHall",
  cellar: "roomImageCellar",
  lab: "roomImageLab",
};

/** Furnished rooms of the room kit (M59). */
export const TEMPLATE_NAMES: Record<RoomTemplateId, MessageKey> = {
  ...IMAGE_NAMES,
  library: "roomTemplateLibrary",
  vault: "roomTemplateVault",
  salon: "roomTemplateSalon",
  attic: "roomTemplateAttic",
};

export const SLOT_NAMES: Record<SurfaceSlot, MessageKey> = {
  wall: "roomSlotWall",
  floor: "roomSlotFloor",
  ceiling: "roomSlotCeiling",
  left: "roomSlotLeft",
  right: "roomSlotRight",
};

const PART_NAMES: Record<string, MessageKey> = {
  "wall:plaster": "roomPartPlaster",
  "wall:panels": "roomPartPanels",
  "wall:bricks": "roomPartBricks",
  "wall:tiles": "roomPartTiles",
  "floor:boards": "roomPartBoards",
  "floor:checker": "roomPartChecker",
  "floor:flagstones": "roomPartFlagstones",
  "ceiling:plain": "roomPartCeilingPlain",
  "ceiling:beams": "roomPartBeams",
  "side:plain": "roomPartSidePlain",
  "side:window": "roomPartSideWindow",
};

const ITEM_NAMES: Record<ItemPart, MessageKey> = {
  desk: "roomItemDesk",
  showcase: "roomItemShowcase",
  bookshelf: "roomItemBookshelf",
  safe: "roomItemSafe",
  door: "roomItemDoor",
  chest: "roomItemChest",
  painting: "roomItemPainting",
  lamp: "roomItemLamp",
  plant: "roomItemPlant",
  clock: "roomItemClock",
  window: "roomItemWindow",
  barrel: "roomItemBarrel",
  rug: "roomItemRug",
};

const STATE_NAMES: Record<string, MessageKey> = {
  normal: "roomStateNormal",
  gone: "roomStateGone",
  "desk:open": "roomStateDeskOpen",
  "showcase:open": "roomStateOpen",
  "showcase:empty": "roomStateEmpty",
  "safe:open": "roomStateOpen",
  "door:open": "roomStateOpen",
  "chest:open": "roomStateOpen",
  "painting:aside": "roomStateAside",
  "lamp:off": "roomStateOff",
  "window:night": "roomStateNight",
};

/** A state of an item (M55); unknown ones keep their id. */
export function stateName(part: string, state: string): string {
  const key = Object.hasOwn(STATE_NAMES, `${part}:${state}`) ? `${part}:${state}` : state;
  return Object.hasOwn(STATE_NAMES, key) ? t(STATE_NAMES[key]!) : state;
}

const LIGHT_NAMES: Record<string, MessageKey> = {
  normal: "roomLightNormal",
  dark: "roomLightDark",
  candle: "roomLightCandle",
  emergency: "roomLightEmergency",
};

export function lightName(id: string): string {
  return Object.hasOwn(LIGHT_NAMES, id) ? t(LIGHT_NAMES[id]!) : id;
}

const THING_ICON_NAMES: Record<(typeof THING_ICONS)[number], MessageKey> = {
  key: "roomThingKey",
  card: "roomThingCard",
  note: "roomThingNote",
  crowbar: "roomThingCrowbar",
  torch: "roomThingTorch",
  coin: "roomThingCoin",
  gem: "roomThingGem",
  fuse: "roomThingFuse",
  book: "roomThingBook",
  bottle: "roomThingBottle",
};

/** A symbol of a thing (M56); unknown ones keep their id. */
export function thingIconName(id: string): string {
  return Object.hasOwn(THING_ICON_NAMES, id) ? t(THING_ICON_NAMES[id as keyof typeof THING_ICON_NAMES]) : id;
}

export const COLOR_NAMES: Record<ColorId, MessageKey> = {
  slate: "roomColorSlate",
  stone: "roomColorStone",
  sand: "roomColorSand",
  cream: "roomColorCream",
  white: "roomColorWhite",
  brick: "roomColorBrick",
  wood: "roomColorWood",
  walnut: "roomColorWalnut",
  green: "roomColorGreen",
  teal: "roomColorTeal",
  blue: "roomColorBlue",
  red: "roomColorRed",
  gold: "roomColorGold",
  black: "roomColorBlack",
};

export function partName(slot: SurfaceSlot, part: string): string {
  const key = `${slot === "left" || slot === "right" ? "side" : slot}:${part}`;
  return Object.hasOwn(PART_NAMES, key) ? t(PART_NAMES[key]!) : part;
}

/** An item's name; unknown parts (from a newer app) keep their id. */
export function itemName(part: string): string {
  return Object.hasOwn(ITEM_NAMES, part) ? t(ITEM_NAMES[part as ItemPart]) : part;
}

/** Look of an effect type: label, icon, CSS class for its color (`fx-<type>` in the styles). */
export const EFFECT_LOOK: Record<Effect["do"], { label: MessageKey; icon: IconName; tone: string }> = {
  puzzle: { label: "roomEffectPuzzle", icon: "puzzle", tone: "puzzle" },
  lock: { label: "roomEffectLock", icon: "lock", tone: "lock" },
  view: { label: "roomEffectView", icon: "eye", tone: "view" },
  flag: { label: "roomEffectFlag", icon: "bulb", tone: "switch" },
  go: { label: "roomEffectGo", icon: "door", tone: "room" },
  win: { label: "roomEffectWin", icon: "star", tone: "win" },
};

/** The order effect types are offered in. */
export const EFFECT_ORDER: readonly Effect["do"][] = ["puzzle", "lock", "view", "flag", "go", "win"];

/** Name or "Ohne Namen". */
export const named = (name: string) => name.trim() || t("untitled");

export function sceneName(data: EscapeRoomData, id: string): string {
  return named(data.scenes.find((s) => s.id === id)?.name ?? "");
}

export function spotName(data: EscapeRoomData, scene: string, spot: string): string {
  return named(data.scenes.find((s) => s.id === scene)?.spots.find((s) => s.id === spot)?.label ?? "");
}

export function objectName(data: EscapeRoomData, kind: TargetKind, id: string): string {
  const list: readonly { id: string; name: string }[] = { puzzle: data.puzzles, lock: data.locks, view: data.views, flag: data.flags, scene: data.scenes, thing: data.things ?? [] }[kind];
  return named(list.find((x) => x.id === id)?.name ?? "");
}

/** Where a reference comes from, as shown in "Verwendet in": "Arbeitszimmer › Truhe" with its kind. */
export function sourceText(data: EscapeRoomData, source: RefSource): { place: string; kind: string } {
  switch (source.kind) {
    case "spot":
      return { place: `${sceneName(data, source.scene)} › ${spotName(data, source.scene, source.spot)}`, kind: t("roomEdKindSpot") };
    case "puzzle":
      return { place: objectName(data, "puzzle", source.id), kind: t("roomEdKindPuzzle") };
    case "lock":
      return { place: objectName(data, "lock", source.id), kind: t("roomEdKindLock") };
  }
}
