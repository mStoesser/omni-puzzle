import type { PuzzleDocument, PuzzleLang } from "../../core/types.ts";
import type { WordSearchData } from "./logic.ts";

// Own lists of words, one set per language; hidden with edit.ts (hide).

function example(id: string, lang: PuzzleLang, title: string, data: WordSearchData) {
  const doc: PuzzleDocument<WordSearchData> = {
    format: 1,
    type: "wordsearch",
    typeVersion: 1,
    meta: { title, createdAt: "2026-12-30T00:00:00.000Z", verified: true, lang },
    data,
  };
  return { id, doc, lang };
}

export const wordSearchExamples = [
  example("wordsearch-1", "de", "Im Zoo", {
    rows: [
      "FZEGWWAN", //
      "FBENRREO",
      "LPANDAER",
      "OLFLWTEO",
      "ANFAEIEB",
      "BEEEBGOB",
      "EBELOEWE",
      "LGZEBRAN",
    ],
    words: [
      { text: "Löwe", x: 3, y: 6, dir: 0 },
      { text: "Affe", x: 2, y: 2, dir: 1 },
      { text: "Zebra", x: 2, y: 7, dir: 0 },
      { text: "Tiger", x: 5, y: 3, dir: 1 },
      { text: "Panda", x: 1, y: 2, dir: 0 },
      { text: "Robbe", x: 7, y: 2, dir: 1 },
    ],
  }),
  example("wordsearch-2", "de", "Obstsalat", {
    rows: [
      "...M...G..", //
      "OEKAA..UP.",
      "TRBIPN..F.",
      ".DAIRFGEL.",
      ".BNNRSEOAN",
      ".EA.GNCLU.",
      ".EN..EEHMA",
      ".RETRAUBE.",
      ".E.P.P...E",
      "..T..IT...",
    ],
    words: [
      { text: "Banane", x: 2, y: 2, dir: 1 },
      { text: "Kirsche", x: 2, y: 1, dir: 2 },
      { text: "Erdbeere", x: 1, y: 1, dir: 1 },
      { text: "Traube", x: 3, y: 7, dir: 0 },
      { text: "Orange", x: 0, y: 1, dir: 2 },
      { text: "Birne", x: 2, y: 2, dir: 2 },
      { text: "Pflaume", x: 8, y: 1, dir: 1 },
      { text: "Mango", x: 3, y: 0, dir: 2 },
      { text: "Apfel", x: 3, y: 1, dir: 2 },
    ],
    secret: "Guten Appetit!",
  }),
  example("wordsearch-3", "de", "Auf hoher See", {
    rows: [
      "MWMLKHEANPL", //
      "TRSNMWELLEM",
      "KSSEELSNULT",
      "NAAMGLNCSEP",
      "NSPNAEHAFEN",
      "NSMIKTLTORL",
      "UTOSTERORNA",
      "NUKULAROMRN",
      "ERRERUEKSSE",
      "LMERLESNIEA",
      "PASLSHENUCI",
    ],
    words: [
      { text: "Anker", x: 2, y: 3, dir: 2 },
      { text: "Kapitän", x: 0, y: 2, dir: 2 },
      { text: "Leuchtturm", x: 10, y: 0, dir: 7 },
      { text: "Matrose", x: 3, y: 3, dir: 2 },
      { text: "Kompass", x: 2, y: 7, dir: 5 },
      { text: "Segel", x: 2, y: 1, dir: 2 },
      { text: "Hafen", x: 6, y: 4, dir: 0 },
      { text: "Sturm", x: 1, y: 5, dir: 1 },
      { text: "Welle", x: 5, y: 1, dir: 0 },
      { text: "Insel", x: 8, y: 9, dir: 4 },
    ],
  }),
  example("wordsearch-4", "de", "Der verschwundene Schlüssel", {
    rows: [
      "T...E.R.....", //
      ".A..L......M",
      "..SIEWEB...O",
      "..HCUBZITONT",
      ".VERHOER..II",
      "....DETEKTIV",
      ".IBILANEG...",
      ".ST.EPUL....",
      "U.PTN.TEA.R.",
      ".ZEUGE.D.M.E",
      ".R..RMTEP.P.",
      "PI....C.H..E",
    ],
    words: [
      { text: "Detektiv", x: 4, y: 5, dir: 0 },
      { text: "Lupe", x: 7, y: 7, dir: 4 },
      { text: "Spur", x: 1, y: 7, dir: 2 },
      { text: "Zeuge", x: 1, y: 9, dir: 0 },
      { text: "Alibi", x: 5, y: 6, dir: 4 },
      { text: "Motiv", x: 11, y: 1, dir: 1 },
      { text: "Täter", x: 6, y: 5, dir: 7 },
      { text: "Beweis", x: 7, y: 2, dir: 4 },
      { text: "Notizbuch", x: 10, y: 3, dir: 4 },
      { text: "Verhör", x: 1, y: 4, dir: 0 },
      { text: "Taschenlampe", x: 0, y: 0, dir: 2 },
    ],
    secret: "Er liegt unter dem Teppich.",
  }),
  example("wordsearch-en-1", "en", "At the Zoo", {
    rows: [
      "EYOINNDN", //
      "EEEAACZA",
      "LECLLNMY",
      "ANPAEGOZ",
      "LCAMELNE",
      "IMNLGEKB",
      "OADTIGER",
      "NMAELLYA",
    ],
    words: [
      { text: "Lion", x: 0, y: 4, dir: 1 },
      { text: "Monkey", x: 6, y: 2, dir: 1 },
      { text: "Zebra", x: 7, y: 3, dir: 1 },
      { text: "Tiger", x: 3, y: 6, dir: 0 },
      { text: "Panda", x: 2, y: 3, dir: 1 },
      { text: "Camel", x: 1, y: 4, dir: 0 },
    ],
  }),
  example("wordsearch-en-2", "en", "Fruit Salad", {
    rows: [
      "..B....E.Y", //
      "STRAWBERRY",
      ".ORANGER..",
      "N...JAE.A.",
      ".....HNMPP",
      "O...CGRAPE",
      "...P...NLA",
      ".Y.LYO.GER",
      "...U.URO..",
      "M..MEAL...",
    ],
    words: [
      { text: "Banana", x: 2, y: 0, dir: 2 },
      { text: "Cherry", x: 4, y: 5, dir: 3 },
      { text: "Strawberry", x: 0, y: 1, dir: 0 },
      { text: "Grape", x: 5, y: 5, dir: 0 },
      { text: "Orange", x: 1, y: 2, dir: 0 },
      { text: "Pear", x: 9, y: 4, dir: 1 },
      { text: "Plum", x: 3, y: 6, dir: 1 },
      { text: "Mango", x: 7, y: 4, dir: 1 },
      { text: "Apple", x: 8, y: 3, dir: 1 },
    ],
    secret: "Enjoy your meal!",
  }),
  example("wordsearch-en-3", "en", "On the High Seas", {
    rows: [
      "SLSACHAANAL", //
      "HIWCSISARIR",
      "ADATATURGHN",
      "SMCSNPOHAEN",
      "RDOOCPTRVLL",
      "ERMRHHBAMAP",
      "SUPNOOWCINL",
      "PDAURLODBNR",
      "ODSGOAIRNOE",
      "AESAISLANDO",
      "RRSATRNUSHU",
    ],
    words: [
      { text: "Anchor", x: 4, y: 2, dir: 1 },
      { text: "Captain", x: 3, y: 1, dir: 2 },
      { text: "Lighthouse", x: 10, y: 0, dir: 7 },
      { text: "Sailor", x: 8, y: 10, dir: 6 },
      { text: "Compass", x: 2, y: 3, dir: 1 },
      { text: "Harbor", x: 9, y: 2, dir: 7 },
      { text: "Storm", x: 4, y: 1, dir: 2 },
      { text: "Wave", x: 6, y: 6, dir: 3 },
      { text: "Island", x: 4, y: 9, dir: 0 },
      { text: "Rudder", x: 1, y: 5, dir: 1 },
    ],
  }),
  example("wordsearch-en-4", "en", "The Missing Key", {
    rows: [
      "...ITI..W.ES", //
      ".E..F..UERCT",
      ".V.KLE.SIEN.",
      "NIDOAVEUVIE.",
      "RT.OSI.SRFD.",
      "TOSBHT.PEIIH",
      "IMSELCRETNV.",
      "B.ETIE.CNGE.",
      "I.NOGTCTIAE.",
      "L.TNHE.ADM.O",
      "A.I.TD..R.OR",
      ".FWMAT...T..",
    ],
    words: [
      { text: "Detective", x: 5, y: 10, dir: 5 },
      { text: "Magnifier", x: 9, y: 9, dir: 5 },
      { text: "Trace", x: 9, y: 11, dir: 6 },
      { text: "Witness", x: 2, y: 11, dir: 5 },
      { text: "Alibi", x: 0, y: 10, dir: 5 },
      { text: "Fingerprint", x: 1, y: 11, dir: 3 },
      { text: "Motive", x: 1, y: 6, dir: 5 },
      { text: "Suspect", x: 7, y: 2, dir: 1 },
      { text: "Evidence", x: 10, y: 7, dir: 5 },
      { text: "Notebook", x: 3, y: 9, dir: 5 },
      { text: "Interview", x: 8, y: 8, dir: 5 },
      { text: "Flashlight", x: 4, y: 1, dir: 1 },
    ],
    secret: "It is under the doormat.",
  }),
];
