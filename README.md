# Phosphor

A clock, countdown timer and stopwatch drawn as a dot-matrix display.

One page, no backend, no dependencies at runtime. Everything happens in the
browser and nothing is sent anywhere.

## What it does

- **Clock** — local time, always running.
- **Timer** — presets from 1 to 45 minutes, or a custom length up to 180.
- **Stopwatch** — hundredths, with laps and per-lap splits.

Switch modes with the tabs or the number keys. Your last mode and timer length
are remembered on the device.

## Keyboard

| Key | Action |
| --- | --- |
| `Space` | start / pause |
| `R` | reset the current timer or stopwatch |
| `L` | record a lap (stopwatch) |
| `1` `2` `3` | clock / timer / stopwatch |

## How it is built

The display is a `<canvas>` drawn from a 5×7 bitmap font in `src/font.js`. Each
glyph is seven rows of five bits, so the whole set is a few hundred bytes and
there is no font file to load.

Drawing happens in `src/matrix.js`. It fits the text to the screen by measuring
the number of dot columns, then paints unlit dots first as a faint backdrop and
lit dots second with a shadow blur, which is what makes the amber read as
phosphor rather than as flat shapes. A `ResizeObserver` redraws on resize so
the dots stay square.

Time formatting lives in `src/time.js` and is deliberately free of DOM access,
so it can be tested directly:

```
npm test
```

## Accessibility notes

- The canvas is `aria-hidden`. The real value is in a sibling paragraph that is
  visually hidden but present for screen readers, so the display is decorative
  rather than the only copy of the information.
- A `role="status"` live region announces state changes — starting, pausing,
  laps, and the timer finishing.
- The document opts into OS text scaling with `<meta name="text-scale">`, and
  the root font size is never overridden so the setting takes effect.
- Focus rings are visible, controls are at least 44px tall, and the finish flash
  is skipped under `prefers-reduced-motion`.
- `prefers-contrast: more` raises the muted text and removes the scanline
  overlay.

## Running it

```
npm install
npm run dev
npm run build
```
