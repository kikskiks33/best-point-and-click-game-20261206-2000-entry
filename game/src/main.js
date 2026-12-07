// main.js — boots the game and runs its loop.
//
// The whole game is one canvas and a requestAnimationFrame loop: walk a
// little, type a little, paint the room. Everything else lives in the
// files beside this one, one job each.

import { newState } from './state.js';
import { HOTSPOTS } from './world.js';
import { sayLine, tickDialogue } from './dialogue.js';
import { tickWalk } from './walk.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { play, setMuted } from './audio.js';
import { applyShot, selfTest } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let state = newState();

// G is the context the room's hotspots get: the state, a way to talk, a
// way to make a sound, and a way to start over.
const G = {
  state,
  hotspots: HOTSPOTS,
  say: (speaker, text) => sayLine(state, speaker, text),
  sfx: (name) => play(name),
  setMuted: (m) => setMuted(m),
  restart: () => {
    state = newState();
    G.state = state;
    sayLine(state, 'Grandpa', 'Lina... is that you? The lamp’s gone dark, child. The Bahari comes before dawn.');
  },
};

attachInput(canvas, G);

// A screenshot state (?shot=cover|cat|lamp|dawn) starts the game where the
// picture is taken. A self-test (?selftest=1) plays the puzzle through
// and prints the result into the page for a headless check.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShot(G, shot);
if (params.get('selftest') === '1') {
  const result = selfTest(G);
  const el = document.getElementById('selftest');
  el.textContent = `SELFTEST ${result.won ? 'PASS' : 'FAIL'} won=${result.won} actions=${result.actions} inv=[${result.inventory}] steps=${result.steps.join(' | ')}`;
  document.title = `SELFTEST ${result.won ? 'PASS' : 'FAIL'}`;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  tickWalk(G.state, dt);
  tickDialogue(G.state, dt);
  render(ctx, G, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// The first line, so the room is never silent on arrival.
if (!shot) {
  sayLine(state, 'Grandpa', 'Lina... is that you? The lamp’s gone dark, child. The Bahari comes before dawn, and without the light she’ll find the rocks, not the harbour.');
}
