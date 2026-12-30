import { test } from "node:test";
import assert from "node:assert/strict";
import { lettersOf, plainLetters } from "./letters.ts";

test("umlauts are written out, accents dropped, the rest stays", () => {
  assert.equal(plainLetters("Süße Äpfel, 3 Cafés!"), "SUESSE AEPFEL, 3 CAFES!");
  assert.equal(plainLetters("ä"), "AE");
  assert.equal(plainLetters("ẞ"), "SS");
  assert.equal(lettersOf("Rock ’n’ Roll 7"), "ROCKNROLL");
  assert.equal(lettersOf("12 – ?"), "");
});
