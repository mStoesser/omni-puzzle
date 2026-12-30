import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { KenKenData } from "./logic.ts";

// Original boards, generated with edit.ts (randomize); solver.test.ts checks the levels.

function example(id: string, title: ExampleTitle, data: KenKenData) {
  const doc: PuzzleDocument<KenKenData> = {
    format: 1,
    type: "kenken",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2026-12-30T00:00:00.000Z", verified: true },
    data,
  };
  return { id, doc, title };
}

export const kenkenExamples = [
  example("kenken-1", { de: "Vier mal vier", en: "Four by Four" }, {
    cages: ["abbc", "abcc", "adec", "ddee"],
    clues: ["12*", "8+", "32*", "8*", "6+"],
  }),
  example("kenken-2", { de: "Kopfrechnen", en: "Mental Arithmetic" }, {
    cages: ["abcdd", "aacde", "accfe", "gghff", "gghhh"],
    clues: ["12+", "3", "12+", "30*", "5*", "24*", "10+", "60*"],
  }),
  example("kenken-3", { de: "Große Käfige", en: "Big Cages" }, {
    cages: ["abcdee", "fbgdde", "fbggge", "fbhhii", "jhhkki", "jjkkli"],
    clues: ["4", "60*", "3", "40*", "720*", "6+", "12+", "19+", "6*", "14+", "10+", "5"],
  }),
  example("kenken-4", { de: "Zahlensalat", en: "Number Salad" }, {
    cages: ["aaaabc", "ddeebc", "fddebg", "ffhiig", "jfhhik", "jjhlik"],
    clues: ["12+", "11+", "15*", "90*", "12*", "80*", "3/", "14+", "13+", "72*", "3-", "5"],
  }),
];
