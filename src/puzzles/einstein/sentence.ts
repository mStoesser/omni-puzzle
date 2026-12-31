import { t } from "../../i18n/t.ts";
import type { MessageKey } from "../../i18n/t.ts";
import type { Clue, ClueKind, EinsteinData, Item } from "./logic.ts";

const SENTENCE: Record<ClueKind, MessageKey> = { same: "eiSame", apart: "eiApart", next: "eiNext", left: "eiLeft", before: "eiBefore", at: "eiAt", "not-at": "eiNotAt" };

/** e.g. "House 2" */
export const placeText = (data: EinsteinData, place: number): string => `${data.place.trim() || t("eiPlace")} ${place + 1}`;

export const valueText = (data: EinsteinData, [category, value]: Item): string => data.categories[category]!.values[value]!.trim() || t("eiNoName", { category: category + 1, value: value + 1 });

/** The clue as the author wrote it, or a plain sentence in the language of the app. */
export function clueText(data: EinsteinData, clue: Clue, own = true): string {
  if (own && clue.text) return clue.text;
  const b = "b" in clue ? valueText(data, clue.b) : placeText(data, clue.place);
  return t(SENTENCE[clue.kind], { a: valueText(data, clue.a), b });
}
