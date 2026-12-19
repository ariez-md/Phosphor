// Draws text as lit dots on a canvas. The canvas is decorative: the readable
// value lives in sibling text, so assistive tech never needs the canvas.

import { toColumns, GLYPH_HEIGHT } from "./font.js";

const DOT_GAP = 0.42; // fraction of a cell left as space between dots
const GLOW_BLUR = 0.55; // multiple of dot size

export function createMatrix(canvas) {
  const ctx = canvas.getContext("2d", { alpha: true });
  let lastText = "";
  let dpr = 1;

  function measure(text) {
    // Width in dot-space, used to pick a dot size that fills the screen.
    const columns = toColumns(text);
    return { columns, width: columns.length, height: GLYPH_HEIGHT };
  }

  function fit(text) {
    const { width, height } = measure(text);
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    // Reserve a little breathing room around the dots.
    const usableW = rect.width * 0.94;
    const usableH = rect.height * 0.82;
    const cell = Math.min(usableW / width, usableH / height);
    return { cell, width, height, rect };
  }

  function draw(text) {
    const geometry = fit(text);
    if (!geometry) return;
    const { cell, width, height, rect } = geometry;

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxW = Math.round(rect.width * dpr);
    const pxH = Math.round(rect.height * dpr);
    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const columns = toColumns(text);
    const gridW = width * cell;
    const gridH = height * cell;
    const originX = (rect.width - gridW) / 2;
    const originY = (rect.height - gridH) / 2;
    const dot = cell * (1 - DOT_GAP);

    // Unlit dots, so the display reads as a matrix rather than loose glyphs.
    ctx.fillStyle = "rgba(255, 176, 32, 0.055)";
    for (let x = 0; x < width; x++) {
      for (let y = 0; y < height; y++) {
        ctx.beginPath();
        ctx.arc(
          originX + x * cell + cell / 2,
          originY + y * cell + cell / 2,
          dot / 2,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }

    // Lit dots, with a glow so the amber reads as a phosphor tube.
    ctx.save();
    ctx.fillStyle = "#FFB020";
    ctx.shadowColor = "rgba(255, 140, 0, 0.85)";
    ctx.shadowBlur = cell * GLOW_BLUR;
    for (let x = 0; x < columns.length; x++) {
      for (let y = 0; y < columns[x].length; y++) {
        if (!columns[x][y]) continue;
        ctx.beginPath();
        ctx.arc(
          originX + x * cell + cell / 2,
          originY + y * cell + cell / 2,
          dot / 2,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
    ctx.restore();

    lastText = text;
  }

  function redraw() {
    if (lastText) draw(lastText);
  }

  // Redraw on resize so the dots stay crisp and centred.
  const observer = new ResizeObserver(() => redraw());
  observer.observe(canvas);

  return { draw, redraw, destroy: () => observer.disconnect() };
}
