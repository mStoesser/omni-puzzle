import type { PuzzleDocument, PuzzleLang } from "../../core/types.ts";
import type { CrosswordData } from "./logic.ts";

// Own words and questions, one set per language; placed with edit.ts (rearrange).

function example(id: string, lang: PuzzleLang, title: string, data: CrosswordData) {
  const doc: PuzzleDocument<CrosswordData> = {
    format: 1,
    type: "crossword",
    typeVersion: 1,
    meta: { title, createdAt: "2026-12-30T00:00:00.000Z", verified: true, lang },
    data,
  };
  return { id, doc, lang };
}

export const crosswordExamples = [
  example("crossword-1", "de", "Tierisch leicht", {
    words: [
      { answer: "Hund", clue: "Bellt und wedelt mit dem Schwanz", x: 3, y: 1 },
      { answer: "Katze", clue: "Schnurrt, wenn sie sich wohlfühlt", x: 0, y: 2, down: true },
      { answer: "Esel", clue: "Graues Tier mit langen Ohren, ruft I-A", x: 0, y: 6 },
      { answer: "Ente", clue: "Schwimmt auf dem Teich und quakt", x: 5, y: 0, down: true },
      { answer: "Tiger", clue: "Große Raubkatze mit Streifen", x: 0, y: 4 },
      { answer: "Hase", clue: "Hoppelt über das Feld", x: 3, y: 1, down: true },
    ],
  }),
  example("crossword-2", "de", "Rund ums Haus", {
    words: [
      { answer: "Fenster", clue: "Lässt Licht herein und lässt sich putzen", x: 1, y: 5 },
      { answer: "Treppe", clue: "Verbindet die Stockwerke", x: 5, y: 5, down: true },
      { answer: "Dach", clue: "Hält den Regen ab", x: 0, y: 9 },
      { answer: "Küche", clue: "Hier wird gekocht", x: 0, y: 2 },
      { answer: "Garten", clue: "Hier wachsen Blumen und Gemüse", x: 7, y: 3, down: true },
      { answer: "Teppich", clue: "Weicher Bodenbelag", x: 2, y: 4, down: true },
      { answer: "Lampe", clue: "Macht es abends hell", x: 9, y: 3, down: true },
      { answer: "Tür", clue: "Man klopft an, bevor man sie öffnet", x: 5, y: 0, down: true },
      { answer: "Keller", clue: "Liegt ganz unten", x: 4, y: 10 },
      { answer: "Regal", clue: "Trägt Bücher", x: 5, y: 3 },
      { answer: "Sofa", clue: "Bequemer Platz für mehrere", x: 8, y: 0, down: true },
    ],
    solution: { text: "Garten", cells: [37, 49, 57, 55, 105, 87] },
  }),
  example("crossword-3", "de", "Einmal um die Welt", {
    words: [
      { answer: "Eiffelturm", clue: "Wahrzeichen von Paris", x: 3, y: 1, down: true },
      { answer: "Wien", clue: "Hauptstadt von Österreich", x: 7, y: 12 },
      { answer: "Nil", clue: "Langer Fluss in Afrika", x: 2, y: 2 },
      { answer: "Alpen", clue: "Gebirge zwischen Nizza und Wien", x: 9, y: 4 },
      { answer: "Sahara", clue: "Größte Sandwüste der Erde", x: 5, y: 6, down: true },
      { answer: "Island", clue: "Insel mit Geysiren und Vulkanen", x: 7, y: 9 },
      { answer: "Japan", clue: "Land der aufgehenden Sonne", x: 10, y: 8, down: true },
      { answer: "Rom", clue: "Stadt mit sieben Hügeln", x: 6, y: 0, down: true },
      { answer: "Atlantik", clue: "Ozean zwischen Europa und Amerika", x: 7, y: 3, down: true },
      { answer: "Kompass", clue: "Zeigt, wo Norden ist", x: 0, y: 5, down: true },
      { answer: "Koffer", clue: "Wird vor der Reise gepackt", x: 5, y: 1 },
      { answer: "Sydney", clue: "Stadt mit berühmtem Opernhaus", x: 13, y: 1, down: true },
      { answer: "Peru", clue: "Land von Machu Picchu", x: 0, y: 8 },
      { answer: "Lissabon", clue: "Hauptstadt von Portugal", x: 3, y: 6 },
      { answer: "Äquator", clue: "Teilt die Erde in Nord und Süd", x: 9, y: 0, down: true },
    ],
    solution: { text: "Weltreise", cells: [175, 17, 87, 119, 107, 23, 88, 89, 73] },
  }),
  example("crossword-en-1", "en", "Animal Warm-Up", {
    words: [
      { answer: "Horse", clue: "You can ride it, and it neighs", x: 4, y: 4, down: true },
      { answer: "Sheep", clue: "Gives us wool", x: 2, y: 0, down: true },
      { answer: "Tiger", clue: "Big cat with stripes", x: 0, y: 6 },
      { answer: "Goose", clue: "Bird that honks", x: 0, y: 8 },
      { answer: "Rabbit", clue: "Hops and loves carrots", x: 0, y: 1, down: true },
      { answer: "Bee", clue: "Makes honey", x: 0, y: 3 },
    ],
  }),
  example("crossword-en-2", "en", "Around the House", {
    words: [
      { answer: "Kitchen", clue: "The place to cook", x: 7, y: 5, down: true },
      { answer: "Window", clue: "Lets the light in", x: 6, y: 6 },
      { answer: "Garden", clue: "Flowers and vegetables grow here", x: 3, y: 10 },
      { answer: "Stairs", clue: "They connect the floors", x: 1, y: 3, down: true },
      { answer: "Roof", clue: "Keeps the rain out", x: 3, y: 0, down: true },
      { answer: "Carpet", clue: "Soft floor covering", x: 1, y: 0 },
      { answer: "Lamp", clue: "Gives light in the evening", x: 0, y: 5 },
      { answer: "Door", clue: "Knock before you open it", x: 10, y: 4, down: true },
      { answer: "Cellar", clue: "The room at the very bottom", x: 4, y: 6, down: true },
      { answer: "Shelf", clue: "Holds your books", x: 1, y: 8 },
      { answer: "Sofa", clue: "Seat for several people", x: 1, y: 3 },
    ],
    solution: { text: "Garden", cells: [123, 40, 136, 81, 99, 80] },
  }),
  example("crossword-en-3", "en", "Around the World", {
    words: [
      { answer: "Eiffel Tower", clue: "Landmark of Paris", x: 1, y: 8 },
      { answer: "Vienna", clue: "Capital of Austria", x: 0, y: 6 },
      { answer: "Nile", clue: "Long river in Africa", x: 4, y: 10, down: true },
      { answer: "Andes", clue: "Mountains along South America", x: 1, y: 1 },
      { answer: "Sahara", clue: "Largest hot desert on Earth", x: 7, y: 1, down: true },
      { answer: "Iceland", clue: "Island with geysers and volcanoes", x: 1, y: 6, down: true },
      { answer: "Japan", clue: "Land of the rising sun", x: 0, y: 10 },
      { answer: "Rome", clue: "City on seven hills", x: 2, y: 3, down: true },
      { answer: "Atlantic", clue: "Ocean between Europe and America", x: 4, y: 4 },
      { answer: "Compass", clue: "Shows where north is", x: 8, y: 7, down: true },
      { answer: "Suitcase", clue: "You pack it before a trip", x: 5, y: 1, down: true },
      { answer: "Sydney", clue: "City with a famous opera house", x: 8, y: 13 },
      { answer: "Peru", clue: "Country of Machu Picchu", x: 8, y: 10 },
      { answer: "Dublin", clue: "Capital of Ireland", x: 1, y: 12 },
      { answer: "Equator", clue: "Divides the Earth into north and south", x: 9, y: 0, down: true },
    ],
    solution: { text: "Adventure", cells: [15, 169, 84, 194, 193, 61, 170, 123, 86] },
  }),
];
