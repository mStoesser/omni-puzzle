import { test } from "node:test";
import assert from "node:assert/strict";
import { roomGalleryQuery } from "../rooms/published.ts";
import { createApi } from "./api.ts";
import { EMPTY_LIST, appendPage, fetchAuthorName } from "./authors.ts";
import { chainGalleryQuery } from "./chains.ts";
import { DEFAULT_FILTER, galleryQuery } from "./gallery.ts";

const ID = "01234567-89ab-cdef-0123-456789abcdef";

test("every kind of publication can be asked for by author, without hidden ones", () => {
  for (const query of [
    galleryQuery(DEFAULT_FILTER, null, 20, [], ID),
    chainGalleryQuery("new", null, 20, null, ID),
    roomGalleryQuery({ sort: "new", lang: null, q: null }, null, 20, ID),
  ]) {
    assert.equal(query.author_id, `eq.${ID}`);
    assert.equal(query.hidden, "is.false");
    assert.match(query.select!, /author_id/);
  }
  assert.ok(!("author_id" in galleryQuery(DEFAULT_FILTER, null, 20)));
});

test("fetchAuthorName reads only the name; null for a deleted account", async () => {
  const urls: string[] = [];
  const replies = [[{ username: "lisa" }], []];
  const fetch = (async (url: string) => (urls.push(url), new Response(JSON.stringify(replies.shift())))) as unknown as typeof globalThis.fetch;
  const api = createApi({ url: "https://abc.supabase.co", key: "k" }, { fetch });
  assert.equal(await fetchAuthorName(api, ID), "lisa");
  assert.equal(await fetchAuthorName(api, ID), null);
  assert.equal(new URL(urls[0]!).searchParams.get("select"), "username");
});

test("appendPage skips items that are already listed", () => {
  const next = { value: "t", id: "b" };
  const one = appendPage(EMPTY_LIST, { items: [{ id: "a" }, { id: "b" }], next });
  assert.deepEqual(appendPage(one, { items: [{ id: "b" }, { id: "c" }], next: null }), { items: [{ id: "a" }, { id: "b" }, { id: "c" }], next: null });
});
