import { test } from "node:test";
import assert from "node:assert/strict";
import { NO_TYPE_PREFS, addLearned, addRecent, ownTypes, parseTypePrefs, toggleFavorite } from "./type-prefs.ts";

test("parseTypePrefs keeps valid ids and drops the rest", () => {
  const prefs = { favorites: ["laser", "ice"], recent: ["quiz"], learned: ["quiz", "flow"] };
  assert.deepEqual(parseTypePrefs(JSON.stringify(prefs)), prefs);
  assert.deepEqual(parseTypePrefs('{"favorites":["laser","laser",3,"<b>"],"recent":"ice"}'), { favorites: ["laser"], recent: [], learned: [] });
  for (const raw of [null, "", "{", "null", "3", "[]"]) assert.deepEqual(parseTypePrefs(raw), NO_TYPE_PREFS, String(raw));
});

test("toggleFavorite adds at the end and removes again", () => {
  const one = toggleFavorite(toggleFavorite(NO_TYPE_PREFS, "ice"), "laser");
  assert.deepEqual(one.favorites, ["ice", "laser"]);
  assert.deepEqual(toggleFavorite(one, "ice").favorites, ["laser"]);
  assert.deepEqual(NO_TYPE_PREFS.favorites, []);
});

test("addRecent moves a type to the front and forgets the oldest", () => {
  let prefs = NO_TYPE_PREFS;
  for (const id of ["a", "b", "c", "a"]) prefs = addRecent(prefs, id);
  assert.deepEqual(prefs.recent, ["a", "c", "b"]);
  assert.equal(addRecent(prefs, "a"), prefs);
  for (let i = 0; i < 20; i++) prefs = addRecent(prefs, `t${i}`);
  assert.deepEqual([prefs.recent.length, prefs.recent[0]], [8, "t19"]);
});

test("ownTypes lists favorites first, then four recent types, without doubles and unknown types", () => {
  const types = ["a", "b", "c", "d", "e", "f"].map((id) => ({ id }));
  const own = ownTypes({ favorites: ["c", "gone"], recent: ["gone", "a", "c", "b", "d", "e", "f"], learned: [] }, types);
  assert.deepEqual(own.map((x) => x.type.id + (x.favorite ? "*" : "")), ["c*", "a", "b", "d", "e"]);
  assert.deepEqual(ownTypes(NO_TYPE_PREFS, types), []);
});

test("a played type counts as learned, also in prefs stored before the tutorials", () => {
  assert.deepEqual(parseTypePrefs('{"favorites":[],"recent":["ice"]}').learned, ["ice"]);
  assert.deepEqual(addRecent(NO_TYPE_PREFS, "laser").learned, ["laser"]);
  const once = addLearned(NO_TYPE_PREFS, "flow");
  assert.equal(addLearned(once, "flow"), once);
});
