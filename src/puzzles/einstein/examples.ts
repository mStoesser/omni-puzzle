import type { PuzzleDocument, PuzzleLang } from "../../core/types.ts";
import { validate } from "./logic.ts";
import type { Clue, EinsteinData } from "./logic.ts";

// Own puzzles, one set per language. The values stand in the order of their places here; validate sorts them, so the
// data of the example does not show the solution. Clues in short: "01<|12" = value 1 of category 0 is directly to the
// left of value 2 of category 1.

const KINDS = { "=": "same", "!": "apart", "~": "next", "<|": "left", "<": "before" } as const;

function clue(short: string, text?: string): Clue {
  const [, a, b, kind, c, d] = /^(\d)(\d)(=|!|~|<\||<)(\d)(\d)$/.exec(short)!;
  return { kind: KINDS[kind as keyof typeof KINDS], a: [Number(a), Number(b)], b: [Number(c), Number(d)], ...(text && { text }) };
}

function example(id: string, lang: PuzzleLang, title: string, place: string, categories: Record<string, string[]>, clues: Clue[]) {
  const doc: PuzzleDocument<EinsteinData> = {
    format: 1,
    type: "einstein",
    typeVersion: 1,
    meta: { title, createdAt: "2026-12-31T00:00:00.000Z", verified: true, lang },
    data: validate({
      place,
      places: Object.values(categories)[0]!.length,
      categories: Object.entries(categories).map(([name, values]) => ({ name, values })),
      clues,
      arranged: true,
    }),
  };
  return { id, doc, lang };
}

// Without own sentences: the app writes them.
const STREET = ["11~32", "01<12", "02=32", "21=31", "01=31", "00<31", "00=30", "13=33", "03<|14", "04=14", "22=32", "00=20", "22<|23"].map((short) => clue(short));

export const einsteinExamples = [
  example("einstein-1", "de", "Drei Häuser", "Haus", { Kind: ["Mia", "Ben", "Lea"], Haustier: ["Katze", "Hund", "Hase"], Farbe: ["Rot", "Blau", "Grün"] }, [
    clue("21<02", "Das blaue Haus steht irgendwo links von Leas Haus."),
    clue("02=12", "Lea hat einen Hasen."),
    clue("01~22", "Ben wohnt direkt neben dem grünen Haus."),
    clue("20<|11", "Das rote Haus steht direkt links neben dem Haus mit dem Hund."),
  ]),
  example("einstein-2", "de", "Der Wettlauf", "Rang", { Name: ["Tom", "Ida", "Jan", "Eva"], Trikot: ["Gelb", "Rot", "Blau", "Weiß"], Frühstück: ["Banane", "Müsli", "Brot", "Waffeln"] }, [
    clue("01<02", "Ida kam irgendwann vor Jan ins Ziel."),
    clue("13=23", "Im weißen Trikot lief, wer Waffeln gefrühstückt hat."),
    clue("02<03", "Jan kam irgendwann vor Eva ins Ziel."),
    clue("02=12", "Jan lief im blauen Trikot."),
    clue("03=23", "Eva hat Waffeln gefrühstückt."),
    clue("00<11", "Tom war schneller als die Person im roten Trikot."),
    clue("02=22", "Jan hat Brot gefrühstückt."),
    clue("12~21", "Wer Müsli gegessen hat, kam direkt vor oder nach dem blauen Trikot ins Ziel."),
  ]),
  example("einstein-3", "de", "Auf dem Zeltplatz", "Zelt", { Name: ["Nora", "Paul", "Kim", "Oskar"], Farbe: ["Rot", "Blau", "Grün", "Gelb"], Essen: ["Nudeln", "Suppe", "Pizza", "Salat"], Hobby: ["Gitarre", "Angeln", "Lesen", "Klettern"] }, [
    clue("00=30", "Nora spielt Gitarre."),
    clue("03=33", "Oskar geht klettern."),
    clue("21=31", "Wer angelt, isst Suppe."),
    clue("02<13", "Kims Zelt steht irgendwo links vom gelben Zelt."),
    clue("11=21", "Im blauen Zelt gibt es Suppe."),
    clue("10=20", "Im roten Zelt gibt es Nudeln."),
    clue("02~33", "Kim zeltet direkt neben der Person, die klettert."),
    clue("02=22", "Kim isst Pizza."),
    clue("10<22", "Das rote Zelt steht irgendwo links von dem mit der Pizza."),
    clue("10<|31", "Das rote Zelt steht direkt links neben dem der Person, die angelt."),
  ]),
  example("einstein-4", "de", "Die Nachbarschaft", "Haus", { Name: ["Anna", "Emil", "Rosa", "Finn", "Lotte"], Haustier: ["Katze", "Papagei", "Hund", "Fisch", "Pferd"], Getränk: ["Tee", "Kakao", "Saft", "Milch", "Kaffee"], Farbe: ["Weiß", "Rot", "Grün", "Gelb", "Blau"] }, STREET),
  example("einstein-en-1", "en", "Three Houses", "House", { Child: ["Mia", "Ben", "Lea"], Pet: ["Cat", "Dog", "Rabbit"], Color: ["Red", "Blue", "Green"] }, [
    clue("21<02", "The blue house is somewhere to the left of Lea's house."),
    clue("02=12", "Lea has a rabbit."),
    clue("01~22", "Ben lives right next to the green house."),
    clue("20<|11", "The red house is directly to the left of the house with the dog."),
  ]),
  example("einstein-en-2", "en", "The Race", "Rank", { Name: ["Tom", "Ida", "Jan", "Eva"], Shirt: ["Yellow", "Red", "Blue", "White"], Breakfast: ["Banana", "Muesli", "Bread", "Waffles"] }, [
    clue("01<02", "Ida finished some time before Jan."),
    clue("13=23", "The runner in the white shirt had waffles for breakfast."),
    clue("02<03", "Jan finished some time before Eva."),
    clue("02=12", "Jan wore the blue shirt."),
    clue("03=23", "Eva had waffles for breakfast."),
    clue("00<11", "Tom was faster than the person in the red shirt."),
    clue("02=22", "Jan had bread for breakfast."),
    clue("12~21", "Whoever ate muesli finished directly before or after the blue shirt."),
  ]),
  example("einstein-en-3", "en", "At the Campsite", "Tent", { Name: ["Nora", "Paul", "Kim", "Oscar"], Color: ["Red", "Blue", "Green", "Yellow"], Food: ["Pasta", "Soup", "Pizza", "Salad"], Hobby: ["Guitar", "Fishing", "Reading", "Climbing"] }, [
    clue("00=30", "Nora plays the guitar."),
    clue("03=33", "Oscar goes climbing."),
    clue("21=31", "Whoever goes fishing eats soup."),
    clue("02<13", "Kim's tent is somewhere to the left of the yellow tent."),
    clue("11=21", "There is soup in the blue tent."),
    clue("10=20", "There is pasta in the red tent."),
    clue("02~33", "Kim camps right next to the person who goes climbing."),
    clue("02=22", "Kim eats pizza."),
    clue("10<22", "The red tent is somewhere to the left of the one with the pizza."),
    clue("10<|31", "The red tent is directly to the left of the one of the person who goes fishing."),
  ]),
  example("einstein-en-4", "en", "The Neighborhood", "House", { Name: ["Anna", "Emil", "Rosa", "Finn", "Lottie"], Pet: ["Cat", "Parrot", "Dog", "Fish", "Horse"], Drink: ["Tea", "Cocoa", "Juice", "Milk", "Coffee"], Color: ["White", "Red", "Green", "Yellow", "Blue"] }, STREET),
];
