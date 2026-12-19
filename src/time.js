// Pure time helpers. Kept free of DOM so the formatting rules can be tested
// and reasoned about on their own.

/** Wrap seconds into 0-23 hours. */
function pad2(n) {
  return String(n).padStart(2, "0");
}

/** 25h 61m 61s is nonsense on a display, so normalise going in. */
export function normalize(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  return {
    hours: Math.floor(s / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

/**
 * Clock time as HH:MM:SS. `options.seconds === false` drops the last field,
 * which is what a wall clock usually wants.
 */
export function formatClock(date, { seconds = true, hours24 = true } = {}) {
  let h = date.getHours();
  let suffix = "";
  if (!hours24) {
    suffix = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
  }
  const parts = [pad2(h), pad2(date.getMinutes())];
  if (seconds) parts.push(pad2(date.getSeconds()));
  const body = parts.join(":");
  if (!hours24) return `${body} ${suffix}`;
  return body;
}

/**
 * A countdown, shown as HH:MM:SS until it drops under an hour, then MM:SS.
 * Under a minute it keeps two decimals so the last stretch is legible.
 */
export function formatCountdown(remainingSeconds) {
  const r = Math.max(0, remainingSeconds);
  if (r < 60) return `${r.toFixed(2).padStart(5, "0")}`;
  const { hours, minutes, seconds } = normalize(Math.ceil(r));
  if (hours > 0) return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

/** A stopwatch, which is the countdown's opposite and needs the same shape. */
export function formatStopwatch(elapsedSeconds) {
  const { hours, minutes, seconds } = normalize(Math.floor(elapsedSeconds));
  const hundredths = Math.floor((elapsedSeconds % 1) * 100);
  if (hours > 0) return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}.${pad2(hundredths)}`;
  return `${pad2(minutes)}:${pad2(seconds)}.${pad2(hundredths)}`;
}

/** Spoken form, used for the screen-reader readout instead of raw digits. */
export function speak(seconds, label = "") {
  const { hours, minutes, seconds: s } = normalize(Math.round(seconds));
  const bits = [];
  if (hours) bits.push(`${hours} hour${hours === 1 ? "" : "s"}`);
  if (minutes) bits.push(`${minutes} minute${minutes === 1 ? "" : "s"}`);
  if (s || bits.length === 0) bits.push(`${s} second${s === 1 ? "" : "s"}`);
  return (label ? `${label} ` : "") + bits.join(" ");
}
