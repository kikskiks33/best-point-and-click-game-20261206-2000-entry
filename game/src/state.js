// state.js — one place for everything the game remembers.
//
// The keeper's lamp room is a single scene, so the whole game fits in one
// plain object: where Lina stands, what she carries, what she has already
// done, and what is being said right now. Nothing here touches the canvas;
// render.js reads this and paints it.

export const WALK_Y = 545; // the floor line Lina walks along
export const SCENE_W = 1280;
export const SCENE_H = 800;

// A fresh game. Lina starts with two things in her satchel — her grandpa's
// note and his old pocket watch — so the inventory strip is never empty.
export function newState() {
  return {
    screen: 'play', // 'play' | 'won'
    wonAt: 0, // action count when the lamp was lit
    actions: 0, // every meaningful thing Lina does ticks the watch forward
    lina: { x: 640, y: WALK_Y, targetX: 640, walking: false, facing: 1 },
    flags: {
      grandpaMet: false,
      catPetted: false,
      oilTaken: false,
      keyTaken: false,
      drawerOpen: false,
      wickTaken: false,
      matchesTaken: false,
      lampOiled: false,
      wickFitted: false,
      lampLit: false,
      noteRead: false,
    },
    inventory: [
      { id: 'note', name: "Grandpa's note" },
      { id: 'watch', name: 'Pocket watch' },
    ],
    selected: null, // id of the satchel item Lina is holding up, or null
    dialogue: null, // { speaker, text, shown } while a line is on screen
    queue: [], // lines waiting their turn
    muted: false,
    hover: null, // hotspot id under the mouse, for the cursor label
    mouse: { x: 0, y: 0, inside: false },
    shot: null, // 'cover' | 'cat' | 'lamp' | 'dawn' when a screenshot asked
  };
}

export function hasItem(state, id) {
  return state.inventory.some((it) => it.id === id);
}

export function takeItem(state, item) {
  if (!hasItem(state, item.id)) state.inventory.push(item);
}

export function useUpItem(state, id) {
  // Some things are spent when used: the matches burn down, the wick stays
  // in the lamp. The oil can stays in the satchel, half empty.
  state.inventory = state.inventory.filter((it) => it.id !== id);
  if (state.selected === id) state.selected = null;
}

// Dawn is coming, but the watch is kind: it only moves when Lina acts, so
// the player is never punished for standing still and reading the scene.
export function tickWatch(state) {
  state.actions += 1;
}

export function timeToDawn(state) {
  const left = Math.max(0, 9 - state.actions);
  if (left === 0) return 'Dawn is here';
  if (left <= 2) return `Dawn in ${left} step${left === 1 ? '' : 's'} — hurry`;
  return `Dawn in ${left} steps`;
}
