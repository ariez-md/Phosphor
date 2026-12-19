import test from "node:test";
import assert from "node:assert/strict";

import {
  normalize,
  formatClock,
  formatCountdown,
  formatStopwatch,
  speak,
} from "../src/time.js";

// A fixed local time, so these assertions do not depend on the machine's zone.
const at = (h, m, s = 0) => {
  const d = new Date(2026, 0, 1, h, m, s, 0);
  return d;
};

test("normalize splits seconds into parts", () => {
  assert.deepEqual(normalize(3661), { hours: 1, minutes: 1, seconds: 1 });
  assert.deepEqual(normalize(0), { hours: 0, minutes: 0, seconds: 0 });
});

test("normalize clamps negatives to zero", () => {
  assert.deepEqual(normalize(-5), { hours: 0, minutes: 0, seconds: 0 });
});

test("formatClock pads every field", () => {
  assert.equal(formatClock(at(9, 5, 3)), "09:05:03");
  assert.equal(formatClock(at(13, 0, 0)), "13:00:00");
});

test("formatClock can drop seconds", () => {
  assert.equal(formatClock(at(9, 5, 3), { seconds: false }), "09:05");
});

test("formatClock handles 12-hour midnight and noon", () => {
  // Midnight should read 12 AM, not 0 AM.
  assert.equal(formatClock(at(0, 30, 0), { hours24: false }), "12:30:00 AM");
  assert.equal(formatClock(at(12, 30, 0), { hours24: false }), "12:30:00 PM");
});

test("formatCountdown keeps two decimals under a minute", () => {
  assert.equal(formatCountdown(9.5), "09.50");
  assert.equal(formatCountdown(0), "00.00");
});

test("formatCountdown drops hours when there are none", () => {
  assert.equal(formatCountdown(125), "02:05");
});

test("formatCountdown shows hours when needed", () => {
  assert.equal(formatCountdown(3725), "01:02:05");
});

test("formatCountdown rounds up so the last second is not skipped", () => {
  // 60.4 is still one minute on the clock face, never "60.40".
  assert.equal(formatCountdown(60.4), "01:01");
});

test("formatStopwatch shows hundredths", () => {
  assert.equal(formatStopwatch(65.42), "01:05.42");
  assert.equal(formatStopwatch(0), "00:00.00");
});

test("formatStopwatch includes hours past the hour", () => {
  assert.equal(formatStopwatch(3661.5), "01:01:01.50");
});

test("speak builds a readable sentence", () => {
  assert.equal(speak(90), "1 minute 30 seconds");
  assert.equal(speak(1), "1 second");
  assert.equal(speak(0), "0 seconds");
  assert.equal(speak(3661), "1 hour 1 minute 1 second");
  assert.equal(speak(60, "Timer"), "Timer 1 minute");
});
