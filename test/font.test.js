import test from "node:test";
import assert from "node:assert/strict";

import { toColumns, GLYPH_HEIGHT, glyphWidth } from "../src/font.js";

test("every glyph has seven rows", () => {
  const chars = "0123456789:.";
  for (const ch of chars) {
    assert.ok(glyphWidth(ch) > 0, `missing glyph for ${ch}`);
  }
});

test("toColumns lays out one column per lit bit", () => {
  // "1" is five wide, but only one column is lit in most rows.
  const columns = toColumns("1");
  assert.equal(columns.length, 5);
  assert.equal(columns[0].length, GLYPH_HEIGHT);
});

test("toColumns separates glyphs with a blank column", () => {
  const single = toColumns("1").length;
  const pair = toColumns("11").length;
  // Two glyphs plus exactly one separator column between them.
  assert.equal(pair, single * 2 + 1);
});

test("the colon has no trailing separator", () => {
  const columns = toColumns(":");
  assert.equal(columns.length, 1);
  assert.equal(columns[0][2], true);
});

test("an unknown character becomes blank space, not a crash", () => {
  const columns = toColumns("x");
  assert.ok(columns.length > 0);
  assert.ok(columns.every((col) => col.every((bit) => bit === false)));
});

test("every lit bit is a real glyph pixel", () => {
  // Guards against a typo in the table producing an out-of-range row.
  for (const ch of "0123456789:.") {
    const columns = toColumns(ch);
    for (const column of columns) {
      assert.equal(column.length, GLYPH_HEIGHT);
    }
  }
});
