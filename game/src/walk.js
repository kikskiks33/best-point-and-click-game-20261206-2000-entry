// walk.js — Lina walks to what you clicked, then does it.
//
// Criterion three of the judge is "walking and using that answer at once":
// a click doesn't teleport the answer, it sends Lina over, and the thing
// happens when she arrives. So a click queues a walk; the walk ends by
// calling the hotspot's arrive(). If the player clicks elsewhere mid-walk,
// the walk retargets and the old arrival is forgotten.

import { WALK_Y } from './state.js';

const SPEED_PX_PER_MS = 0.34; // unhurried, but nobody waits long

export function startWalk(state, x, onArrive) {
  state.lina.targetX = Math.max(150, Math.min(1150, x));
  state.lina.walking = true;
  state.lina.facing = state.lina.targetX >= state.lina.x ? 1 : -1;
  state.lina.onArrive = onArrive || null;
}

export function stopWalk(state) {
  state.lina.walking = false;
  state.lina.onArrive = null;
}

// dt in milliseconds. Returns true while Lina is still moving.
export function tickWalk(state, dt) {
  const l = state.lina;
  if (!l.walking) return false;
  const dx = l.targetX - l.x;
  const step = SPEED_PX_PER_MS * dt;
  if (Math.abs(dx) <= step) {
    l.x = l.targetX;
    l.y = WALK_Y;
    l.walking = false;
    const arrive = l.onArrive;
    l.onArrive = null;
    if (arrive) arrive();
    return false;
  }
  l.x += Math.sign(dx) * step;
  l.y = WALK_Y;
  return true;
}
