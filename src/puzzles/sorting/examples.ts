import type { PuzzleDocument, PuzzleLang } from "../../core/types.ts";
import type { SortingData } from "./logic.ts";

// Own terms, one set per language; one example per mode.

function example(id: string, lang: PuzzleLang, title: string, data: SortingData) {
  const doc: PuzzleDocument<SortingData> = {
    format: 1,
    type: "sorting",
    typeVersion: 1,
    meta: { title, createdAt: "2026-12-31T00:00:00.000Z", verified: true, lang },
    data,
  };
  return { id, doc, lang };
}

export const sortingExamples = [
  example("sorting-1", "de", "Kinderstube", {
    mode: "pairs",
    task: "Welches Jungtier gehört zu welchem Tier?",
    pairs: [["Kuh", "Kalb"], ["Pferd", "Fohlen"], ["Schaf", "Lamm"], ["Schwein", "Ferkel"], ["Huhn", "Küken"]],
  }),
  example("sorting-2", "de", "Erfinderisch", {
    mode: "order",
    task: "Was gab es zuerst? Beginne mit dem Ältesten.",
    items: ["Rad", "Buchdruck mit beweglichen Lettern in Europa", "Dampflokomotive", "Telefon", "Erster Motorflug", "Mondlandung", "World Wide Web", "Erstes iPhone"],
  }),
  example("sorting-3", "de", "Obst, Gemüse, Gewürz", {
    mode: "groups",
    task: "Sortiere den Einkauf.",
    groups: [
      { name: "Obst", items: ["Birne", "Pflaume", "Kiwi", "Quitte"] },
      { name: "Gemüse", items: ["Kohlrabi", "Lauch", "Pastinake", "Mangold"] },
      { name: "Gewürz", items: ["Zimt", "Kümmel", "Muskat", "Nelke"] },
    ],
  }),
  example("sorting-4", "de", "Was verbindet uns?", {
    mode: "hidden",
    task: "",
    mistakes: 4,
    groups: [
      { name: "___schloss", items: ["Fahrrad", "Luft", "Zahlen", "Tür"] },
      { name: "Teile eines Schiffs", items: ["Bug", "Heck", "Mast", "Kiel"] },
      { name: "Städte am Meer", items: ["Flensburg", "Rostock", "Cuxhaven", "Stralsund"] },
      { name: "Kartenspiele", items: ["Skat", "Mau-Mau", "Rommé", "Doppelkopf"] },
    ],
  }),
  example("sorting-en-1", "en", "Animal Babies", {
    mode: "pairs",
    task: "Which young belongs to which animal?",
    pairs: [["Cow", "Calf"], ["Horse", "Foal"], ["Sheep", "Lamb"], ["Kangaroo", "Joey"], ["Swan", "Cygnet"]],
  }),
  example("sorting-en-2", "en", "Bright Ideas", {
    mode: "order",
    task: "What came first? Start with the oldest.",
    items: ["Wheel", "Printing press in Europe", "Steam locomotive", "Telephone", "First powered flight", "Moon landing", "World Wide Web", "First iPhone"],
  }),
  example("sorting-en-3", "en", "Fruit, Vegetable, Spice", {
    mode: "groups",
    task: "Sort the shopping.",
    groups: [
      { name: "Fruit", items: ["Pear", "Plum", "Kiwi", "Quince"] },
      { name: "Vegetable", items: ["Kohlrabi", "Leek", "Parsnip", "Chard"] },
      { name: "Spice", items: ["Cinnamon", "Caraway", "Nutmeg", "Clove"] },
    ],
  }),
  example("sorting-en-4", "en", "What Connects Us?", {
    mode: "hidden",
    task: "",
    mistakes: 4,
    groups: [
      { name: "___ ball", items: ["Snow", "Basket", "Eye", "Foot"] },
      { name: "Parts of a ship", items: ["Bow", "Stern", "Mast", "Keel"] },
      { name: "Things you can tie", items: ["Knot", "Shoelace", "Scarf", "Ribbon"] },
      { name: "Card games", items: ["Poker", "Bridge", "Rummy", "Hearts"] },
    ],
  }),
];
