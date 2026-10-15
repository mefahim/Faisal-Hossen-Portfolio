import test from "node:test";
import assert from "node:assert/strict";
import {
  hasContent,
  hasMinimumCardContent,
  isEmpty,
  safeExternalUrl,
  sectionHasContent,
  validItems,
} from "../lib/project-render";

// --- isEmpty / hasContent ---

test("isEmpty treats null, undefined, empty and whitespace as empty", () => {
  assert.equal(isEmpty(null), true);
  assert.equal(isEmpty(undefined), true);
  assert.equal(isEmpty(""), true);
  assert.equal(isEmpty("   "), true);
  assert.equal(isEmpty([]), true);
  assert.equal(isEmpty({}), true);
  assert.equal(hasContent("hello"), true);
  assert.equal(hasContent(0), true); // numbers are content
});

test("isEmpty treats whitespace-only HTML as empty", () => {
  assert.equal(isEmpty("<p>   </p>"), true);
  assert.equal(isEmpty("<p>&nbsp;</p>"), true);
  assert.equal(isEmpty("<p>real text</p>"), false);
});

test("isEmpty handles arrays and objects deeply", () => {
  assert.equal(isEmpty(["", null, "  "]), true);
  assert.equal(isEmpty(["", "x"]), false);
  assert.equal(isEmpty({ a: "", b: null }), true);
  assert.equal(isEmpty({ a: "", b: "x" }), false);
});

// --- validItems ---

test("validItems keeps only non-empty items in order", () => {
  assert.deepEqual(validItems(["a", "", "  ", "b", null]), ["a", "b"]);
  assert.deepEqual(validItems(undefined), []);
  assert.deepEqual(validItems(null), []);
});

// --- sectionHasContent ---

test("sectionHasContent is true when any field has content", () => {
  assert.equal(sectionHasContent("", [], null), false);
  assert.equal(sectionHasContent("", ["x"]), true);
  assert.equal(sectionHasContent("text"), true);
});

// --- safeExternalUrl ---

test("safeExternalUrl only allows https URLs", () => {
  assert.equal(safeExternalUrl("https://example.com"), "https://example.com/");
  assert.equal(safeExternalUrl("http://example.com"), null);
  assert.equal(safeExternalUrl("javascript:alert(1)"), null);
  assert.equal(safeExternalUrl(""), null);
  assert.equal(safeExternalUrl(null), null);
  assert.equal(safeExternalUrl("not a url"), null);
});

// --- hasMinimumCardContent ---

test("hasMinimumCardContent requires title, slug, and summary or image", () => {
  assert.equal(hasMinimumCardContent({ title: "T", slug: "s", summary: "x" }), true);
  assert.equal(hasMinimumCardContent({ title: "T", slug: "s", image: "/a.png" }), true);
  assert.equal(hasMinimumCardContent({ title: "T", slug: "s" }), false);
  assert.equal(hasMinimumCardContent({ title: "", slug: "s", summary: "x" }), false);
  assert.equal(hasMinimumCardContent({ title: "T", slug: "", summary: "x" }), false);
});
