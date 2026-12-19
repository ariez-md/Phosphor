// A 5x7 dot-matrix font. Each glyph is seven rows of five bits; a set bit is
// a lit dot. Only the characters a clock needs are defined, which keeps the
// whole table under a kilobyte.

const GLYPHS = {
  0: ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  1: ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  2: ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  3: ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  4: ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  5: ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  6: ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  7: ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  8: ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  9: ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ":": ["0", "0", "1", "0", "0", "1", "0"],
  ".": ["0", "0", "0", "0", "0", "0", "1"],
};

export const GLYPH_HEIGHT = 7;

export function glyphWidth(char) {
  const rows = GLYPHS[char];
  return rows ? rows[0].length : 0;
}

/**
 * Turn a string into a grid of columns. Returns an array of columns, each an
 * array of booleans (top to bottom). Unknown characters render as a blank the
 * same width as a digit so the layout never jumps.
 */
export function toColumns(text) {
  const columns = [];
  for (const char of text) {
    const rows = GLYPHS[char];
    if (!rows) {
      // One blank column plus a gap keeps the rhythm of the display.
      columns.push(new Array(GLYPH_HEIGHT).fill(false));
      columns.push(new Array(GLYPH_HEIGHT).fill(false));
      continue;
    }
    for (let x = 0; x < rows[0].length; x++) {
      const column = [];
      for (let y = 0; y < GLYPH_HEIGHT; y++) column.push(rows[y][x] === "1");
      columns.push(column);
    }
    // One empty column between glyphs.
    columns.push(new Array(GLYPH_HEIGHT).fill(false));
  }
  if (columns.length) columns.pop();
  return columns;
}
