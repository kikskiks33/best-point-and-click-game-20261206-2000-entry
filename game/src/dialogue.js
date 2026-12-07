// dialogue.js — the talking: one line at a time, typed out, skippable.
//
// A line is { speaker, text }. Lines queue up and play in order; clicking
// while a line is typing finishes it at once, clicking again moves on.
// The typewriter is fast on purpose — nobody came here to watch letters.

const TYPE_MS_PER_CHAR = 14;

export function sayLine(state, speaker, text) {
  state.queue.push({ speaker, text });
  pumpQueue(state);
}

function pumpQueue(state) {
  if (state.dialogue) return;
  const next = state.queue.shift();
  if (!next) return;
  state.dialogue = { speaker: next.speaker, text: next.text, shown: 0, startedAt: 0 };
}

// Advance the typewriter by `dt` milliseconds. Returns true while a line
// is still on screen.
export function tickDialogue(state, dt) {
  const d = state.dialogue;
  if (!d) return false;
  if (d.startedAt === 0) d.startedAt = dt;
  d.shown = Math.min(d.text.length, d.shown + (dt / TYPE_MS_PER_CHAR) * 2);
  return true;
}

export function dialogueDone(state) {
  const d = state.dialogue;
  return d !== null && d.shown >= d.text.length;
}

// A click during dialogue: finish the line if it is still typing, else
// close it and let the next queued line start. Returns true if the click
// was swallowed by dialogue.
export function clickDialogue(state) {
  const d = state.dialogue;
  if (!d) return false;
  if (d.shown < d.text.length) {
    d.shown = d.text.length;
    return true;
  }
  state.dialogue = null;
  pumpQueue(state);
  return true;
}

export function currentLine(state) {
  const d = state.dialogue;
  if (!d) return null;
  return { speaker: d.speaker, text: d.text.slice(0, Math.floor(d.shown)) };
}
